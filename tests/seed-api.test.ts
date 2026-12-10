import { describe, expect, it } from 'vitest'
import { requestSeed } from '../server/services/seed-api'
import { fakeSeedApi, jsonResponse } from './helpers'

describe('requestSeed', () => {
  it('calls /<preset> for regular presets', async () => {
    const api = fakeSeedApi()
    const seed = await requestSeed('https://api.test/', 'seed_s9', api)
    expect(api.calls).toEqual(['https://api.test/seed_s9'])
    expect(seed).toMatchObject({
      version: '8.2',
      settings: { x: 1 },
      francoOptions: null,
    })
  })

  it('calls /franco?level= and keeps only the option fields', async () => {
    const api = fakeSeedApi()
    const seed = await requestSeed('https://api.test', 'seed_franco_hard', api)
    expect(api.calls).toEqual(['https://api.test/franco?level=hard'])
    expect(seed.francoOptions).toEqual([
      { label: 'Opt', description: 'Desc', settingsToApply: { a: 1 } },
    ])
  })

  it('fails on HTTP errors', async () => {
    await expect(
      requestSeed('https://api.test', 'seed_s9', async () => jsonResponse({}, 500)),
    ).rejects.toThrow(/status 500/)
  })

  it('fails on unexpected payloads', async () => {
    await expect(
      requestSeed('https://api.test', 'seed_s9', async () => jsonResponse({ nope: 1 })),
    ).rejects.toThrow(/unexpected payload/)
  })

  it('requires the API URL', async () => {
    await expect(requestSeed('', 'seed_s9', fakeSeedApi())).rejects.toThrow(
      /NUXT_SEED_API_URL/,
    )
  })
})

describe('requestSeed network errors', () => {
  it('reports the network cause', async () => {
    const failing = async () => {
      throw Object.assign(new TypeError('fetch failed'), {
        cause: { code: 'ECONNREFUSED' },
      })
    }
    await expect(requestSeed('https://api.test', 'seed_s9', failing)).rejects.toThrow(
      'Seed API unreachable (https://api.test/seed_s9): ECONNREFUSED',
    )
  })

  it('reports timeouts', async () => {
    const failing = async () => {
      throw Object.assign(new Error('aborted'), { name: 'TimeoutError' })
    }
    await expect(requestSeed('https://api.test', 'seed_s9', failing)).rejects.toThrow(
      /within 120 s/,
    )
  })
})
