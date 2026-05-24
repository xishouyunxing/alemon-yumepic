import { mkdtemp, rm } from 'node:fs/promises'
import { join } from 'node:path'
import { tmpdir } from 'node:os'
import { describe, expect, it } from 'vitest'
import { loadUsage, recordUsage } from '../src/usage'

describe('usage', () => {
  it('records total and group usage', async () => {
    const dir = await mkdtemp(join(tmpdir(), 'image-usage-'))
    const path = join(dir, 'usage.json')
    try {
      await recordUsage({ GuildId: 'groupA' }, 2, path, new Date(2026, 4, 24))
      const usage = await loadUsage(path, new Date(2026, 4, 24))
      expect(usage.total).toBe(2)
      expect(usage.groups.groupA).toBe(2)
    } finally {
      await rm(dir, { recursive: true, force: true })
    }
  })

  it('resets when date changes', async () => {
    const dir = await mkdtemp(join(tmpdir(), 'image-usage-'))
    const path = join(dir, 'usage.json')
    try {
      await recordUsage({ GuildId: 'groupA' }, 2, path, new Date(2026, 4, 24))
      const usage = await loadUsage(path, new Date(2026, 4, 25))
      expect(usage.total).toBe(0)
      expect(usage.groups).toEqual({})
    } finally {
      await rm(dir, { recursive: true, force: true })
    }
  })
})
