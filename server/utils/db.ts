import { drizzle } from 'drizzle-orm/node-postgres'
import pg from 'pg'
import { schema, type Database } from '../database'

let pool: pg.Pool | undefined
let db: Database | undefined

export function useDb(): Database {
  if (!db) {
    const { databaseUrl } = useRuntimeConfig()
    pool = new pg.Pool({ connectionString: databaseUrl, max: 10 })
    db = drizzle(pool, { schema })
  }
  return db
}

export async function closeDb() {
  await pool?.end()
  pool = undefined
  db = undefined
}
