import type { ImagePluginConfig } from './config'
import { groupKey, groupUsage, loadUsage, type DailyUsage, type UsageEventLike } from './usage'

export type PolicyEventLike = UsageEventLike

export async function checkGenerationPolicy(config: ImagePluginConfig, event: PolicyEventLike, path?: string): Promise<string | null> {
  const staticDenial = checkStaticPolicy(config, event)
  if (staticDenial) return staticDenial

  const usage = await loadUsage(path)
  return checkUsagePolicy(config, event, usage, config.n)
}

export function checkStaticPolicy(config: ImagePluginConfig, event: PolicyEventLike): string | null {
  if (!config.enabled) return 'Image generation is disabled.'

  const guildId = groupKey(event)
  if (!guildId) return null

  if (config.groupBlacklist.includes(guildId)) {
    return `Image generation is disabled for this group (${guildId}).`
  }

  if (config.groupEnabled[guildId] === false) {
    return `Image generation is turned off for this group (${guildId}).`
  }

  return null
}

export function checkUsagePolicy(config: ImagePluginConfig, event: PolicyEventLike, usage: DailyUsage, requestCount = 1): string | null {
  const requested = Math.max(1, Math.floor(requestCount))
  if (config.dailyLimit > 0 && usage.total + requested > config.dailyLimit) {
    return `Daily image generation limit reached (${usage.total}/${config.dailyLimit}).`
  }

  const guildId = groupKey(event)
  if (guildId && config.groupDailyLimit > 0) {
    const used = groupUsage(usage, event)
    if (used + requested > config.groupDailyLimit) {
      return `Group daily image generation limit reached (${used}/${config.groupDailyLimit}).`
    }
  }

  return null
}
