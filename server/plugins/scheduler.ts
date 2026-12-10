import { Cron } from 'croner'
import { migrate } from 'drizzle-orm/node-postgres/migrator'
import { resolve } from 'node:path'
import { parseList } from '../services/discord'
import {
  ensureDefaultLeaderboard,
  fillQueue,
  getQueue,
  listActiveLeaderboards,
} from '../services/leaderboards'
import { errorMessage, log, since } from '../services/logger'
import { rotationCron, SCHEDULE_TIMEZONE } from '../services/schedule'
import { getActiveSeed, rotateAll } from '../services/seeds'

function summarize(results: Awaited<ReturnType<typeof rotateAll>>, trigger: string) {
  const ok = results.filter((r) => r.ok).length
  const failed = results.length - ok
  const line = `${trigger}: ${ok} seed(s) generated, ${failed} failure(s)`
  if (failed) log.rotation.error(line)
  else log.rotation.info(line)
}

/** A URL without credentials or query string, safe to print. */
function safeUrl(url: string) {
  if (!url) return '(not set)'
  try {
    const u = new URL(url)
    return `${u.protocol}//${u.host}${u.pathname === '/' ? '' : u.pathname}`
  } catch {
    return '(invalid URL)'
  }
}

/**
 * Boot sequence: log the configuration, run migrations, make sure a leaderboard
 * exists with a full queue and an open seed, then register the weekly rotation.
 */
export default defineNitroPlugin(async (nitroApp) => {
  const config = useRuntimeConfig()
  const day = Number(config.seedChangeDay)
  const hour = Number(config.seedChangeHour)

  log.boot.info(
    [
      'configuration:',
      `  database      ${safeUrl(config.databaseUrl)}`,
      `  seed API      ${safeUrl(config.seedApiUrl)}`,
      `  rotation      day ${day}, ${hour}:00 ${SCHEDULE_TIMEZONE}`,
      `  queue size    ${config.presetQueueSize}`,
      `  admins        ${parseList(config.adminDiscordIds).length} Discord ID(s)`,
      `  Discord OAuth ${config.oauth?.discord?.clientId ? 'configured' : 'NOT configured (login disabled)'}`,
      `  webhooks      ${parseList(config.discordWebhooks).length}`,
      `  public URL    ${config.public.appUrl || '(not set)'}`,
    ].join('\n'),
  )
  if (!config.seedApiUrl)
    log.boot.warn('NUXT_SEED_API_URL is empty: every rotation will fail')

  if (config.disableScheduler) {
    log.boot.warn(
      'scheduler disabled (NUXT_DISABLE_SCHEDULER): no migrations, no rotation',
    )
    return
  }

  const db = useDb()
  let start = Date.now()
  try {
    // `migrate` accepts any node-postgres drizzle instance
    await migrate(db as Parameters<typeof migrate>[0], {
      migrationsFolder: resolve(process.cwd(), config.migrationsDir),
    })
    log.boot.success(`database ready, migrations applied (${since(start)})`)
  } catch (err) {
    log.boot.fatal(`database migration failed: ${errorMessage(err)}`)
    throw err
  }

  if (await ensureDefaultLeaderboard(db))
    log.boot.info('fresh database: created leaderboard "Weekly"')

  const deps = useRotationDeps()
  const leaderboards = await listActiveLeaderboards(db)
  for (const lb of leaderboards) {
    await fillQueue(db, lb, deps.queueSize)
    const seed = await getActiveSeed(db, lb.id)
    const queue = await getQueue(db, lb.id)
    log.boot.info(
      `leaderboard "${lb.name}": ${seed ? `open seed #${seed.id} (${seed.preset}, ${seed.scores.length} score(s))` : 'no open seed'}, queue [${queue.join(', ')}]`,
    )
  }

  start = Date.now()
  const missing = await rotateAll(deps, async (lb) => !(await getActiveSeed(db, lb.id)))
  if (missing.length) summarize(missing, `startup (${since(start)})`)

  const expression = rotationCron(day, hour)
  const job = new Cron(
    expression,
    { name: 'weekly-rotation', timezone: SCHEDULE_TIMEZONE, protect: true },
    async () => {
      log.rotation.info('weekly rotation starting')
      const t = Date.now()
      summarize(await rotateAll(useRotationDeps()), `weekly rotation (${since(t)})`)
      log.rotation.info(`next rotation: ${job.nextRun()?.toISOString()}`)
    },
  )
  log.boot.success(
    `weekly rotation "${expression}" (${SCHEDULE_TIMEZONE}), next: ${job.nextRun()?.toISOString()}`,
  )

  nitroApp.hooks.hook('close', async () => {
    log.boot.info('shutting down')
    job.stop()
    await closeDb()
  })
})
