import { relations, sql } from 'drizzle-orm'
import {
  boolean,
  index,
  integer,
  jsonb,
  pgTable,
  serial,
  text,
  timestamp,
  uniqueIndex,
} from 'drizzle-orm/pg-core'
import type { FrancoOption } from '../../shared/types'

const createdAt = () =>
  timestamp('created_at', { withTimezone: true, mode: 'date' }).notNull().defaultNow()

export const presets = pgTable('presets', {
  /** e.g. `seed_s9`; also the path called on the seed API */
  key: text('key').primaryKey(),
  description: text('description').notNull().default(''),
  /** Path called on the seed API, appended to NUXT_SEED_API_URL (e.g. `/api/seed/S10`) */
  apiPath: text('api_path').notNull().default(''),
  /** Name of a colour from PRESET_COLORS */
  color: text('color').notNull().default('sky'),
  /** Hidden presets are never drawn and are left out of the leaderboard editor */
  isActive: boolean('is_active').notNull().default(true),
  createdAt: createdAt(),
})

export const leaderboards = pgTable('leaderboards', {
  id: serial('id').primaryKey(),
  name: text('name').notNull(),
  presetWeights: jsonb('preset_weights').$type<Record<string, number>>().notNull(),
  isActive: boolean('is_active').notNull().default(true),
  createdAt: createdAt(),
})

export const seeds = pgTable(
  'seeds',
  {
    id: serial('id').primaryKey(),
    leaderboardId: integer('leaderboard_id')
      .notNull()
      .references(() => leaderboards.id, { onDelete: 'cascade' }),
    seedUrl: text('seed_url').notNull(),
    preset: text('preset').notNull(),
    version: text('version').notNull(),
    settings: jsonb('settings').$type<unknown>(),
    francoOptions: jsonb('franco_options').$type<FrancoOption[]>(),
    isActive: boolean('is_active').notNull().default(true),
    createdAt: createdAt(),
  },
  (t) => [
    index('seeds_leaderboard_idx').on(t.leaderboardId, t.createdAt),
    // At most one active seed per leaderboard
    uniqueIndex('seeds_one_active_per_leaderboard')
      .on(t.leaderboardId)
      .where(sql`${t.isActive}`),
  ],
)

export const scores = pgTable(
  'scores',
  {
    id: serial('id').primaryKey(),
    seedId: integer('seed_id')
      .notNull()
      .references(() => seeds.id, { onDelete: 'cascade' }),
    discordId: text('discord_id').notNull(),
    playerName: text('player_name').notNull(),
    avatarUrl: text('avatar_url'),
    /** Seconds since start, `null` = forfeit */
    time: integer('time'),
    comment: text('comment'),
    vodUrl: text('vod_url'),
    createdAt: createdAt(),
    updatedAt: timestamp('updated_at', { withTimezone: true, mode: 'date' })
      .notNull()
      .defaultNow(),
  },
  (t) => [uniqueIndex('scores_one_per_player').on(t.seedId, t.discordId)],
)

export const presetQueue = pgTable(
  'preset_queue',
  {
    id: serial('id').primaryKey(),
    leaderboardId: integer('leaderboard_id')
      .notNull()
      .references(() => leaderboards.id, { onDelete: 'cascade' }),
    preset: text('preset').notNull(),
    createdAt: createdAt(),
  },
  (t) => [index('preset_queue_leaderboard_idx').on(t.leaderboardId, t.id)],
)

export const leaderboardsRelations = relations(leaderboards, ({ many }) => ({
  seeds: many(seeds),
  queue: many(presetQueue),
}))

export const seedsRelations = relations(seeds, ({ one, many }) => ({
  leaderboard: one(leaderboards, {
    fields: [seeds.leaderboardId],
    references: [leaderboards.id],
  }),
  scores: many(scores),
}))

export const scoresRelations = relations(scores, ({ one }) => ({
  seed: one(seeds, { fields: [scores.seedId], references: [seeds.id] }),
}))

export const presetQueueRelations = relations(presetQueue, ({ one }) => ({
  leaderboard: one(leaderboards, {
    fields: [presetQueue.leaderboardId],
    references: [leaderboards.id],
  }),
}))

export type Preset = typeof presets.$inferSelect
export type Leaderboard = typeof leaderboards.$inferSelect
export type Seed = typeof seeds.$inferSelect
export type Score = typeof scores.$inferSelect
