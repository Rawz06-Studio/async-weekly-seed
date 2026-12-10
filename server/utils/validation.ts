import { z } from 'zod'

export const idParam = z.object({ id: z.coerce.number().int().positive() })

export const presetWeightsSchema = z
  .record(
    z.string().regex(/^seed_[a-z0-9_]+$/, 'Preset keys look like "seed_xxx"'),
    z.number().int().min(0),
  )
  .refine(
    (w) => Object.values(w).some((v) => v > 0),
    'At least one preset needs a weight above 0',
  )
