import { describe, expect, it } from 'vitest'
import { rankScores } from '../app/utils/ranking'
import { isFrancoPreset, presetInfo, presetLabel } from '../shared/utils/presets'
import type { ScoreDto } from '../shared/types'

describe('presets', () => {
  it('builds labels from preset keys', () => {
    expect(presetLabel('seed_s9')).toBe('S9')
    expect(presetLabel('seed_franco_easy')).toBe('FRANCO_EASY')
  })

  it('falls back for unknown presets', () => {
    const info = presetInfo('seed_unknown')
    expect(info.label).toBe('UNKNOWN')
    expect(info.description).toBe('No description available.')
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
