import { z } from 'zod'
import { PRESET_COLOR_NAMES, PRESET_KEY_REGEX } from '#shared/utils/presets'

export const idParam = z.object({ id: z.coerce.number().int().positive() })

export const presetWeightsSchema = z.record(
  z.string().regex(PRESET_KEY_REGEX, 'Preset keys look like "seed_xxx"'),
  z.number().int().min(0),
)

export const apiPathSchema = z
  .string()
  .trim()
  .max(200)
  .regex(/^\/[\w\-./?=&%]*$/, 'Must start with / (e.g. /api/seed/S10)')

export const presetColorSchema = z.enum(PRESET_COLOR_NAMES as [string, ...string[]])
