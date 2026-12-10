import type { AdminLeaderboardDto } from '#shared/types'
import { getQueues, listAllLeaderboards } from '../../../services/leaderboards'
import { toSeedWithScoresDto } from '../../../services/mappers'
import { getActiveSeed } from '../../../services/seeds'

export default defineEventHandler(async (event): Promise<AdminLeaderboardDto[]> => {
  await requireAdmin(event)
  const db = useDb()
  const lbs = await listAllLeaderboards(db)
  const queues = await getQueues(
    db,
    lbs.map((lb) => lb.id),
  )
  return Promise.all(
    lbs.map(async (lb) => {
      const seed = await getActiveSeed(db, lb.id)
      return {
        id: lb.id,
        name: lb.name,
        isActive: lb.isActive,
        presetWeights: lb.presetWeights,
        queue: queues.get(lb.id) ?? [],
        currentSeed: seed ? toSeedWithScoresDto(seed) : null,
      }
    }),
  )
})
