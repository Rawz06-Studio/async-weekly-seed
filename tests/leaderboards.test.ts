import { beforeEach, describe, expect, it } from 'vitest'
import type { Database } from '../server/database'
import {
  createLeaderboard,
  ensureDefaultLeaderboard,
  fillQueue,
  getQueue,
  getRulesets,
  listActiveLeaderboards,
  peekNextPreset,
  resetQueue,
  updateLeaderboard,
  weightedRandom,
} from '../server/services/leaderboards'
import { createTestDb, sequence } from './helpers'

describe('weightedRandom', () => {
  const weights = { a: 1, b: 3, zero: 0 }

  it('maps the random roll onto cumulative weights', () => {
    expect(weightedRandom(weights, () => 0)).toBe('a')
    expect(weightedRandom(weights, () => 0.24)).toBe('a')
    expect(weightedRandom(weights, () => 0.26)).toBe('b')
    expect(weightedRandom(weights, () => 0.999)).toBe('b')
  })

  it('never picks a zero weight', () => {
    expect(weightedRandom({ zero: 0, only: 5 }, () => 0)).toBe('only')
  })

  it('throws on empty weights', () => {
    expect(() => weightedRandom({ zero: 0 })).toThrow()
  })
})

describe('leaderboards (db)', () => {
  let db: Database

  beforeEach(async () => {
    db = await createTestDb()
  })

  it('creates the default leaderboard only once', async () => {
    expect(await ensureDefaultLeaderboard(db)).toBe(true)
    expect(await ensureDefaultLeaderboard(db)).toBe(false)
    const lbs = await listActiveLeaderboards(db)
    expect(lbs).toHaveLength(1)
    expect(lbs[0]!.name).toBe('Weekly')
  })

  it('lists only active leaderboards', async () => {
    const a = await createLeaderboard(db, { name: 'A', presetWeights: { seed_s9: 1 } })
    await createLeaderboard(db, { name: 'B', presetWeights: { seed_s9: 1 } })
    await updateLeaderboard(db, a.id, { isActive: false })
    expect((await listActiveLeaderboards(db)).map((l) => l.name)).toEqual(['B'])
  })

  it('fills, peeks and resets the queue', async () => {
    const lb = await createLeaderboard(db, {
      name: 'A',
      presetWeights: { seed_s9: 1, seed_tot: 1 },
    })
    expect(await fillQueue(db, lb, 3, sequence(0.1, 0.9, 0.1))).toBe(3)
    expect(await fillQueue(db, lb, 3)).toBe(0)
    expect(await getQueue(db, lb.id)).toEqual(['seed_s9', 'seed_tot', 'seed_s9'])

    const next = await peekNextPreset(db, lb)
    expect(next.preset).toBe('seed_s9')
    expect(next.queueItemId).not.toBeNull()

    expect(await resetQueue(db, lb, 2, () => 0.9)).toEqual(['seed_tot', 'seed_tot'])
  })

  it('falls back to a weighted draw when the queue is empty', async () => {
    const lb = await createLeaderboard(db, { name: 'A', presetWeights: { seed_rsl: 1 } })
    expect(await peekNextPreset(db, lb)).toEqual({
      preset: 'seed_rsl',
      queueItemId: null,
    })
  })

  it('computes ruleset probabilities', async () => {
    await createLeaderboard(db, {
      name: 'A',
      presetWeights: { seed_tot: 1, seed_s9: 3, seed_rsl: 0 },
    })
    const [lb] = await getRulesets(db)
    expect(lb!.rulesets.map((r) => [r.key, r.probability])).toEqual([
      ['seed_s9', 75],
      ['seed_tot', 25],
    ])
    expect(lb!.rulesets[0]!.description).toMatch(/Season 9/)
  })
})
