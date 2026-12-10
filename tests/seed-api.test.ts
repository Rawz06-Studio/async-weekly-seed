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
    ).rejects.toThrow(/HTTP 500 after/)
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
      /Seed API unreachable after [\d.]+s \(https:\/\/api.test\/seed_s9\): ECONNREFUSED/,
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

describe('requestSeed error bodies', () => {
  it('includes the start of the error body', async () => {
    const failing = async () =>
      new Response('preset   seed_s10\n not found', { status: 404 })
    await expect(requestSeed('https://api.test', 'seed_s10', failing)).rejects.toThrow(
      /HTTP 404 .*: preset seed_s10 not found$/,
    )
  })

  it('reports invalid JSON', async () => {
    await expect(
      requestSeed('https://api.test', 'seed_s9', async () => new Response('<html>')),
    ).rejects.toThrow(/invalid JSON/)
  })
})
