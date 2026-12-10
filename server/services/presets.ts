import { asc, eq, inArray } from 'drizzle-orm'
import { presetLabel } from '../../shared/utils/presets'
import type { PresetDto } from '../../shared/types'
import type { Database } from '../database'
import { presetQueue, presets, type Preset } from '../database/schema'
import { ServiceError } from './errors'
import { log } from './logger'
import { defaultApiPath } from './seed-api'
import { fillQueue, listActiveLeaderboards, type RandomFn } from './leaderboards'

export function toPresetDto(p: Preset): PresetDto {
  return {
    key: p.key,
    label: presetLabel(p.key),
    description: p.description,
    apiPath: p.apiPath,
    color: p.color,
    isActive: p.isActive,
  }
}

export function listPresets(db: Database): Promise<Preset[]> {
  return db.select().from(presets).orderBy(asc(presets.createdAt), asc(presets.key))
}

export async function getActivePresetKeys(db: Database): Promise<Set<string>> {
  const rows = await db
    .select({ key: presets.key })
    .from(presets)
    .where(eq(presets.isActive, true))
  return new Set(rows.map((r) => r.key))
}

/** Throws a 400 listing the keys that are not known presets. */
export async function assertPresetsExist(db: Database, keys: string[]): Promise<void> {
  if (keys.length === 0) return
  const rows = await db
    .select({ key: presets.key })
    .from(presets)
    .where(inArray(presets.key, keys))
  const known = new Set(rows.map((r) => r.key))
  const unknown = keys.filter((k) => !known.has(k))
  if (unknown.length)
    throw new ServiceError(400, `Unknown preset(s): ${unknown.join(', ')}`)
}

export async function createPreset(
  db: Database,
  input: { key: string; description: string; color: string; apiPath?: string },
): Promise<Preset> {
  const [created] = await db
    .insert(presets)
    .values({ ...input, apiPath: input.apiPath || defaultApiPath(input.key) })
    .onConflictDoNothing({ target: presets.key })
    .returning()
  if (!created)
    throw new ServiceError(409, `Preset ${presetLabel(input.key)} already exists`)
  log.admin.info(`preset ${created.key} created (${created.color})`)
  return created
}

/**
 * Updates a preset. Hiding it also removes it from every upcoming queue,
 * which is then topped up with the remaining visible presets.
 */
export async function updatePreset(
  db: Database,
  key: string,
  input: Partial<Pick<Preset, 'description' | 'color' | 'isActive' | 'apiPath'>>,
  queueSize: number,
  random?: RandomFn,
): Promise<Preset> {
  const [updated] = await db
    .update(presets)
    .set(input)
    .where(eq(presets.key, key))
    .returning()
  if (!updated) throw new ServiceError(404, 'Preset not found')
  log.admin.info(`preset ${key} updated: ${JSON.stringify(input)}`)

  if (input.isActive === false) {
    const removed = await db
      .delete(presetQueue)
      .where(eq(presetQueue.preset, key))
      .returning({ id: presetQueue.id })
    log.admin.info(
      `preset ${key} hidden: ${removed.length} queued draw(s) removed, refilling queues`,
    )
    for (const lb of await listActiveLeaderboards(db)) {
      await fillQueue(db, lb, queueSize, random)
    }
  }
  return updated
}
