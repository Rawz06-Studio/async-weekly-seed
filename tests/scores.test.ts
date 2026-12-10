import { beforeEach, describe, expect, it } from 'vitest'
import type { Database } from '../server/database'
import type { Seed } from '../server/database/schema'
import { createLeaderboard } from '../server/services/leaderboards'
import { deleteScore, submitScore, withdrawScore } from '../server/services/scores'
import { getActiveSeed, rotateLeaderboard } from '../server/services/seeds'
import { createTestDb, fakeSeedApi } from './helpers'

const alice = { discordId: '42', name: 'Alice', avatarUrl: 'https://cdn.test/a.png' }

describe('scores', () => {
  let db: Database
  let seed: Seed
  const rotate = async () => {
    const [lb] = await db.query.leaderboards.findMany()
    return rotateLeaderboard(
      { db, seedApiUrl: 'https://api.test', queueSize: 1, fetcher: fakeSeedApi() },
      lb!,
    )
  }

  beforeEach(async () => {
    db = await createTestDb()
    await createLeaderboard(db, { name: 'Weekly', presetWeights: { seed_s9: 1 } })
    seed = await rotate()
  })

  it('stores a time with the player identity', async () => {
    const score = await submitScore(db, seed.id, alice, {
      time: '1:23:45',
      comment: '  gg  ',
      vodUrl: 'https://twitch.tv/x',
    })
    expect(score).toMatchObject({
      discordId: '42',
      playerName: 'Alice',
      time: 5025,
      comment: 'gg',
      vodUrl: 'https://twitch.tv/x',
    })
  })

  it('stores forfeits as null and empty strings as null', async () => {
    const score = await submitScore(db, seed.id, alice, {
      time: 'ff',
      comment: '',
      vodUrl: '',
    })
    expect(score).toMatchObject({ time: null, comment: null, vodUrl: null })
  })

  it('keeps one entry per player and updates it', async () => {
    await submitScore(db, seed.id, alice, { time: '2:00:00' })
    await submitScore(db, seed.id, { ...alice, name: 'Alice2' }, { time: '1:50:00' })
    const active = await getActiveSeed(db, seed.leaderboardId)
    expect(active!.scores).toHaveLength(1)
    expect(active!.scores[0]).toMatchObject({ time: 6600, playerName: 'Alice2' })
  })

  it('rejects invalid times', async () => {
    await expect(
      submitScore(db, seed.id, alice, { time: '99:99' }),
    ).rejects.toMatchObject({ statusCode: 400 })
  })

  it('rejects unknown and closed seeds', async () => {
    await expect(submitScore(db, 9999, alice, { time: '1:00:00' })).rejects.toMatchObject(
      { statusCode: 404 },
    )
    await rotate()
    await expect(
      submitScore(db, seed.id, alice, { time: '1:00:00' }),
    ).rejects.toMatchObject({ statusCode: 409 })
    await expect(withdrawScore(db, seed.id, alice.discordId)).rejects.toMatchObject({
      statusCode: 409,
    })
  })

  it('lets a player withdraw and an admin delete', async () => {
    await submitScore(db, seed.id, alice, { time: '1:00:00' })
    expect(await withdrawScore(db, seed.id, alice.discordId)).toBe(true)
    expect(await withdrawScore(db, seed.id, alice.discordId)).toBe(false)

    const score = await submitScore(db, seed.id, alice, { time: '1:00:00' })
    expect(await deleteScore(db, score.id)).toBe(true)
    expect(await deleteScore(db, score.id)).toBe(false)
  })
})
