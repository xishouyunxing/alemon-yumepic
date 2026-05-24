import { mkdtemp, readFile, rm } from 'node:fs/promises'
import { join } from 'node:path'
import { tmpdir } from 'node:os'
import { describe, expect, it } from 'vitest'
import { loadConfig, missingConfig, normalizeConfig, redactConfig, saveConfig } from '../src/config'

describe('config', () => {
  it('normalizes defaults and clamps count', () => {
    const config = normalizeConfig({
      n: 99,
      quality: 'bad' as any,
      format: 'gif' as any,
      size: 'bad',
      groupEnabled: { groupA: false, groupB: 'bad' } as any,
      groupBlacklist: ['g1', 'g1', ''] as any,
      dailyLimit: -1,
      groupDailyLimit: '5' as any
    })
    expect(config.quality).toBe('auto')
    expect(config.format).toBe('png')
    expect(config.size).toBe('auto')
    expect(config.n).toBe(4)
    expect(config.enabled).toBe(true)
    expect(config.groupEnabled).toEqual({ groupA: false })
    expect(config.groupBlacklist).toEqual(['g1'])
    expect(config.dailyLimit).toBe(0)
    expect(config.groupDailyLimit).toBe(5)
  })

  it('saves, loads, and redacts api key', async () => {
    const dir = await mkdtemp(join(tmpdir(), 'image-plugin-'))
    const path = join(dir, 'config.json')
    try {
      await saveConfig(normalizeConfig({ baseURL: ' https://api.example.com ', modelId: 'gpt-image-2', apiKey: 'sk-1234567890' }), path)
      const saved = JSON.parse(await readFile(path, 'utf8'))
      expect(saved.baseURL).toBe('https://api.example.com')
      const loaded = await loadConfig(path)
      expect(missingConfig(loaded)).toEqual([])
      expect(redactConfig(loaded).apiKey).toContain('sk-1')
      expect(redactConfig(loaded).apiKey).not.toContain('567890')
    } finally {
      await rm(dir, { recursive: true, force: true })
    }
  })
})
