import { z } from 'zod'

/**
 * Local development only: log in as a fake Discord user without OAuth.
 * `/auth/dev-login?id=123&name=Link` (admin if the id is in NUXT_ADMIN_DISCORD_IDS).
 * `&idleDays=31` fakes a session last used that many days ago.
 * Compiled out of production builds.
 */
export default defineEventHandler(async (event) => {
  if (!import.meta.dev) throw createError({ statusCode: 404 })
  const query = await getValidatedQuery(
    event,
    z.object({
      id: z.string().default('1000'),
      name: z.string().default('Link'),
      idleDays: z.coerce.number().min(0).default(0),
    }).parse,
  )
  const at = Date.now() - query.idleDays * 24 * 60 * 60 * 1000
  await replaceUserSession(event, {
    user: {
      discordId: query.id,
      username: query.name.toLowerCase(),
      displayName: query.name,
      avatarUrl: null,
      isAdmin: isAdminId(query.id),
    },
    loggedInAt: at,
    refreshedAt: at,
  })
  return sendRedirect(event, '/')
})
