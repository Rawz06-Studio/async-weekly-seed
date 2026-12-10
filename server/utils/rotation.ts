import { eq } from 'drizzle-orm'
import { presets } from '../database/schema'
import { buildSeedEmbed, parseList, postToWebhooks } from '../services/discord'
import { nextRotation } from '../services/schedule'
import { log } from '../services/logger'
import type { RotationDeps } from '../services/seeds'

export function useNextRotation(from = new Date()): Date {
  const config = useRuntimeConfig()
  return nextRotation(Number(config.seedChangeDay), Number(config.seedChangeHour), from)
}

/** Production wiring of the rotation: real DB, seed API and Discord webhooks. */
export function useRotationDeps(): RotationDeps {
  const config = useRuntimeConfig()
  const webhooks = parseList(config.discordWebhooks)
  return {
    db: useDb(),
    seedApiUrl: config.seedApiUrl,
    queueSize: Number(config.presetQueueSize),
    onSeedCreated: async (lb, seed) => {
      if (webhooks.length === 0) {
        log.discord.info('no webhook configured, nothing to notify')
        return
      }
      const [preset] = await useDb()
        .select({ color: presets.color })
        .from(presets)
        .where(eq(presets.key, seed.preset))
      const payload = buildSeedEmbed({
        leaderboardName: lb.name,
        preset: seed.preset,
        color: preset?.color,
        nextRotation: useNextRotation(),
        appUrl: config.public.appUrl || undefined,
      })
      const failures = await postToWebhooks(webhooks, payload)
      for (const f of failures) log.discord.warn(`"${lb.name}": webhook failed — ${f}`)
      log.discord.info(
        `"${lb.name}": notified ${webhooks.length - failures.length}/${webhooks.length} webhook(s)`,
      )
    },
  }
}
