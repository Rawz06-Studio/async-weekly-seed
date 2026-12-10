import { Cron } from 'croner'
import { migrate } from 'drizzle-orm/node-postgres/migrator'
import { resolve } from 'node:path'
import {
  ensureDefaultLeaderboard,
  fillQueue,
  listActiveLeaderboards,
} from '../services/leaderboards'
import { rotationCron, SCHEDULE_TIMEZONE } from '../services/schedule'
import { getActiveSeed, rotateAll } from '../services/seeds'

function logResults(results: Awaited<ReturnType<typeof rotateAll>>) {
  for (const r of results) {
    if (r.ok) console.info(`[rotation] "${r.leaderboard}" ok (seed #${r.seedId})`)
    else console.error(`[rotation] "${r.leaderboard}" failed: ${r.error}`)
  }
}

/**
 * Boot sequence: run migrations, make sure a leaderboard exists with a full
 * queue and an open seed, then register the weekly rotation.
 */
export default defineNitroPlugin(async (nitroApp) => {
  const config = useRuntimeConfig()
  if (config.disableScheduler) {
    console.info('[scheduler] disabled (NUXT_DISABLE_SCHEDULER)')
    return
  }

  const db = useDb()
  // `migrate` accepts any node-postgres drizzle instance
  await migrate(db as Parameters<typeof migrate>[0], {
    migrationsFolder: resolve(process.cwd(), config.migrationsDir),
  })

  if (await ensureDefaultLeaderboard(db))
    console.info('[setup] created default leaderboard')

  const deps = useRotationDeps()
  for (const lb of await listActiveLeaderboards(db)) {
    await fillQueue(db, lb, deps.queueSize)
  }
  logResults(await rotateAll(deps, async (lb) => !(await getActiveSeed(db, lb.id))))

  const expression = rotationCron(
    Number(config.seedChangeDay),
    Number(config.seedChangeHour),
  )
  const job = new Cron(
    expression,
    { name: 'weekly-rotation', timezone: SCHEDULE_TIMEZONE, protect: true },
    async () => logResults(await rotateAll(useRotationDeps())),
  )
  console.info(
    `[scheduler] weekly rotation "${expression}" (${SCHEDULE_TIMEZONE}), next: ${job.nextRun()?.toISOString()}`,
  )

  nitroApp.hooks.hook('close', async () => {
    job.stop()
    await closeDb()
  })
})
