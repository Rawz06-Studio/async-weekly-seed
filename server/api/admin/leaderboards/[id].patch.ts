import { z } from 'zod'
import { getLeaderboard, updateLeaderboard } from '../../../services/leaderboards'
import { assertPresetsExist, getActivePresetKeys } from '../../../services/presets'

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
  const db = useDb()
  const existing = await getLeaderboard(db, id)
  if (!existing) throw createError({ statusCode: 404, message: 'Leaderboard not found' })

  let presetWeights = body.presetWeights
  if (presetWeights) {
    await assertPresetsExist(db, Object.keys(presetWeights))
    // The editor only shows visible presets: keep the weights of hidden ones
    // so they come back as they were when the preset is shown again.
    const active = await getActivePresetKeys(db)
    const hidden = Object.entries(existing.presetWeights).filter(
      ([key]) => !active.has(key),
    )
    presetWeights = { ...Object.fromEntries(hidden), ...presetWeights }
  }

  return updateLeaderboard(db, id, {
    ...body,
    ...(presetWeights ? { presetWeights } : {}),
  })
})
