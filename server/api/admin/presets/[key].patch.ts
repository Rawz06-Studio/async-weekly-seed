import { z } from 'zod'
import { PRESET_KEY_REGEX } from '#shared/utils/presets'
import { toPresetDto, updatePreset } from '../../../services/presets'

const paramsSchema = z.object({ key: z.string().regex(PRESET_KEY_REGEX) })
const bodySchema = z
  .object({
    description: z.string().trim().max(500),
    apiPath: apiPathSchema,
    color: presetColorSchema,
    isActive: z.boolean(),
  })
  .partial()

export default defineEventHandler(async (event) => {
  await requireAdmin(event)
  const { key } = await getValidatedRouterParams(event, paramsSchema.parse)
  const body = await readValidatedBody(event, bodySchema.parse)
  const preset = await updatePreset(
    useDb(),
    key,
    body,
    Number(useRuntimeConfig().presetQueueSize),
  )
  return toPresetDto(preset)
})
