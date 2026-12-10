import { z } from 'zod'
import { updateLeaderboard } from '../../../services/leaderboards'

const bodySchema = z
  .object({
    name: z.string().trim().min(1).max(60),
    presetWeights: presetWeightsSchema,
    isActive: z.boolean(),
  })
  .partial()

export default defineEventHandler(async (event) => {
  await requireAdmin(event)
  const { id } = await getValidatedRouterParams(event, idParam.parse)
  const body = await readValidatedBody(event, bodySchema.parse)
  const lb = await updateLeaderboard(useDb(), id, body)
  if (!lb) throw createError({ statusCode: 404, message: 'Leaderboard not found' })
  return lb
})
