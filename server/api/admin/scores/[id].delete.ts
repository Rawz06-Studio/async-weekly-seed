import { log } from '../../../services/logger'
import { deleteScore } from '../../../services/scores'

export default defineEventHandler(async (event) => {
  const admin = await requireAdmin(event)
  const { id } = await getValidatedRouterParams(event, idParam.parse)
  if (!(await deleteScore(useDb(), id))) {
    throw createError({ statusCode: 404, message: 'Score not found' })
  }
  log.admin.info(`${admin.username} deleted score #${id}`)
  return { ok: true }
})
