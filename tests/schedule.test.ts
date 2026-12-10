import { describe, expect, it } from 'vitest'
import { nextRotation, nextRotations, rotationCron } from '../server/services/schedule'

describe('schedule', () => {
  it('builds the cron expression', () => {
    expect(rotationCron(3, 20)).toBe('0 20 * * 3')
  })

  it('rejects invalid values', () => {
    expect(() => rotationCron(7, 20)).toThrow()
    expect(() => rotationCron(3, 24)).toThrow()
  })

  it('computes the next Wednesday 20:00 in Paris (winter time)', () => {
    const next = nextRotation(3, 20, new Date('2026-12-10T12:00:00Z'))
    expect(next.toISOString()).toBe('2026-12-16T19:00:00.000Z')
  })

  it('follows daylight saving time', () => {
    const next = nextRotation(3, 20, new Date('2026-07-01T00:00:00Z'))
    expect(next.toISOString()).toBe('2026-07-01T18:00:00.000Z')
  })

  it('returns weekly dates', () => {
    const [a, b] = nextRotations(3, 20, 2, new Date('2026-12-10T12:00:00Z'))
    expect(b!.getTime() - a!.getTime()).toBe(7 * 24 * 3600 * 1000)
  })
})
