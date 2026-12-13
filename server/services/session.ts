const DAY = 24 * 60 * 60 * 1000

/** How often an active session cookie is re-issued (and so pushed back). */
export const SESSION_REFRESH_INTERVAL = DAY

export interface SessionState {
  isAdmin: boolean
  /** Last time the cookie was issued; falls back to loggedInAt for older sessions */
  refreshedAt?: number
  loggedInAt?: number
}

export type SessionAction =
  { type: 'keep' } | { type: 'expire' } | { type: 'refresh'; isAdmin: boolean }

/**
 * Decides what to do with a logged-in session on a visit: log it out once it has been
 * idle longer than maxAgeDays, re-issue it at most once a day so the deadline slides,
 * and right away when the admin list no longer matches what the session says.
 */
export function sessionAction(
  session: SessionState,
  isAdminNow: boolean,
  maxAgeDays: number,
  now = Date.now(),
): SessionAction {
  const lastSeen = session.refreshedAt ?? session.loggedInAt ?? 0
  if (now - lastSeen > maxAgeDays * DAY) return { type: 'expire' }
  if (now - lastSeen >= SESSION_REFRESH_INTERVAL || session.isAdmin !== isAdminNow) {
    return { type: 'refresh', isAdmin: isAdminNow }
  }
  return { type: 'keep' }
}
