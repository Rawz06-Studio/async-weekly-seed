import type { H3Event } from 'h3'

interface DiscordUser {
  id: string
  username: string
  global_name: string | null
  avatar: string | null
}

function safeRedirect(path: string | undefined) {
  return path?.startsWith('/') && !path.startsWith('//') ? path : '/'
}

export default defineOAuthDiscordEventHandler({
  config: { scope: ['identify'] },
  async onSuccess(requestEvent, { user }: { user: DiscordUser }) {
    // nuxt-auth-utils types the event for the upcoming h3 v2; at runtime it is the h3 v1 event.
    const event = requestEvent as unknown as H3Event
    await setUserSession(event, {
      user: {
        discordId: user.id,
        username: user.username,
        displayName: user.global_name || user.username,
        avatarUrl: user.avatar
          ? `https://cdn.discordapp.com/avatars/${user.id}/${user.avatar}.png?size=64`
          : null,
        isAdmin: isAdminId(user.id),
      },
      loggedInAt: Date.now(),
    })
    const redirect = getCookie(event, 'auth_redirect')
    deleteCookie(event, 'auth_redirect')
    return sendRedirect(event, safeRedirect(redirect))
  },
  onError(requestEvent, error) {
    console.error('[auth] Discord OAuth error', error)
    return sendRedirect(requestEvent as unknown as H3Event, '/?auth_error=1')
  },
})
