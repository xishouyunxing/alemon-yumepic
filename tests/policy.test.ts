import { describe, expect, it } from 'vitest'
import { normalizeConfig } from '../src/config'
import { checkStaticPolicy, checkUsagePolicy } from '../src/policy'

describe('policy', () => {
  it('blocks global disabled generation', () => {
    const config = normalizeConfig({ enabled: false })
    expect(checkStaticPolicy(config, {})).toContain('disabled')
  })

  it('blocks blacklisted groups before group switch', () => {
    const config = normalizeConfig({
      groupEnabled: { groupA: true },
      groupBlacklist: ['groupA']
    })
    expect(checkStaticPolicy(config, { GuildId: 'groupA' })).toContain('disabled for this group')
  })

  it('blocks disabled group', () => {
    const config = normalizeConfig({ groupEnabled: { groupA: false } })
    expect(checkStaticPolicy(config, { GuildId: 'groupA' })).toContain('turned off')
    expect(checkStaticPolicy(config, { GuildId: 'groupB' })).toBeNull()
  })

  it('enforces total daily limit', () => {
    const config = normalizeConfig({ dailyLimit: 2 })
    expect(checkUsagePolicy(config, {}, { date: '2026-05-24', total: 2, groups: {} })).toContain('Daily')
    expect(checkUsagePolicy(config, {}, { date: '2026-05-24', total: 1, groups: {} }, 2)).toContain('Daily')
  })

  it('enforces per group daily limit', () => {
    const config = normalizeConfig({ groupDailyLimit: 3 })
    expect(checkUsagePolicy(config, { GuildId: 'groupA' }, {
      date: '2026-05-24',
      total: 8,
      groups: { groupA: 3, groupB: 9 }
    })).toContain('Group daily')
    expect(checkUsagePolicy(config, { GuildId: 'groupA' }, {
      date: '2026-05-24',
      total: 8,
      groups: { groupA: 2 }
    }, 2)).toContain('Group daily')
  })
})
