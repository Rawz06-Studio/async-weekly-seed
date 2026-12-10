import { z } from 'zod'
import { normalizePresetKey } from '#shared/utils/presets'
import { createPreset, toPresetDto } from '../../../services/presets'

const bodySchema = z.object({
  key: z.string().transform((v, ctx) => {
    const key = normalizePresetKey(v)
    if (!key) {
      ctx.addIssue({ code: 'custom', message: 'Use letters, digits or _ (e.g. "s10")' })
      return z.NEVER
    }
    return key
  }),
  description: z.string().trim().max(500).default(''),
  apiPath: apiPathSchema.optional(),
  color: presetColorSchema,
})

export default defineEventHandler(async (event) => {
  await requireAdmin(event)
  const body = await readValidatedBody(event, bodySchema.parse)
  return toPresetDto(await createPreset(useDb(), body))
})
