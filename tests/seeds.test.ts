import { beforeEach, describe, expect, it, vi } from 'vitest'
import type { Database } from '../server/database'
import type { Leaderboard } from '../server/database/schema'
import {
  createLeaderboard,
  fillQueue,
  getQueue,
  updateLeaderboard,
} from '../server/services/leaderboards'
import { updatePreset } from '../server/services/presets'
import { submitScore } from '../server/services/scores'
import {
  getActiveSeed,
  getArchive,
  getArchives,
  getCurrentLeaderboards,
  getUpcoming,
  rotateAll,
  rotateLeaderboard,
  type RotationDeps,
} from '../server/services/seeds'
import { createTestDb, fakeSeedApi, jsonResponse, sequence } from './helpers'

const player = (id: string) => ({ discordId: id, name: `Player ${id}`, avatarUrl: null })

describe('seed rotation', () => {
  let db: Database
  let lb: Leaderboard
  let deps: RotationDeps

  beforeEach(async () => {
    db = await createTestDb()
    lb = await createLeaderboard(db, {
      name: 'Weekly',
      presetWeights: { seed_s9: 1, seed_franco_easy: 1 },
    })
    await fillQueue(db, lb, 3, sequence(0.1, 0.9, 0.1))
    deps = {
      db,
      seedApiUrl: 'https://api.test',
      queueSize: 3,
      fetcher: fakeSeedApi(),
      random: () => 0.1,
    }
  })

  it('creates a seed from the head of the queue and refills it', async () => {
    const onSeedCreated = vi.fn()
    const seed = await rotateLeaderboard({ ...deps, onSeedCreated }, lb)

    expect(seed).toMatchObject({ preset: 'seed_s9', isActive: true, version: '8.2' })
    expect(await getQueue(db, lb.id)).toEqual(['seed_franco_easy', 'seed_s9', 'seed_s9'])
    expect(onSeedCreated).toHaveBeenCalledWith(
      expect.objectContaining({ id: lb.id }),
      seed,
    )
  })

  it("calls the preset's configured API path", async () => {
    const api = fakeSeedApi()
    await updatePreset(db, 'seed_s9', { apiPath: '/custom/s9' }, 3)
    await rotateLeaderboard({ ...deps, fetcher: api }, lb)
    expect(api.calls).toEqual(['https://api.test/custom/s9'])
  })

  it('closes the previous seed and keeps its scores in the archives', async () => {
    const first = await rotateLeaderboard(deps, lb)
    await submitScore(db, first.id, player('1'), { time: '1:30:00' })
    const second = await rotateLeaderboard(deps, lb)

    expect((await getActiveSeed(db, lb.id))!.id).toBe(second.id)
    expect(second.francoOptions).toHaveLength(1)

    const archives = await getArchives(db)
    expect(archives).toHaveLength(1)
    expect(archives[0]).toMatchObject({
      id: first.id,
      participants: 1,
      leaderboardName: 'Weekly',
    })

    const archive = await getArchive(db, first.id)
    expect(archive!.scores.map((s) => s.time)).toEqual([5400])
    expect(await getArchive(db, second.id)).toBeNull()
  })

  it('leaves everything untouched when the seed API fails', async () => {
    const first = await rotateLeaderboard(deps, lb)
    const queueBefore = await getQueue(db, lb.id)
    const failing = { ...deps, fetcher: async () => jsonResponse({}, 503) }

    await expect(rotateLeaderboard(failing, lb)).rejects.toThrow(/503/)
    expect((await getActiveSeed(db, lb.id))!.id).toBe(first.id)
    expect(await getQueue(db, lb.id)).toEqual(queueBefore)
  })

  it('rotates every active leaderboard and isolates failures', async () => {
    const other = await createLeaderboard(db, {
      name: 'Other',
      presetWeights: { seed_tot: 1 },
    })
    const hidden = await createLeaderboard(db, {
      name: 'Hidden',
      presetWeights: { seed_tot: 1 },
    })
    await updateLeaderboard(db, hidden.id, { isActive: false })

    const api = fakeSeedApi()
    const fetcher = async (url: string) =>
      url.endsWith('/api/seed/TOT') ? jsonResponse({}, 500) : api(url)
    const results = await rotateAll({ ...deps, fetcher })

    expect(results.map((r) => [r.leaderboard, r.ok])).toEqual([
      ['Weekly', true],
      ['Other', false],
    ])
    expect(await getActiveSeed(db, other.id)).toBeNull()
  })

  it('supports a filter (e.g. only leaderboards without an open seed)', async () => {
    await rotateLeaderboard(deps, lb)
    const results = await rotateAll(deps, async (l) => !(await getActiveSeed(db, l.id)))
    expect(results).toEqual([])
  })

  it('exposes the home data with sorted scores', async () => {
    const seed = await rotateLeaderboard(deps, lb)
    await submitScore(db, seed.id, player('a'), { time: 'ff' })
    await submitScore(db, seed.id, player('b'), { time: '2:00:00' })
    await submitScore(db, seed.id, player('c'), { time: '1:00:00' })

    const [current] = await getCurrentLeaderboards(db)
    expect(current!.seed!.scores.map((s) => s.discordId)).toEqual(['c', 'b', 'a'])
    expect(typeof current!.seed!.createdAt).toBe('string')
  })

  it('lists upcoming presets week by week', async () => {
    const next = new Date('2026-12-16T19:00:00Z')
    const upcoming = await getUpcoming(db, next)
    expect(upcoming.leaderboards).toEqual([{ id: lb.id, name: 'Weekly' }])
    expect(upcoming.rows.map((r) => r.presets[0])).toEqual([
      'seed_s9',
      'seed_franco_easy',
      'seed_s9',
    ])
    expect(upcoming.rows[1]!.date).toBe('2026-12-23T19:00:00.000Z')
  })
})
