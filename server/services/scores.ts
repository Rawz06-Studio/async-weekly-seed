import { and, eq } from 'drizzle-orm'
import { parseTimeInput, formatTime } from '../../shared/utils/time'
import type { Database } from '../database'
import { scores, seeds, type Score } from '../database/schema'
import { ServiceError } from './errors'
import { log } from './logger'

export interface Player {
  discordId: string
  name: string
  avatarUrl: string | null
}

export interface ScoreInput {
  time: string
  comment?: string | null
  vodUrl?: string | null
}

async function assertSeedOpen(db: Database, seedId: number) {
  const [seed] = await db.select().from(seeds).where(eq(seeds.id, seedId))
  if (!seed) throw new ServiceError(404, 'Seed not found')
  if (!seed.isActive) {
    throw new ServiceError(409, 'This seed is closed — submissions are over')
  }
}

/** Creates or updates the player's score on an open seed (one entry per player). */
export async function submitScore(
  db: Database,
  seedId: number,
  player: Player,
  input: ScoreInput,
): Promise<Score> {
  await assertSeedOpen(db, seedId)

  let time: number | null
  try {
    time = parseTimeInput(input.time)
  } catch (err) {
    throw new ServiceError(400, (err as Error).message)
  }

  const values = {
    playerName: player.name,
    avatarUrl: player.avatarUrl,
    time,
    comment: input.comment?.trim() || null,
    vodUrl: input.vodUrl?.trim() || null,
  }
  const [score] = await db
    .insert(scores)
    .values({ seedId, discordId: player.discordId, ...values })
    .onConflictDoUpdate({
      target: [scores.seedId, scores.discordId],
      set: { ...values, updatedAt: new Date() },
    })
    .returning()
  const updated = score!.updatedAt.getTime() - score!.createdAt.getTime() > 1000
  log.scores.info(
    `seed #${seedId}: ${player.name} (${player.discordId}) ${updated ? 'updated' : 'submitted'} ${formatTime(time)}`,
  )
  return score!
}

export async function withdrawScore(db: Database, seedId: number, discordId: string) {
  await assertSeedOpen(db, seedId)
  const deleted = await db
    .delete(scores)
    .where(and(eq(scores.seedId, seedId), eq(scores.discordId, discordId)))
    .returning({ id: scores.id })
  if (deleted.length) log.scores.info(`seed #${seedId}: player ${discordId} withdrew`)
  return deleted.length > 0
}

export async function deleteScore(db: Database, scoreId: number) {
  const deleted = await db
    .delete(scores)
    .where(eq(scores.id, scoreId))
    .returning({ id: scores.id })
  return deleted.length > 0
}
