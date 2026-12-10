import type { H3Event } from 'h3'
import { parseList } from '../services/discord'

export function isAdminId(discordId: string): boolean {
  return parseList(useRuntimeConfig().adminDiscordIds).includes(discordId)
}

/** Ensures the request comes from a logged-in Discord user listed in NUXT_ADMIN_DISCORD_IDS. */
export async function requireAdmin(event: H3Event) {
  const { user } = await requireUserSession(event)
  if (!isAdminId(user.discordId)) {
    throw createError({ statusCode: 403, message: 'Admins only' })
  }
  return user
}
