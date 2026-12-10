import { z } from 'zod'

/** Remembers where to come back after Discord, then starts the OAuth flow. */
export default defineEventHandler(async (event) => {
  const { redirect } = await getValidatedQuery(
    event,
    z.object({ redirect: z.string().optional() }).parse,
  )
  if (redirect?.startsWith('/') && !redirect.startsWith('//')) {
    setCookie(event, 'auth_redirect', redirect, {
      httpOnly: true,
      sameSite: 'lax',
      maxAge: 600,
      path: '/',
    })
  }
  return sendRedirect(event, '/auth/discord')
})
