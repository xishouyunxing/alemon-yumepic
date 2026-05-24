import { mkdir, readFile, rename, writeFile } from 'node:fs/promises'
import { dirname, resolve } from 'node:path'

export type UsageEventLike = unknown

export type DailyUsage = {
  date: string
  total: number
  groups: Record<string, number>
}

export const USAGE_PATH = resolve(process.cwd(), 'data', 'usage.json')

export async function loadUsage(path = USAGE_PATH, now = new Date()): Promise<DailyUsage> {
  try {
    const data = await readFile(path, 'utf8')
    return normalizeUsage(JSON.parse(data), now)
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code === 'ENOENT') {
      return emptyUsage(now)
    }
    throw error
  }
}

export async function saveUsage(usage: DailyUsage, path = USAGE_PATH): Promise<void> {
  await mkdir(dirname(path), { recursive: true })
  const tempPath = `${path}.tmp`
  await writeFile(tempPath, `${JSON.stringify(usage, null, 2)}\n`, 'utf8')
  await rename(tempPath, path)
}

export async function recordUsage(event: UsageEventLike, count: number, path = USAGE_PATH, now = new Date()): Promise<DailyUsage> {
  const usage = await loadUsage(path, now)
  const amount = Math.max(0, Math.floor(count))
  if (amount === 0) return usage

  usage.total += amount
  const groupId = groupKey(event)
  if (groupId) {
    usage.groups[groupId] = (usage.groups[groupId] || 0) + amount
  }
  await saveUsage(usage, path)
  return usage
}

export function groupUsage(usage: DailyUsage, event: UsageEventLike): number {
  const groupId = groupKey(event)
  return groupId ? usage.groups[groupId] || 0 : 0
}

export function groupKey(event: UsageEventLike): string {
  const guildId = (event as { GuildId?: unknown } | undefined)?.GuildId
  return typeof guildId === 'string' ? guildId.trim() : ''
}

export function usageDate(now = new Date()): string {
  const year = now.getFullYear()
  const month = String(now.getMonth() + 1).padStart(2, '0')
  const day = String(now.getDate()).padStart(2, '0')
  return `${year}-${month}-${day}`
}

function normalizeUsage(value: unknown, now: Date): DailyUsage {
  const today = usageDate(now)
  if (!value || typeof value !== 'object' || (value as DailyUsage).date !== today) {
    return emptyUsage(now)
  }
  const total = Number((value as DailyUsage).total)
  const groupsValue = (value as DailyUsage).groups
  const groups = groupsValue && typeof groupsValue === 'object' && !Array.isArray(groupsValue)
    ? Object.fromEntries(
      Object.entries(groupsValue)
        .map(([key, count]) => [key, Math.max(0, Math.floor(Number(count)))])
        .filter(([key, count]) => key && Number.isFinite(count))
    )
    : {}
  return {
    date: today,
    total: Number.isFinite(total) ? Math.max(0, Math.floor(total)) : 0,
    groups
  }
}

function emptyUsage(now: Date): DailyUsage {
  return {
    date: usageDate(now),
    total: 0,
    groups: {}
  }
}
