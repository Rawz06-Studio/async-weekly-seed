import { Cron } from 'croner'

export const SCHEDULE_TIMEZONE = 'Europe/Paris'

export function rotationCron(day: number, hour: number): string {
  if (!Number.isInteger(day) || day < 0 || day > 6) {
    throw new Error(`Invalid seed change day "${day}" (expected 0-6)`)
  }
  if (!Number.isInteger(hour) || hour < 0 || hour > 23) {
    throw new Error(`Invalid seed change hour "${hour}" (expected 0-23)`)
  }
  return `0 ${hour} * * ${day}`
}

/** Next `count` rotation dates strictly after `from`. */
export function nextRotations(
  day: number,
  hour: number,
  count = 1,
  from: Date = new Date(),
): Date[] {
  const cron = new Cron(rotationCron(day, hour), {
    timezone: SCHEDULE_TIMEZONE,
    paused: true,
  })
  return cron.nextRuns(count, from)
}

export function nextRotation(day: number, hour: number, from: Date = new Date()): Date {
  const [next] = nextRotations(day, hour, 1, from)
  if (!next) throw new Error('Could not compute next rotation date')
  return next
}
