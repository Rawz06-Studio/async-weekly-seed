import { describe, expect, it } from 'vitest'
import { apiErrorMessage } from '../app/utils/errors'
import {
  formatClock,
  formatDate,
  formatDateTime,
  formatLongDate,
  formatShortDateTime,
  plural,
} from '../app/utils/format'
import { scoreFormSchema } from '../shared/utils/schemas'

describe('scoreFormSchema', () => {
  it('accepts a valid entry and nulls empty optionals', () => {
    expect(
      scoreFormSchema.parse({ time: ' 1:02:03 ', vodUrl: '', comment: '  ' }),
    ).toEqual({
      time: '1:02:03',
      vodUrl: null,
      comment: null,
    })
  })

  it('accepts forfeits', () => {
    expect(scoreFormSchema.safeParse({ time: 'ff' }).success).toBe(true)
  })

  it('rejects bad times and non-http links', () => {
    expect(scoreFormSchema.safeParse({ time: 'soon' }).success).toBe(false)
    expect(
      scoreFormSchema.safeParse({ time: '1:00:00', vodUrl: 'javascript:alert(1)' })
        .success,
    ).toBe(false)
    expect(
      scoreFormSchema.safeParse({ time: '1:00:00', comment: 'x'.repeat(281) }).success,
    ).toBe(false)
  })
})

describe('formatters (Europe/Paris)', () => {
  const date = '2026-12-16T19:00:00.000Z'

  it('formats dates in Paris time', () => {
    expect(formatDateTime(date)).toBe('16 Dec 2026, 20:00')
    expect(formatShortDateTime(date)).toBe('Wed 16 Dec, 20:00')
    expect(formatDate(date)).toBe('16 Dec 2026')
    expect(formatLongDate(date)).toBe('Wed, 16 Dec 2026')
    expect(formatClock(date)).toBe('20:00 CET')
  })

  it('pluralises', () => {
    expect(plural(1, 'participant')).toBe('1 participant')
    expect(plural(3, 'participant')).toBe('3 participants')
  })

  it('extracts API error messages', () => {
    expect(apiErrorMessage({ data: { message: 'Nope' } })).toBe('Nope')
    expect(apiErrorMessage(new Error('Boom'))).toBe('Boom')
    expect(apiErrorMessage(null)).toBe('Something went wrong')
    expect(
      apiErrorMessage({
        statusCode: 502,
        data: '<html>Bad Gateway</html>',
        message: 'x',
      }),
    ).toMatch(/did not answer/)
  })
})
