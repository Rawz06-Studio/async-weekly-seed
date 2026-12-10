import { describe, expect, it } from 'vitest'
import { rankScores } from '../app/utils/ranking'
import {
  effectiveWeights,
  isFrancoPreset,
  normalizePresetKey,
  presetColor,
  PRESET_COLORS,
  presetLabel,
} from '../shared/utils/presets'
import type { ScoreDto } from '../shared/types'

describe('presets', () => {
  it('builds labels from preset keys', () => {
    expect(presetLabel('seed_s9')).toBe('S9')
    expect(presetLabel('seed_franco_easy')).toBe('FRANCO_EASY')
  })

  it.each([
    ['S10', 'seed_s10'],
    ['s10', 'seed_s10'],
    ['seed_s10', 'seed_s10'],
    [' Seed S10 ', 'seed_s10'],
    ['Franco-Hard', 'seed_franco_hard'],
    ['é', null],
    ['', null],
    ['seed_', null],
  ])('normalizes %j to %j', (input, expected) => {
    expect(normalizePresetKey(input)).toBe(expected)
  })

  it('falls back to the default colour', () => {
    expect(presetColor('nope')).toBe(PRESET_COLORS.sky)
    expect(presetColor(null)).toBe(PRESET_COLORS.sky)
    expect(presetColor('red')).toBe(PRESET_COLORS.red)
  })

  it('keeps only visible presets with a weight', () => {
    expect(effectiveWeights({ a: 1, b: 2, c: 0 }, ['a', 'c'])).toEqual({ a: 1 })
  })

  it('detects franco presets', () => {
    expect(isFrancoPreset('seed_franco_hard')).toBe(true)
    expect(isFrancoPreset('seed_s9')).toBe(false)
  })
})

describe('rankScores', () => {
  const score = (id: number, time: number | null) => ({ id, time }) as ScoreDto

  it('uses competition ranking and leaves forfeits unranked', () => {
    const ranked = rankScores([
      score(1, 100),
      score(2, 100),
      score(3, 120),
      score(4, null),
    ])
    expect(ranked.map((s) => s.rank)).toEqual([1, 1, 3, null])
  })
})
