import { mkdtemp, rm } from 'node:fs/promises'
import { join } from 'node:path'
import { tmpdir } from 'node:os'
import { describe, expect, it } from 'vitest'
import { loadConfig } from '../src/config'
import { handleChineseConfigCommand, handleConfigCommand } from '../src/config-command'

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

  it('supports Chinese config commands', async () => {
    const dir = await mkdtemp(join(tmpdir(), 'image-config-command-'))
    const path = join(dir, 'config.json')
    try {
      expect(await handleChineseConfigCommand('地址 https://api.example.com', { configPath: path })).toContain('baseURL')
      expect(await handleChineseConfigCommand('模型 image-model', { configPath: path })).toContain('modelId')
      expect(await handleChineseConfigCommand('密钥 sk-test', { configPath: path })).toContain('apiKey')
      expect(await handleChineseConfigCommand('总开关 关', { configPath: path })).toContain('disabled')
      expect(await handleChineseConfigCommand('群开关 关', { configPath: path, groupId: 'groupA' })).toContain('groupA')
      expect(await handleChineseConfigCommand('拉黑群 groupB', { configPath: path })).toContain('added')
      expect(await handleChineseConfigCommand('每日上限 7', { configPath: path })).toContain('7')
      expect(await handleChineseConfigCommand('群每日上限 2', { configPath: path })).toContain('2')

      const config = await loadConfig(path)
      expect(config.baseURL).toBe('https://api.example.com')
      expect(config.modelId).toBe('image-model')
      expect(config.apiKey).toBe('sk-test')
      expect(config.enabled).toBe(false)
      expect(config.groupEnabled.groupA).toBe(false)
      expect(config.groupBlacklist).toEqual(['groupB'])
      expect(config.dailyLimit).toBe(7)
      expect(config.groupDailyLimit).toBe(2)
    } finally {
      await rm(dir, { recursive: true, force: true })
    }
  })
})
