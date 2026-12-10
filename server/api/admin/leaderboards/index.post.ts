import { z } from 'zod'
import { createLeaderboard, fillQueue } from '../../../services/leaderboards'

const bodySchema = z.object({
  name: z.string().trim().min(1).max(60),
  presetWeights: presetWeightsSchema,
})

export default defineEventHandler(async (event) => {
  await requireAdmin(event)
  const body = await readValidatedBody(event, bodySchema.parse)
  const db = useDb()
  const lb = await createLeaderboard(db, body)
  await fillQueue(db, lb, Number(useRuntimeConfig().presetQueueSize))
  return lb
})
