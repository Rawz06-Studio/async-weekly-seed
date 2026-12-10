export function apiErrorMessage(err: unknown): string {
  const e = err as {
    data?: { message?: string; statusMessage?: string } | string
    statusCode?: number
    message?: string
  }
  if (e?.data && typeof e.data === 'object') {
    const message = e.data.message || e.data.statusMessage
    if (message) return message
  }
  // A non-JSON 502/504 comes from the reverse proxy, not from the app
  if (e?.statusCode === 502 || e?.statusCode === 504) {
    return `The server did not answer (HTTP ${e.statusCode}) — it may have timed out or restarted. Check the app logs.`
  }
  return e?.message || 'Something went wrong'
}
