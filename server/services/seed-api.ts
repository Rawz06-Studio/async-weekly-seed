import { presetLabel } from '../../shared/utils/presets'
import type { FrancoOption } from '../../shared/types'
import { log, since } from './logger'

export type Fetcher = (url: string, init?: RequestInit) => Promise<Response>

export interface GeneratedSeed {
  seedUrl: string
  version: string
  settings: unknown
  francoOptions: FrancoOption[] | null
}

interface SeedPayload {
  seedUrl: string
  version: string
  usedSettings?: unknown
}

interface FrancoPayload {
  seed: SeedPayload
  options: (FrancoOption & Record<string, unknown>)[]
}

function assertSeedPayload(value: unknown): asserts value is SeedPayload {
  const v = value as Partial<SeedPayload> | null
  if (!v || typeof v.seedUrl !== 'string' || typeof v.version !== 'string') {
    throw new Error('Seed API returned an unexpected payload')
  }
}

/** "fetch failed" alone says nothing: surface the network cause (ECONNREFUSED, timeout…). */
function describeNetworkError(err: unknown): string {
  const e = err as {
    name?: string
    message?: string
    cause?: { code?: string; message?: string }
  }
  if (e?.name === 'TimeoutError') return 'no answer within 120 s'
  return e?.cause?.code || e?.cause?.message || e?.message || String(err)
}

async function getJson(fetcher: Fetcher, url: string): Promise<unknown> {
  const start = Date.now()
  log.seedApi.info(`GET ${url}`)
  let res: Response
  try {
    res = await fetcher(url, { signal: AbortSignal.timeout(120_000) })
  } catch (err) {
    throw new Error(
      `Seed API unreachable after ${since(start)} (${url}): ${describeNetworkError(err)}`,
      { cause: err },
    )
  }
  if (!res.ok) {
    const body = (await res.text().catch(() => ''))
      .replace(/\s+/g, ' ')
      .trim()
      .slice(0, 300)
    throw new Error(
      `Seed API answered HTTP ${res.status} after ${since(start)} (${url})${body ? `: ${body}` : ''}`,
    )
  }
  log.seedApi.info(`HTTP ${res.status} in ${since(start)} (${url})`)
  try {
    return await res.json()
  } catch {
    throw new Error(`Seed API returned invalid JSON (${url})`)
  }
}

/** Asks the seed generation API for a new seed of the given preset. */
/** Default path of a preset on the seed API: `seed_s10` → `/api/seed/S10`. */
export function defaultApiPath(preset: string): string {
  return `/api/seed/${presetLabel(preset)}`
}

function isFrancoPayload(value: unknown): value is FrancoPayload {
  const v = value as Partial<FrancoPayload> | null
  return !!v && typeof v === 'object' && 'seed' in v && Array.isArray(v.options)
}

/**
 * Asks the seed generation API for a new seed: GET `apiUrl` + `path`.
 * Tournament presets answer `{ seed, options }` (drawn options), the others
 * answer the seed directly: the payload shape decides, not the preset name.
 */
export async function requestSeed(
  apiUrl: string,
  path: string,
  fetcher: Fetcher = fetch,
): Promise<GeneratedSeed> {
  if (!apiUrl) throw new Error('NUXT_SEED_API_URL is not configured')
  const url = `${apiUrl.replace(/\/+$/, '')}/${path.replace(/^\/+/, '')}`
  const data = await getJson(fetcher, url)

  if (isFrancoPayload(data)) {
    assertSeedPayload(data.seed)
    return {
      seedUrl: data.seed.seedUrl,
      version: data.seed.version,
      settings: data.seed.usedSettings ?? null,
      francoOptions: data.options.map(({ label, description, settingsToApply }) => ({
        label,
        description,
        settingsToApply,
      })),
    }
  }

  assertSeedPayload(data)
  return {
    seedUrl: data.seedUrl,
    version: data.version,
    settings: data.usedSettings ?? null,
    francoOptions: null,
  }
}
