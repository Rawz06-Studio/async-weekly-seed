import { describe, expect, it } from 'vitest'
import { formatTime, isValidTimeInput, parseTimeInput } from '../shared/utils/time'

describe('parseTimeInput', () => {
  it.each([
    ['1:23:45', 5025],
    ['01:02:03', 3723],
    ['59:59', 3599],
    ['0:00:05', 5],
    [' 2:00:00 ', 7200],
  ])('parses %s', (input, expected) => {
    expect(parseTimeInput(input)).toBe(expected)
  })

  it.each(['', 'ff', 'FF', 'forfeit', '  Forfeit '])(
    'treats %j as a forfeit',
    (input) => {
      expect(parseTimeInput(input)).toBeNull()
    },
  )

  it.each(['abc', '1:60:00', '1:00:60', '123:00:00', '12', '1:2:3:4'])(
    'rejects %j',
    (input) => {
      expect(() => parseTimeInput(input)).toThrow(/Invalid time format/)
      expect(isValidTimeInput(input)).toBe(false)
    },
  )
})

describe('formatTime', () => {
  it('formats seconds as H:MM:SS', () => {
    expect(formatTime(5025)).toBe('1:23:45')
    expect(formatTime(5)).toBe('0:00:05')
    expect(formatTime(36000)).toBe('10:00:00')
  })

  it('formats a forfeit', () => {
    expect(formatTime(null)).toBe('Forfeit')
  })

  it('round-trips with parseTimeInput', () => {
    expect(parseTimeInput(formatTime(4321))).toBe(4321)
  })
})
