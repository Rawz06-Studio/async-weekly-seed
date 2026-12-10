import type { ScoreDto, SeedDto, SeedWithScoresDto } from '../../shared/types'
import type { Score, Seed } from '../database/schema'

export function toScoreDto(s: Score): ScoreDto {
  return {
    id: s.id,
    discordId: s.discordId,
    playerName: s.playerName,
    avatarUrl: s.avatarUrl,
    time: s.time,
    comment: s.comment,
    vodUrl: s.vodUrl,
    createdAt: s.createdAt.toISOString(),
    updatedAt: s.updatedAt.toISOString(),
  }
}

export function toSeedDto(s: Seed): SeedDto {
  return {
    id: s.id,
    leaderboardId: s.leaderboardId,
    seedUrl: s.seedUrl,
    preset: s.preset,
    version: s.version,
    francoOptions: s.francoOptions ?? null,
    isActive: s.isActive,
    createdAt: s.createdAt.toISOString(),
  }
}

export function toSeedWithScoresDto(s: Seed & { scores: Score[] }): SeedWithScoresDto {
  return { ...toSeedDto(s), scores: s.scores.map(toScoreDto) }
}
