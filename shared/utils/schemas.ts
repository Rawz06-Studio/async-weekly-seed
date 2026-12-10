import { z } from 'zod'
import { isValidTimeInput } from './time'

const optionalText = (max: number) =>
  z
    .string()
    .trim()
    .max(max)
    .optional()
    .nullable()
    .transform((v) => v || null)

/** Shared by the submit form (client) and the API (server). */
export const scoreFormSchema = z.object({
  time: z
    .string()
    .trim()
    .refine(isValidTimeInput, 'Use H:MM:SS or MM:SS, or "ff" for a forfeit'),
  vodUrl: optionalText(500).refine(
    (v) => !v || /^https?:\/\//i.test(v),
    'The VOD link must start with http:// or https://',
  ),
  comment: optionalText(280),
})

export type ScoreForm = z.input<typeof scoreFormSchema>
export type ScoreFormOutput = z.output<typeof scoreFormSchema>
