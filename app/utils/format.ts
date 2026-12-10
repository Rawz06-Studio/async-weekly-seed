const TZ = 'Europe/Paris'
const LOCALE = 'en-GB'

type DateInput = string | number | Date

const fmt = (options: Intl.DateTimeFormatOptions) => (value: DateInput) =>
  new Date(value).toLocaleString(LOCALE, { timeZone: TZ, ...options })

/** 10 Dec 2026, 20:00 */
export const formatDateTime = fmt({
  day: 'numeric',
  month: 'short',
  year: 'numeric',
  hour: '2-digit',
  minute: '2-digit',
})

/** Wed 16 Dec, 20:00 */
export const formatShortDateTime = fmt({
  weekday: 'short',
  day: 'numeric',
  month: 'short',
  hour: '2-digit',
  minute: '2-digit',
})

/** 10 Dec 2026 */
export const formatDate = fmt({ day: 'numeric', month: 'short', year: 'numeric' })

/** Wed 16 Dec 2026 */
export const formatLongDate = fmt({
  weekday: 'short',
  day: 'numeric',
  month: 'short',
  year: 'numeric',
})

/** 20:00 CET */
export const formatClock = (value: DateInput) =>
  new Date(value).toLocaleTimeString(LOCALE, {
    timeZone: TZ,
    hour: '2-digit',
    minute: '2-digit',
    timeZoneName: 'short',
  })

export function plural(count: number, word: string) {
  return `${count} ${word}${count === 1 ? '' : 's'}`
}
