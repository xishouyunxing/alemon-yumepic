import { mkdir, readFile, rename, writeFile } from 'node:fs/promises'
import { dirname, resolve } from 'node:path'

export type ImagePluginConfig = {
  baseURL: string
  modelId: string
  apiKey: string
  quality: 'auto' | 'low' | 'medium' | 'high'
  size: string
  n: number
  format: 'png' | 'jpeg' | 'webp'
  enabled: boolean
  groupEnabled: Record<string, boolean>
  groupBlacklist: string[]
  dailyLimit: number
  groupDailyLimit: number
}

export const DEFAULT_CONFIG: ImagePluginConfig = {
  baseURL: '',
  modelId: '',
  apiKey: '',
  quality: 'auto',
  size: 'auto',
  n: 1,
  format: 'png',
  enabled: true,
  groupEnabled: {},
  groupBlacklist: [],
  dailyLimit: 0,
  groupDailyLimit: 0
}

export const CONFIG_PATH = resolve(process.cwd(), 'data', 'config.json')

export function normalizeConfig(value: Partial<ImagePluginConfig> = {}): ImagePluginConfig {
  return {
    ...DEFAULT_CONFIG,
    ...value,
    baseURL: typeof value.baseURL === 'string' ? value.baseURL.trim() : DEFAULT_CONFIG.baseURL,
    modelId: typeof value.modelId === 'string' ? value.modelId.trim() : DEFAULT_CONFIG.modelId,
    apiKey: typeof value.apiKey === 'string' ? value.apiKey.trim() : DEFAULT_CONFIG.apiKey,
    quality: normalizeQuality(value.quality),
    size: normalizeSize(value.size),
    n: normalizeCount(value.n),
    format: normalizeFormat(value.format),
    enabled: typeof value.enabled === 'boolean' ? value.enabled : DEFAULT_CONFIG.enabled,
    groupEnabled: normalizeGroupEnabled(value.groupEnabled),
    groupBlacklist: normalizeStringList(value.groupBlacklist),
    dailyLimit: normalizeLimit(value.dailyLimit),
    groupDailyLimit: normalizeLimit(value.groupDailyLimit)
  }
}

export async function loadConfig(path = CONFIG_PATH): Promise<ImagePluginConfig> {
  try {
    const data = await readFile(path, 'utf8')
    return normalizeConfig(JSON.parse(data) as Partial<ImagePluginConfig>)
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code === 'ENOENT') {
      return { ...DEFAULT_CONFIG }
    }
    throw error
  }
}

export async function saveConfig(config: ImagePluginConfig, path = CONFIG_PATH): Promise<void> {
  const normalized = normalizeConfig(config)
  await mkdir(dirname(path), { recursive: true })
  const tempPath = `${path}.tmp`
  await writeFile(tempPath, `${JSON.stringify(normalized, null, 2)}\n`, 'utf8')
  await rename(tempPath, path)
}

export function redactConfig(config: ImagePluginConfig) {
  return {
    baseURL: config.baseURL || '(not set)',
    modelId: config.modelId || '(not set)',
    apiKey: config.apiKey ? `set (${maskSecret(config.apiKey)})` : '(not set)',
    quality: config.quality,
    size: config.size,
    n: config.n,
    format: config.format,
    enabled: config.enabled,
    disabledGroups: Object.entries(config.groupEnabled)
      .filter(([, enabled]) => enabled === false)
      .map(([groupId]) => groupId),
    groupBlacklist: config.groupBlacklist,
    dailyLimit: formatLimit(config.dailyLimit),
    groupDailyLimit: formatLimit(config.groupDailyLimit)
  }
}

export function missingConfig(config: ImagePluginConfig): string[] {
  const missing: string[] = []
  if (!config.baseURL) missing.push('baseURL')
  if (!config.modelId) missing.push('modelId')
  if (!config.apiKey) missing.push('apiKey')
  return missing
}

function normalizeQuality(value: unknown): ImagePluginConfig['quality'] {
  return value === 'low' || value === 'medium' || value === 'high' || value === 'auto' ? value : DEFAULT_CONFIG.quality
}

function normalizeFormat(value: unknown): ImagePluginConfig['format'] {
  return value === 'png' || value === 'jpeg' || value === 'webp' ? value : DEFAULT_CONFIG.format
}

function normalizeSize(value: unknown): string {
  if (typeof value !== 'string') return DEFAULT_CONFIG.size
  const trimmed = value.trim()
  return /^\d{2,4}x\d{2,4}$/.test(trimmed) || trimmed === 'auto' ? trimmed : DEFAULT_CONFIG.size
}

function normalizeCount(value: unknown): number {
  const numberValue = typeof value === 'number' ? value : Number(value)
  if (!Number.isInteger(numberValue)) return DEFAULT_CONFIG.n
  return Math.min(4, Math.max(1, numberValue))
}

function normalizeLimit(value: unknown): number {
  const numberValue = typeof value === 'number' ? value : Number(value)
  if (!Number.isInteger(numberValue) || numberValue < 0) return 0
  return numberValue
}

function normalizeGroupEnabled(value: unknown): Record<string, boolean> {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return {}
  return Object.entries(value as Record<string, unknown>).reduce<Record<string, boolean>>((groups, [key, enabled]) => {
    const groupId = key.trim()
    if (groupId && typeof enabled === 'boolean') {
      groups[groupId] = enabled
    }
    return groups
  }, {})
}

function normalizeStringList(value: unknown): string[] {
  if (!Array.isArray(value)) return []
  return Array.from(new Set(
    value
      .filter((item): item is string => typeof item === 'string')
      .map(item => item.trim())
      .filter(Boolean)
  ))
}

function formatLimit(value: number): string {
  return value > 0 ? String(value) : 'unlimited'
}

function maskSecret(value: string): string {
  if (value.length <= 8) return '***'
  return `${value.slice(0, 4)}...${value.slice(-4)}`
}
