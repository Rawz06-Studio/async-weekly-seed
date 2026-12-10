import { getLeaderboard, resetQueue } from '../../../../services/leaderboards'
import { log } from '../../../../services/logger'

export default defineEventHandler(async (event) => {
  await requireAdmin(event)
  const { id } = await getValidatedRouterParams(event, idParam.parse)
  const db = useDb()
  const lb = await getLeaderboard(db, id)
  if (!lb) throw createError({ statusCode: 404, message: 'Leaderboard not found' })
  const queue = await resetQueue(db, lb, Number(useRuntimeConfig().presetQueueSize))
  log.admin.info(`"${lb.name}": queue redrawn [${queue.join(', ')}]`)
  return { queue }
})
