import { describe, expect, it, vi } from 'vitest'
import { buildSeedEmbed, parseList, postToWebhooks } from '../server/services/discord'
import { jsonResponse } from './helpers'

describe('discord', () => {
  it('parses comma separated lists', () => {
    expect(parseList(' a, b ,,c ')).toEqual(['a', 'b', 'c'])
    expect(parseList('')).toEqual([])
    expect(parseList(undefined)).toEqual([])
    expect(parseList(1000)).toEqual(['1000'])
    expect(parseList(['1', 2])).toEqual(['1', '2'])
  })

  it('builds the embed', () => {
    const now = new Date('2026-12-16T19:00:00Z')
    const payload = buildSeedEmbed({
      leaderboardName: 'Weekly',
      preset: 'seed_tot',
      color: 'purple',
      nextRotation: new Date('2026-12-23T19:00:00Z'),
      appUrl: 'https://example.test',
      now,
    })
    const embed = payload.embeds[0]!
    expect(embed.title).toContain('Weekly')
    expect(embed.color).toBe(0x7c3aed)
    expect(embed.url).toBe('https://example.test')
    expect(embed.fields.map((f) => f.name)).toEqual([
      'Preset',
      'Available from',
      'Until',
      'Website',
    ])
    expect(embed.fields[1]!.value).toBe(`<t:${now.getTime() / 1000}:F>`)
  })

  it('omits optional fields', () => {
    const embed = buildSeedEmbed({
      leaderboardName: 'W',
      preset: 'seed_x',
      nextRotation: null,
    }).embeds[0]!
    expect(embed.fields.map((f) => f.name)).toEqual(['Preset', 'Available from'])
    expect(embed).not.toHaveProperty('url')
  })

  it('posts to every webhook and reports failures without throwing', async () => {
    const fetcher = vi
      .fn()
      .mockResolvedValueOnce(jsonResponse({}, 200))
      .mockResolvedValueOnce(jsonResponse({}, 404))
      .mockRejectedValueOnce(new Error('network down'))
    const failures = await postToWebhooks(['a', 'b', 'c'], { x: 1 }, fetcher)
    expect(fetcher).toHaveBeenCalledTimes(3)
    expect(failures.sort()).toEqual(['network down', 'status 404'])
  })
})
