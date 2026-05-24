import { describe, expect, it } from 'vitest'
import { parseYumepicIntent } from '../src/yumepic-command'

describe('parseYumepicIntent', () => {
  it('parses generation commands', () => {
    expect(parseYumepicIntent('文生图 a cat')).toEqual({ type: 'text', prompt: 'a cat' })
    expect(parseYumepicIntent('图生图 cyber style')).toEqual({ type: 'image', prompt: 'cyber style' })
  })

  it('parses preset commands', () => {
    expect(parseYumepicIntent('增加预设 头像 nice portrait')).toEqual({
      type: 'add-preset',
      name: '头像',
      prompt: 'nice portrait'
    })
    expect(parseYumepicIntent('预设列表')).toEqual({ type: 'preset-list' })
    expect(parseYumepicIntent('手办化', ['手办化'])).toEqual({ type: 'preset', name: '手办化' })
  })

  it('parses config, help, and unknown commands', () => {
    expect(parseYumepicIntent('地址 https://api.example.com')).toEqual({
      type: 'config',
      input: '地址 https://api.example.com'
    })
    expect(parseYumepicIntent('帮助')).toEqual({ type: 'help' })
    expect(parseYumepicIntent('不存在')).toEqual({ type: 'unknown' })
  })
})
