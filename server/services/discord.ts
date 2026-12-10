import { presetColor, presetLabel } from '../../shared/utils/presets'
import type { Fetcher } from './seed-api'

/**
 * Comma-separated list from runtime config. Nuxt may hand over a number
 * (e.g. NUXT_ADMIN_DISCORD_IDS=1234) or an array, hence the `unknown`.
 */
export function parseList(raw: unknown): string[] {
  const parts = Array.isArray(raw) ? raw : String(raw ?? '').split(',')
  return parts
    .map(String)
    .map((v) => v.trim())
    .filter(Boolean)
}

export function buildSeedEmbed(input: {
  leaderboardName: string
  preset: string
  /** Colour name of the preset (see PRESET_COLORS) */
  color?: string | null
  nextRotation: Date | null
  appUrl?: string
  now?: Date
}) {
  const { leaderboardName, preset, color, nextRotation, appUrl, now = new Date() } = input
  const info = {
    label: presetLabel(preset),
    discordColor: presetColor(color).discordColor,
  }
  const ts = (d: Date) => `<t:${Math.floor(d.getTime() / 1000)}:F>`

  const fields = [
    { name: 'Preset', value: info.label, inline: true },
    { name: 'Available from', value: ts(now), inline: true },
  ]
  if (nextRotation) fields.push({ name: 'Until', value: ts(nextRotation), inline: true })
  if (appUrl) {
    fields.push({
      name: 'Website',
      value: `[Go to ${leaderboardName}](${appUrl})`,
      inline: true,
    })
  }

  return {
    embeds: [
      {
        title: `🗡️ New seed available — ${leaderboardName}`,
        description: `This week's **${info.label}** seed is live! Jump in and race it before the next rotation.`,
        color: info.discordColor,
        ...(appUrl ? { url: appUrl } : {}),
        fields,
        footer: { text: 'OoTR Async Weekly' },
        timestamp: now.toISOString(),
      },
    ],
  }
}

/** Posts the payload to every webhook. Never throws: returns the failures. */
export async function postToWebhooks(
  webhooks: string[],
  payload: unknown,
  fetcher: Fetcher = fetch,
): Promise<string[]> {
  const failures: string[] = []
  await Promise.all(
    webhooks.map(async (url) => {
      try {
        const res = await fetcher(url, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(payload),
          signal: AbortSignal.timeout(10_000),
        })
        if (!res.ok) failures.push(`status ${res.status}`)
      } catch (err) {
        failures.push(err instanceof Error ? err.message : String(err))
      }
    }),
  )
  return failures
}
