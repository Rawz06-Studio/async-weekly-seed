import type { ScoreDto } from '#shared/types'

export type RankedScore = ScoreDto & { rank: number | null }

/**
 * Standard competition ranking ("1224"): equal times share a rank,
 * forfeits are unranked. Expects scores sorted by time (nulls last).
 */
export function rankScores(scores: ScoreDto[]): RankedScore[] {
  let rank = 0
  let previous: number | null = null
  return scores.map((score, index) => {
    if (score.time === null) return { ...score, rank: null }
    if (score.time !== previous) rank = index + 1
    previous = score.time
    return { ...score, rank }
  })
}
