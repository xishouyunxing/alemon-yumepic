import { describe, expect, it } from 'vitest'
import { buildHelpTextFromPresets } from '../src/help-text'

describe('buildHelpTextFromPresets', () => {
  it('includes categories, main commands, and preset summaries', () => {
    const text = buildHelpTextFromPresets([
      { name: '手办化', prompt: 'system prompt', source: 'system', summary: '系统简介' },
      { name: '头像', prompt: 'custom prompt', source: 'custom' }
    ])

    expect(text).toContain('生图命令')
    expect(text).toContain('/萌绘 文生图 <提示词>')
    expect(text).toContain('/萌绘 增加预设 <名字> <提示词>')
    expect(text).toContain('手办化 - 系统简介')
    expect(text).toContain('头像')
    expect(text).not.toContain('custom prompt')
  })
})
