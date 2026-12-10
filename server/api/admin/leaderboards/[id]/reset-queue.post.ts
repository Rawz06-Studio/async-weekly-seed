import { getLeaderboard, resetQueue } from '../../../../services/leaderboards'

export default defineEventHandler(async (event) => {
  await requireAdmin(event)
  const { id } = await getValidatedRouterParams(event, idParam.parse)
  const db = useDb()
  const lb = await getLeaderboard(db, id)
  if (!lb) throw createError({ statusCode: 404, message: 'Leaderboard not found' })
  return { queue: await resetQueue(db, lb, Number(useRuntimeConfig().presetQueueSize)) }
})
