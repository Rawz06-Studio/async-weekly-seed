import { log } from '../services/logger'
import { sessionAction } from '../services/session'

// The Discord callback and nuxt-auth-utils' own endpoints manage the session themselves.
const SKIPPED = ['/_nuxt/', '/auth/', '/api/_auth/', '/__nuxt']

// A server-rendered page re-sends the visitor's cookie on each of its internal API
// calls: a cookie handled in the last few seconds is left alone.
const RECENT_MS = 10_000
const recent = new Map<string, number>()

function seenRecently(cookie: string, now: number) {
  for (const [key, at] of recent) {
    if (now - at > RECENT_MS) recent.delete(key)
  }
  if (recent.has(cookie)) return true
  recent.set(cookie, now)
  return false
}

/** Keeps active players logged in: slides the session deadline on each visit. */
export default defineEventHandler(async (event) => {
  if (SKIPPED.some((prefix) => event.path.startsWith(prefix))) return
  const config = useRuntimeConfig()
  const cookie = getCookie(event, config.session.name)
  if (!cookie || seenRecently(cookie, Date.now())) return

  const session = await getUserSession(event)
  const user = session.user
  if (!user) return

  const action = sessionAction(
    {
      isAdmin: user.isAdmin,
      refreshedAt: session.refreshedAt,
      loggedInAt: session.loggedInAt,
    },
    isAdminId(user.discordId),
    Number(config.sessionMaxAgeDays),
  )
  if (action.type === 'expire') {
    log.auth.info(`${user.username}'s session expired after inactivity`)
    await clearUserSession(event)
  } else if (action.type === 'refresh') {
    if (action.isAdmin !== user.isAdmin) {
      log.auth.info(
        `${user.username} ${action.isAdmin ? 'is now' : 'is no longer'} admin`,
      )
    }
    await setUserSession(event, {
      user: { ...user, isAdmin: action.isAdmin },
      refreshedAt: Date.now(),
    })
  }
})
