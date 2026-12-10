import { PGlite } from '@electric-sql/pglite'
import { drizzle } from 'drizzle-orm/pglite'
import { migrate } from 'drizzle-orm/pglite/migrator'
import { schema, type Database } from '../server/database'
import type { Fetcher } from '../server/services/seed-api'

/** Fresh in-memory Postgres with the real migrations applied. */
export async function createTestDb(): Promise<Database> {
  const db = drizzle(new PGlite(), { schema })
  await migrate(db, { migrationsFolder: './server/database/migrations' })
  return db as unknown as Database
}

/** Deterministic `Math.random` replacement cycling through the given values. */
export function sequence(...values: number[]) {
  let i = 0
  return () => values[i++ % values.length]!
}

export function jsonResponse(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json' },
  })
}

/** A fake seed API answering `{seedUrl, version}` for any regular preset. */
export function fakeSeedApi(): Fetcher & { calls: string[] } {
  const calls: string[] = []
  const fetcher = (async (url: string) => {
    calls.push(url)
    if (url.includes('/franco')) {
      return jsonResponse({
        seed: {
          seedUrl: `https://ootr.test/franco/${calls.length}`,
          version: '8.2',
          usedSettings: {},
        },
        options: [
          { label: 'Opt', description: 'Desc', settingsToApply: { a: 1 }, extra: true },
        ],
      })
    }
    return jsonResponse({
      seedUrl: `https://ootr.test/seed/${calls.length}`,
      version: '8.2',
      usedSettings: { x: 1 },
    })
  }) as Fetcher & { calls: string[] }
  fetcher.calls = calls
  return fetcher
}
