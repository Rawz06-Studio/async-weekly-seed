import { deleteScore } from '../../../services/scores'

export default defineEventHandler(async (event) => {
  const admin = await requireAdmin(event)
  const { id } = await getValidatedRouterParams(event, idParam.parse)
  if (!(await deleteScore(useDb(), id))) {
    throw createError({ statusCode: 404, message: 'Score not found' })
  }
  console.info(`[admin] ${admin.username} deleted score #${id}`)
  return { ok: true }
})
