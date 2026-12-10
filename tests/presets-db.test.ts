import { beforeEach, describe, expect, it } from 'vitest'
import type { Database } from '../server/database'
import {
  createLeaderboard,
  fillQueue,
  getQueue,
  getRulesets,
  peekNextPreset,
} from '../server/services/leaderboards'
import {
  assertPresetsExist,
  createPreset,
  getActivePresetKeys,
  listPresets,
  updatePreset,
} from '../server/services/presets'
import { createTestDb, sequence } from './helpers'

describe('presets (db)', () => {
  let db: Database

  beforeEach(async () => {
    db = await createTestDb()
  })

  it('ships the current presets with the migrations', async () => {
    const all = await listPresets(db)
    expect(all.find((p) => p.key === 'seed_franco_easy')!.apiPath).toBe(
      '/api/seed/FRANCO_EASY',
    )
    const keys = all.map((p) => p.key)
    expect(keys).toEqual(
      expect.arrayContaining([
        'seed_s9',
        'seed_tot',
        'seed_rsl',
        'seed_franco_easy',
        'seed_franco_hard',
      ]),
    )
  })

  it('creates a preset and refuses duplicates', async () => {
    const created = await createPreset(db, {
      key: 'seed_s10',
      description: 'Season 10',
      color: 'indigo',
    })
    expect(created).toMatchObject({
      key: 'seed_s10',
      isActive: true,
      apiPath: '/api/seed/S10',
    })
    const custom = await createPreset(db, {
      key: 'seed_s11',
      description: '',
      color: 'red',
      apiPath: '/v2/s11',
    })
    expect(custom.apiPath).toBe('/v2/s11')
    await expect(
      createPreset(db, { key: 'seed_s10', description: '', color: 'red' }),
    ).rejects.toMatchObject({ statusCode: 409 })
  })

  it('validates leaderboard preset keys', async () => {
    await expect(assertPresetsExist(db, ['seed_s9'])).resolves.toBeUndefined()
    await expect(assertPresetsExist(db, ['seed_s9', 'seed_nope'])).rejects.toMatchObject({
      statusCode: 400,
      message: 'Unknown preset(s): seed_nope',
    })
  })

  it('hides a preset: no longer drawn, purged from queues, queue refilled', async () => {
    const lb = await createLeaderboard(db, {
      name: 'W',
      presetWeights: { seed_s9: 1, seed_tot: 1 },
    })
    await fillQueue(db, lb, 4, sequence(0.1, 0.9))
    expect(await getQueue(db, lb.id)).toEqual([
      'seed_s9',
      'seed_tot',
      'seed_s9',
      'seed_tot',
    ])

    await updatePreset(db, 'seed_tot', { isActive: false }, 4, () => 0.9)

    expect(await getQueue(db, lb.id)).toEqual([
      'seed_s9',
      'seed_s9',
      'seed_s9',
      'seed_s9',
    ])
    expect((await getActivePresetKeys(db)).has('seed_tot')).toBe(false)
    const [rulesets] = await getRulesets(db)
    expect(rulesets!.rulesets.map((r) => [r.key, r.probability])).toEqual([
      ['seed_s9', 100],
    ])
  })

  it('keeps the queue short and refuses to draw when every weighted preset is hidden', async () => {
    const lb = await createLeaderboard(db, { name: 'W', presetWeights: { seed_tot: 1 } })
    await updatePreset(db, 'seed_tot', { isActive: false }, 3)
    expect(await fillQueue(db, lb, 3)).toBe(0)
    await expect(peekNextPreset(db, lb)).rejects.toMatchObject({ statusCode: 409 })
  })

  it('updates the description and colour', async () => {
    await createLeaderboard(db, { name: 'W', presetWeights: { seed_s9: 1 } })
    const updated = await updatePreset(
      db,
      'seed_s9',
      { description: 'New text', color: 'lime' },
      3,
    )
    expect(updated).toMatchObject({ description: 'New text', color: 'lime' })
    const [lb] = await getRulesets(db)
    expect(lb!.rulesets[0]!.description).toBe('New text')
    await expect(
      updatePreset(db, 'seed_nope', { color: 'red' }, 3),
    ).rejects.toMatchObject({
      statusCode: 404,
    })
  })
})
