import { z } from 'zod'

/**
 * Local development only: log in as a fake Discord user without OAuth.
 * `/auth/dev-login?id=123&name=Link` (admin if the id is in NUXT_ADMIN_DISCORD_IDS).
 * Compiled out of production builds.
 */
export default defineEventHandler(async (event) => {
  if (!import.meta.dev) throw createError({ statusCode: 404 })
  const query = await getValidatedQuery(
    event,
    z.object({
      id: z.string().default('1000'),
      name: z.string().default('Link'),
    }).parse,
  )
  await setUserSession(event, {
    user: {
      discordId: query.id,
      username: query.name.toLowerCase(),
      displayName: query.name,
      avatarUrl: null,
      isAdmin: isAdminId(query.id),
    },
    loggedInAt: Date.now(),
  })
  return sendRedirect(event, '/')
})
