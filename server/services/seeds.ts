import { and, asc, desc, eq, sql } from 'drizzle-orm'
import type {
  ArchiveDetailDto,
  ArchiveListItemDto,
  CurrentLeaderboardDto,
  UpcomingDto,
} from '../../shared/types'
import type { Database } from '../database'
import {
  leaderboards,
  presets,
  scores,
  seeds,
  type Leaderboard,
  type Seed,
} from '../database/schema'
import {
  consumeQueueItem,
  fillQueue,
  getQueues,
  listActiveLeaderboards,
  peekNextPreset,
  type RandomFn,
} from './leaderboards'
import { toSeedDto, toSeedWithScoresDto } from './mappers'
import { errorMessage, log, since } from './logger'
import { defaultApiPath, requestSeed, type Fetcher } from './seed-api'

const WEEK_MS = 7 * 24 * 60 * 60 * 1000

/** Ranked times first, then forfeits, ties broken by submission date. */
const scoreOrder = {
  orderBy: [sql`${scores.time} asc nulls last`, asc(scores.createdAt)],
}

export async function getActiveSeed(db: Database, leaderboardId: number) {
  const seed = await db.query.seeds.findFirst({
    where: and(eq(seeds.leaderboardId, leaderboardId), eq(seeds.isActive, true)),
    with: { scores: scoreOrder },
  })
  return seed ?? null
}

export async function getCurrentLeaderboards(
  db: Database,
): Promise<CurrentLeaderboardDto[]> {
  const lbs = await listActiveLeaderboards(db)
  return Promise.all(
    lbs.map(async (lb) => {
      const seed = await getActiveSeed(db, lb.id)
      return { id: lb.id, name: lb.name, seed: seed ? toSeedWithScoresDto(seed) : null }
    }),
  )
}

export async function getArchives(db: Database): Promise<ArchiveListItemDto[]> {
  const rows = await db
    .select({
      seed: seeds,
      leaderboardName: leaderboards.name,
      participants: sql<number>`count(${scores.id})::int`,
    })
    .from(seeds)
    .innerJoin(leaderboards, eq(leaderboards.id, seeds.leaderboardId))
    .leftJoin(scores, eq(scores.seedId, seeds.id))
    .where(eq(seeds.isActive, false))
    .groupBy(seeds.id, leaderboards.name)
    .orderBy(desc(seeds.createdAt), desc(seeds.id))
  return rows.map((r) => ({
    ...toSeedDto(r.seed),
    leaderboardName: r.leaderboardName,
    participants: r.participants,
  }))
}

/** A closed seed with its final standings (active seeds are not exposed here). */
export async function getArchive(
  db: Database,
  id: number,
): Promise<ArchiveDetailDto | null> {
  const seed = await db.query.seeds.findFirst({
    where: and(eq(seeds.id, id), eq(seeds.isActive, false)),
    with: { scores: scoreOrder, leaderboard: true },
  })
  if (!seed) return null
  return { ...toSeedWithScoresDto(seed), leaderboardName: seed.leaderboard.name }
}

export async function getUpcoming(
  db: Database,
  nextRotation: Date,
): Promise<UpcomingDto> {
  const lbs = await listActiveLeaderboards(db)
  const queues = await getQueues(
    db,
    lbs.map((lb) => lb.id),
  )
  const length = Math.max(0, ...[...queues.values()].map((q) => q.length))
  return {
    leaderboards: lbs.map((lb) => ({ id: lb.id, name: lb.name })),
    rows: Array.from({ length }, (_, i) => ({
      date: new Date(nextRotation.getTime() + i * WEEK_MS).toISOString(),
      presets: lbs.map((lb) => queues.get(lb.id)?.[i] ?? null),
    })),
  }
}

export interface RotationDeps {
  db: Database
  seedApiUrl: string
  queueSize: number
  fetcher?: Fetcher
  random?: RandomFn
  onSeedCreated?: (lb: Leaderboard, seed: Seed) => void | Promise<void>
}

/**
 * Generates a new seed for the leaderboard and closes the previous one.
 *
 * The seed API is called first: if it fails, nothing changes (the current seed
 * stays open and the preset stays at the head of the queue).
 */
export async function rotateLeaderboard(
  deps: RotationDeps,
  lb: Leaderboard,
): Promise<Seed> {
  const { db, random } = deps
  const start = Date.now()
  const next = await peekNextPreset(db, lb, random)
  log.rotation.info(
    `"${lb.name}": generating ${next.preset} (${next.queueItemId === null ? 'random draw, queue empty' : 'from queue'})`,
  )
  const [preset] = await db
    .select({ apiPath: presets.apiPath })
    .from(presets)
    .where(eq(presets.key, next.preset))
  const path = preset?.apiPath || defaultApiPath(next.preset)
  const generated = await requestSeed(deps.seedApiUrl, path, deps.fetcher)

  const seed = await db.transaction(async (tx) => {
    if (next.queueItemId !== null) await consumeQueueItem(tx, lb.id, next.queueItemId)
    await tx
      .update(seeds)
      .set({ isActive: false })
      .where(and(eq(seeds.leaderboardId, lb.id), eq(seeds.isActive, true)))
    const [created] = await tx
      .insert(seeds)
      .values({ leaderboardId: lb.id, preset: next.preset, ...generated, isActive: true })
      .returning()
    await fillQueue(tx, lb, deps.queueSize, random)
    return created!
  })

  log.rotation.success(
    `"${lb.name}": seed #${seed.id} (${seed.preset}, v${seed.version}) is live in ${since(start)} — ${seed.seedUrl}`,
  )
  try {
    await deps.onSeedCreated?.(lb, seed)
  } catch (err) {
    log.rotation.warn(`"${lb.name}": post-rotation hook failed: ${errorMessage(err)}`)
  }
  return seed
}

export interface RotationResult {
  leaderboard: string
  ok: boolean
  seedId?: number
  error?: string
}

/** Rotates every active leaderboard; one failure does not block the others. */
export async function rotateAll(
  deps: RotationDeps,
  filter: (lb: Leaderboard) => boolean | Promise<boolean> = () => true,
): Promise<RotationResult[]> {
  const results: RotationResult[] = []
  for (const lb of await listActiveLeaderboards(deps.db)) {
    if (!(await filter(lb))) continue
    try {
      const seed = await rotateLeaderboard(deps, lb)
      results.push({ leaderboard: lb.name, ok: true, seedId: seed.id })
    } catch (err) {
      log.rotation.error(`"${lb.name}": rotation failed — ${errorMessage(err)}`)
      results.push({ leaderboard: lb.name, ok: false, error: errorMessage(err) })
    }
  }
  return results
}
