import { getResponseStatus, type H3Event } from 'h3'
import { log } from '../services/logger'

const START = Symbol('request-start')

/**
 * Logs /api and /auth requests with status and duration: successful reads at
 * debug level, writes at info level, failures as warnings (4xx) or errors (5xx).
 */
export default defineNitroPlugin((nitroApp) => {
  nitroApp.hooks.hook('request', (event) => {
    ;(event.context as Record<symbol, number>)[START] = Date.now()
  })

  nitroApp.hooks.hook('afterResponse', (event: H3Event) => {
    const path = event.path
    if (!path.startsWith('/api/') && !path.startsWith('/auth/')) return
    if (path.startsWith('/api/_')) return
    const start = (event.context as Record<symbol, number>)[START]
    const ms = start ? Date.now() - start : 0
    const status = getResponseStatus(event)
    const user = event.context.logUser as string | undefined
    const line = `${event.method} ${path} → ${status} in ${ms}ms${user ? ` (${user})` : ''}`
    if (status >= 500) log.http.error(line)
    else if (status >= 400) log.http.warn(line)
    else if (event.method === 'GET') log.http.debug(line)
    else log.http.info(line)
  })

  // Failed requests skip `afterResponse`: they are logged here instead
  nitroApp.hooks.hook('error', (error, { event }) => {
    const status = (error as { statusCode?: number }).statusCode ?? 500
    if (!event) {
      log.http.error(`background error: ${error.message}`)
      return
    }
    if (status === 404 && !event.path.startsWith('/api/')) return
    const start = (event.context as Record<symbol, number>)[START]
    const ms = start ? Date.now() - start : 0
    const user = event.context.logUser as string | undefined
    const line = `${event.method} ${event.path} → ${status} in ${ms}ms${user ? ` (${user})` : ''}: ${error.message}`
    if (status >= 500) {
      // h3 stores createError's input as `cause`: only print real exceptions
      const cause = (error as { cause?: unknown }).cause
      if (cause instanceof Error) log.http.error(line, cause)
      else log.http.error(line)
    } else log.http.warn(line)
  })
})
