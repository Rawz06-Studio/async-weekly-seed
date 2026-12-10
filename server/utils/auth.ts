import type { H3Event } from 'h3'
import { parseList } from '../services/discord'

export function isAdminId(discordId: string): boolean {
  return parseList(useRuntimeConfig().adminDiscordIds).includes(discordId)
}

/** Ensures a logged-in Discord user (and tags the request logs with their name). */
export async function requirePlayer(event: H3Event) {
  const { user } = await requireUserSession(event)
  event.context.logUser = user.username
  return user
}

/** Ensures the request comes from a logged-in Discord user listed in NUXT_ADMIN_DISCORD_IDS. */
export async function requireAdmin(event: H3Event) {
  const user = await requirePlayer(event)
  if (!isAdminId(user.discordId)) {
    throw createError({ statusCode: 403, message: 'Admins only' })
  }
  return user
}
