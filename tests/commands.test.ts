import { describe, expect, it } from 'vitest'
import { parseCommand } from '../src/commands'

describe('parseCommand', () => {
  it('parses /st prompt', () => {
    expect(parseCommand('/st a cat', 'st')).toEqual({ matched: true, prompt: 'a cat' })
  })

  it('does not match sibling commands', () => {
    expect(parseCommand('/status a cat', 'st').matched).toBe(false)
    expect(parseCommand('/tst a cat', 'st').matched).toBe(false)
  })

  it('parses empty command prompt', () => {
    expect(parseCommand('/tst', 'tst')).toEqual({ matched: true, prompt: '' })
  })
})
