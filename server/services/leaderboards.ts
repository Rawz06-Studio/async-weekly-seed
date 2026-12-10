import { and, asc, eq, inArray, sql } from 'drizzle-orm'
import {
  DEFAULT_PRESET_WEIGHTS,
  effectiveWeights,
  presetLabel,
} from '../../shared/utils/presets'
import type { LeaderboardRulesetsDto } from '../../shared/types'
import type { Database } from '../database'
import { leaderboards, presetQueue, presets, type Leaderboard } from '../database/schema'
import { ServiceError } from './errors'
import { log } from './logger'

export type RandomFn = () => number

export function weightedRandom(
  weights: Record<string, number>,
  random: RandomFn = Math.random,
): string {
  const entries = Object.entries(weights).filter(([, w]) => w > 0)
  if (entries.length === 0) throw new Error('Preset weights are empty')
  const total = entries.reduce((sum, [, w]) => sum + w, 0)
  let roll = random() * total
  for (const [preset, weight] of entries) {
    if (roll < weight) return preset
    roll -= weight
  }
  return entries[entries.length - 1]![0]
}

/** The leaderboard's weights restricted to visible presets. */
export async function drawableWeights(
  db: Database,
  lb: Leaderboard,
): Promise<Record<string, number>> {
  const rows = await db
    .select({ key: presets.key })
    .from(presets)
    .where(eq(presets.isActive, true))
  return effectiveWeights(
    lb.presetWeights,
    rows.map((r) => r.key),
  )
}

export function listActiveLeaderboards(db: Database): Promise<Leaderboard[]> {
  return db
    .select()
    .from(leaderboards)
    .where(eq(leaderboards.isActive, true))
    .orderBy(asc(leaderboards.id))
}

export function listAllLeaderboards(db: Database): Promise<Leaderboard[]> {
  return db.select().from(leaderboards).orderBy(asc(leaderboards.id))
}

export async function getLeaderboard(db: Database, id: number) {
  const [lb] = await db.select().from(leaderboards).where(eq(leaderboards.id, id))
  return lb ?? null
}

/** Creates the "Weekly" leaderboard on a fresh database. */
export async function ensureDefaultLeaderboard(db: Database): Promise<boolean> {
  const [{ count } = { count: 0 }] = await db
    .select({ count: sql<number>`count(*)::int` })
    .from(leaderboards)
  if (count > 0) return false
  await db
    .insert(leaderboards)
    .values({ name: 'Weekly', presetWeights: DEFAULT_PRESET_WEIGHTS })
  return true
}

export async function createLeaderboard(
  db: Database,
  input: { name: string; presetWeights: Record<string, number> },
): Promise<Leaderboard> {
  const [lb] = await db.insert(leaderboards).values(input).returning()
  return lb!
}

export async function updateLeaderboard(
  db: Database,
  id: number,
  input: Partial<Pick<Leaderboard, 'name' | 'presetWeights' | 'isActive'>>,
): Promise<Leaderboard | null> {
  const [lb] = await db
    .update(leaderboards)
    .set(input)
    .where(eq(leaderboards.id, id))
    .returning()
  return lb ?? null
}

export async function getQueue(db: Database, leaderboardId: number): Promise<string[]> {
  const rows = await db
    .select({ preset: presetQueue.preset })
    .from(presetQueue)
    .where(eq(presetQueue.leaderboardId, leaderboardId))
    .orderBy(asc(presetQueue.id))
  return rows.map((r) => r.preset)
}

export async function getQueues(
  db: Database,
  leaderboardIds: number[],
): Promise<Map<number, string[]>> {
  const map = new Map<number, string[]>(leaderboardIds.map((id) => [id, []]))
  if (leaderboardIds.length === 0) return map
  const rows = await db
    .select()
    .from(presetQueue)
    .where(inArray(presetQueue.leaderboardId, leaderboardIds))
    .orderBy(asc(presetQueue.id))
  for (const row of rows) map.get(row.leaderboardId)?.push(row.preset)
  return map
}

/** Tops the queue up to `size` items using the leaderboard's weights. */
export async function fillQueue(
  db: Database,
  lb: Leaderboard,
  size: number,
  random: RandomFn = Math.random,
): Promise<number> {
  const [{ count } = { count: 0 }] = await db
    .select({ count: sql<number>`count(*)::int` })
    .from(presetQueue)
    .where(eq(presetQueue.leaderboardId, lb.id))
  const missing = size - count
  if (missing <= 0) return 0
  const weights = await drawableWeights(db, lb)
  // Nothing visible to draw from: leave the queue short rather than fail
  if (Object.keys(weights).length === 0) {
    log.rotation.warn(
      `"${lb.name}": no visible preset has a weight, queue left at ${count}/${size}`,
    )
    return 0
  }
  await db.insert(presetQueue).values(
    Array.from({ length: missing }, () => ({
      leaderboardId: lb.id,
      preset: weightedRandom(weights, random),
    })),
  )
  log.rotation.info(`"${lb.name}": queue topped up with ${missing} draw(s)`)
  return missing
}

/** Draws a brand new queue (e.g. after the weights changed). */
export async function resetQueue(
  db: Database,
  lb: Leaderboard,
  size: number,
  random: RandomFn = Math.random,
): Promise<string[]> {
  await db.delete(presetQueue).where(eq(presetQueue.leaderboardId, lb.id))
  await fillQueue(db, lb, size, random)
  return getQueue(db, lb.id)
}

/** First preset of the queue, or a weighted draw when the queue is empty. */
export async function peekNextPreset(
  db: Database,
  lb: Leaderboard,
  random: RandomFn = Math.random,
): Promise<{ preset: string; queueItemId: number | null }> {
  const [next] = await db
    .select()
    .from(presetQueue)
    .where(eq(presetQueue.leaderboardId, lb.id))
    .orderBy(asc(presetQueue.id))
    .limit(1)
  if (next) return { preset: next.preset, queueItemId: next.id }
  const weights = await drawableWeights(db, lb)
  if (Object.keys(weights).length === 0) {
    throw new ServiceError(409, `No visible preset has a weight on "${lb.name}"`)
  }
  return { preset: weightedRandom(weights, random), queueItemId: null }
}

export async function consumeQueueItem(
  db: Database,
  leaderboardId: number,
  queueItemId: number,
): Promise<void> {
  await db
    .delete(presetQueue)
    .where(
      and(eq(presetQueue.id, queueItemId), eq(presetQueue.leaderboardId, leaderboardId)),
    )
}

export async function getRulesets(db: Database): Promise<LeaderboardRulesetsDto[]> {
  const lbs = await listActiveLeaderboards(db)
  const visible = await db.select().from(presets).where(eq(presets.isActive, true))
  const byKey = new Map(visible.map((p) => [p.key, p]))
  return lbs.map((lb) => {
    const entries = Object.entries(effectiveWeights(lb.presetWeights, byKey.keys()))
    const total = entries.reduce((sum, [, w]) => sum + w, 0)
    return {
      id: lb.id,
      name: lb.name,
      rulesets: entries
        .map(([key, weight]) => ({
          key,
          name: presetLabel(key),
          weight,
          probability: total ? Math.round((weight / total) * 100) : 0,
          description: byKey.get(key)?.description || 'No description available.',
        }))
        .sort((a, b) => b.weight - a.weight),
    }
  })
}
