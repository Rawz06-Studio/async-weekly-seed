export interface FrancoOption {
  label: string
  description: string
  settingsToApply: Record<string, unknown>
}

export interface ScoreDto {
  id: number
  discordId: string
  playerName: string
  avatarUrl: string | null
  time: number | null
  comment: string | null
  vodUrl: string | null
  createdAt: string
  updatedAt: string
}

export interface SeedDto {
  id: number
  leaderboardId: number
  seedUrl: string
  preset: string
  version: string
  francoOptions: FrancoOption[] | null
  isActive: boolean
  createdAt: string
}

export interface SeedWithScoresDto extends SeedDto {
  scores: ScoreDto[]
}

export interface CurrentLeaderboardDto {
  id: number
  name: string
  seed: SeedWithScoresDto | null
}

export interface HomeDto {
  leaderboards: CurrentLeaderboardDto[]
  nextSeedAt: string | null
}

export interface ArchiveListItemDto extends SeedDto {
  leaderboardName: string
  participants: number
}

export interface ArchiveDetailDto extends SeedWithScoresDto {
  leaderboardName: string
}

export interface RulesetDto {
  key: string
  name: string
  weight: number
  probability: number
  description: string
}

export interface LeaderboardRulesetsDto {
  id: number
  name: string
  rulesets: RulesetDto[]
}

export interface UpcomingDto {
  leaderboards: { id: number; name: string }[]
  rows: { date: string; presets: (string | null)[] }[]
}

export interface AdminLeaderboardDto {
  id: number
  name: string
  isActive: boolean
  presetWeights: Record<string, number>
  queue: string[]
  currentSeed: SeedWithScoresDto | null
}

export interface PresetDto {
  key: string
  label: string
  description: string
  /** Path called on the seed API, e.g. `/api/seed/S10` */
  apiPath: string
  color: string
  isActive: boolean
}
