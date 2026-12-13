import { describe, expect, it } from 'vitest'

import { sessionAction } from '../server/services/session'

const DAY = 24 * 60 * 60 * 1000
const now = Date.UTC(2026, 11, 13, 12)

describe('sessionAction', () => {
  it('keeps a session refreshed less than a day ago', () => {
    expect(
      sessionAction({ isAdmin: false, refreshedAt: now - DAY / 2 }, false, 30, now),
    ).toEqual({
      type: 'keep',
    })
  })

  it('re-issues a session last refreshed a day or more ago', () => {
    expect(
      sessionAction({ isAdmin: false, refreshedAt: now - DAY }, false, 30, now),
    ).toEqual({
      type: 'refresh',
      isAdmin: false,
    })
  })

  it('keeps sliding: 29 idle days is still valid', () => {
    expect(
      sessionAction({ isAdmin: true, refreshedAt: now - 29 * DAY }, true, 30, now).type,
    ).toBe('refresh')
  })

  it('logs out a session idle for longer than the limit', () => {
    expect(
      sessionAction({ isAdmin: false, refreshedAt: now - 31 * DAY }, false, 30, now),
    ).toEqual({ type: 'expire' })
  })

  it('falls back to loggedInAt for sessions created before the refresh existed', () => {
    expect(
      sessionAction({ isAdmin: false, loggedInAt: now - 2 * DAY }, false, 30, now).type,
    ).toBe('refresh')
    expect(sessionAction({ isAdmin: false }, false, 30, now).type).toBe('expire')
  })

  it('refreshes right away when the admin rights changed', () => {
    expect(sessionAction({ isAdmin: true, refreshedAt: now }, false, 30, now)).toEqual({
      type: 'refresh',
      isAdmin: false,
    })
    expect(sessionAction({ isAdmin: false, refreshedAt: now }, true, 30, now)).toEqual({
      type: 'refresh',
      isAdmin: true,
    })
  })
})
