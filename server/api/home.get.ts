import type { HomeDto } from '#shared/types'
import { getCurrentLeaderboards } from '../services/seeds'

export default defineEventHandler(async (): Promise<HomeDto> => {
  return {
    leaderboards: await getCurrentLeaderboards(useDb()),
    nextSeedAt: useNextRotation().toISOString(),
  }
})
