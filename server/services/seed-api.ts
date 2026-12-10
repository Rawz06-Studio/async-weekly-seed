import { isFrancoPreset } from '../../shared/utils/presets'
import type { FrancoOption } from '../../shared/types'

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
  let res: Response
  try {
    res = await fetcher(url, { signal: AbortSignal.timeout(120_000) })
  } catch (err) {
    throw new Error(`Seed API unreachable (${url}): ${describeNetworkError(err)}`, { cause: err })
  }
  if (!res.ok) throw new Error(`Seed API responded with status ${res.status} (${url})`)
  return res.json()
}

/** Asks the seed generation API for a new seed of the given preset. */
export async function requestSeed(
  apiUrl: string,
  preset: string,
  fetcher: Fetcher = fetch,
): Promise<GeneratedSeed> {
  if (!apiUrl) throw new Error('NUXT_SEED_API_URL is not configured')
  const base = apiUrl.replace(/\/+$/, '')

  if (isFrancoPreset(preset)) {
    const level = preset.replace('seed_franco_', '')
    const data = (await getJson(
      fetcher,
      `${base}/franco?level=${encodeURIComponent(level)}`,
    )) as FrancoPayload
    assertSeedPayload(data?.seed)
    return {
      seedUrl: data.seed.seedUrl,
      version: data.seed.version,
      settings: data.seed.usedSettings ?? null,
      francoOptions: (data.options ?? []).map(
        ({ label, description, settingsToApply }) => ({
          label,
          description,
          settingsToApply,
        }),
      ),
    }
  }

  const data = await getJson(fetcher, `${base}/${encodeURIComponent(preset)}`)
  assertSeedPayload(data)
  return {
    seedUrl: data.seedUrl,
    version: data.version,
    settings: data.usedSettings ?? null,
    francoOptions: null,
  }
}
