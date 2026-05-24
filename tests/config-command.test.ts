import { mkdtemp, rm } from 'node:fs/promises'
import { join } from 'node:path'
import { tmpdir } from 'node:os'
import { describe, expect, it } from 'vitest'
import { loadConfig } from '../src/config'
import { handleConfigCommand } from '../src/config-command'

describe('handleConfigCommand', () => {
  it('sets switches, blacklist, and limits', async () => {
    const dir = await mkdtemp(join(tmpdir(), 'image-config-command-'))
    const path = join(dir, 'config.json')
    try {
      expect(await handleConfigCommand('enable off', { configPath: path })).toContain('disabled')
      expect(await handleConfigCommand('group off', { configPath: path, groupId: 'groupA' })).toContain('groupA')
      expect(await handleConfigCommand('blacklist add groupB', { configPath: path })).toContain('added')
      expect(await handleConfigCommand('limit daily 10', { configPath: path })).toContain('10')
      expect(await handleConfigCommand('limit group 3', { configPath: path })).toContain('3')

      const config = await loadConfig(path)
      expect(config.enabled).toBe(false)
      expect(config.groupEnabled.groupA).toBe(false)
      expect(config.groupBlacklist).toEqual(['groupB'])
      expect(config.dailyLimit).toBe(10)
      expect(config.groupDailyLimit).toBe(3)
    } finally {
      await rm(dir, { recursive: true, force: true })
    }
  })
})
