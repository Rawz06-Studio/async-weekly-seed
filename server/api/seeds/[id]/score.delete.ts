import { withdrawScore } from '../../../services/scores'

export default defineEventHandler(async (event) => {
  const { user } = await requireUserSession(event)
  const { id } = await getValidatedRouterParams(event, idParam.parse)
  const deleted = await withdrawScore(useDb(), id, user.discordId)
  if (!deleted) throw createError({ statusCode: 404, message: 'No score to withdraw' })
  return { ok: true }
})
