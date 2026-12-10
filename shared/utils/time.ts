const TIME_REGEX = /^(?:(\d{1,2}):)?([0-5]?\d):([0-5]?\d)$/

/** Words accepted as a forfeit (also an empty input). */
export const FORFEIT_WORDS = ['ff', 'forfeit'] as const

export function isForfeitInput(input: string): boolean {
  const value = input.trim().toLowerCase()
  return value === '' || (FORFEIT_WORDS as readonly string[]).includes(value)
}

export function isValidTimeInput(input: string): boolean {
  return isForfeitInput(input) || TIME_REGEX.test(input.trim())
}

/**
 * Parses `H:MM:SS`, `MM:SS` or a forfeit word into seconds.
 * Returns `null` for a forfeit and throws on an invalid input.
 */
export function parseTimeInput(input: string): number | null {
  if (isForfeitInput(input)) return null
  const match = TIME_REGEX.exec(input.trim())
  if (!match) {
    throw new Error('Invalid time format. Use H:MM:SS or MM:SS, or "ff" for forfeit')
  }
  const [, h = '0', m = '0', s = '0'] = match
  return Number(h) * 3600 + Number(m) * 60 + Number(s)
}

export function formatTime(seconds: number | null): string {
  if (seconds === null) return 'Forfeit'
  const h = Math.floor(seconds / 3600)
  const m = Math.floor((seconds % 3600) / 60)
  const s = seconds % 60
  return `${h}:${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`
}
