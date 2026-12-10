import { getLeaderboard } from '../../../../services/leaderboards'
import { errorMessage, log } from '../../../../services/logger'
import { rotateLeaderboard } from '../../../../services/seeds'

export default defineEventHandler(async (event) => {
  const admin = await requireAdmin(event)
  const { id } = await getValidatedRouterParams(event, idParam.parse)
  const deps = useRotationDeps()
  const lb = await getLeaderboard(deps.db, id)
  if (!lb) throw createError({ statusCode: 404, message: 'Leaderboard not found' })
  log.admin.info(`${admin.username} forced a rotation of "${lb.name}"`)
  try {
    const seed = await rotateLeaderboard(deps, lb)
    return { seedId: seed.id, preset: seed.preset }
  } catch (err) {
    const message = errorMessage(err)
    log.admin.error(`forced rotation of "${lb.name}" failed: ${message}`)
    throw createError({ statusCode: 502, message: `Seed generation failed: ${message}` })
  }
})
