import { mkdtemp, rm, writeFile } from 'node:fs/promises'
import { join } from 'node:path'
import { tmpdir } from 'node:os'
import { describe, expect, it } from 'vitest'
import {
  addCustomPreset,
  findPreset,
  formatPresetList,
  loadAllPresets,
  loadCustomPresets,
  parseSystemPresets,
  saveCustomPreset
} from '../src/presets'

describe('presets', () => {
  it('parses system prompt.md entries', () => {
    const presets = parseSystemPresets('"手办化:make a figurine", "自定义|简介文本:prompt text"')
    expect(presets.map(preset => preset.name)).toEqual(['手办化', '自定义'])
    expect(presets[0].summary).toContain('手办')
    expect(presets[1].summary).toBe('简介文本')
  })

  it('saves, updates, and loads custom presets', async () => {
    const dir = await mkdtemp(join(tmpdir(), 'image-presets-'))
    const path = join(dir, 'presets.json')
    try {
      await saveCustomPreset('头像', 'prompt one', path)
      await saveCustomPreset('头像', 'prompt two', path)
      const presets = await loadCustomPresets(path)
      expect(presets).toHaveLength(1)
      expect(presets[0]).toMatchObject({ name: '头像', prompt: 'prompt two', source: 'custom' })
    } finally {
      await rm(dir, { recursive: true, force: true })
    }
  })

  it('rejects custom preset names that conflict with system presets', async () => {
    const dir = await mkdtemp(join(tmpdir(), 'image-presets-'))
    const systemPath = join(dir, 'prompt.md')
    const customPath = join(dir, 'presets.json')
    try {
      await writeFile(systemPath, '"手办化:system prompt"', 'utf8')
      expect(await addCustomPreset('手办化', 'custom prompt', systemPath, customPath)).toBe('system-conflict')
      expect(await addCustomPreset('头像', 'custom prompt', systemPath, customPath)).toBe('created')
      expect(await addCustomPreset('头像', 'new prompt', systemPath, customPath)).toBe('updated')
      expect((await findPreset('头像', systemPath, customPath))?.prompt).toBe('new prompt')
    } finally {
      await rm(dir, { recursive: true, force: true })
    }
  })

  it('formats system presets with summaries and custom presets with names only', async () => {
    const dir = await mkdtemp(join(tmpdir(), 'image-presets-'))
    const systemPath = join(dir, 'prompt.md')
    const customPath = join(dir, 'presets.json')
    try {
      await writeFile(systemPath, '"手办化:system prompt"', 'utf8')
      await saveCustomPreset('头像', 'custom prompt', customPath)
      const list = formatPresetList(await loadAllPresets(systemPath, customPath))
      expect(list).toContain('手办化 - ')
      expect(list).toContain('头像')
      expect(list).not.toContain('custom prompt')
    } finally {
      await rm(dir, { recursive: true, force: true })
    }
  })
})
