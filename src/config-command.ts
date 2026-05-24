import { loadConfig, redactConfig, saveConfig } from './config'

export type ConfigCommandContext = {
  groupId?: string
  configPath?: string
}

export async function handleConfigCommand(input: string, context: ConfigCommandContext = {}): Promise<string> {
  const [action = '', ...rest] = input.trim().split(/\s+/)
  const config = await loadConfig(context.configPath)

  switch (action.toLowerCase()) {
    case 'baseurl':
      return saveValue('baseURL', rest.join(' '))
    case 'model':
      return saveValue('modelId', rest.join(' '))
    case 'key':
      return saveValue('apiKey', rest.join(' '))
    case 'show':
      return formatConfigShow(redactConfig(config))
    case 'enable':
      return saveBoolean('enabled', rest[0], 'Global switch')
    case 'group':
      return saveGroupSwitch(rest)
    case 'blacklist':
      return saveBlacklist(rest)
    case 'limit':
      return saveLimit(rest)
    case 'clear':
      if (rest[0]?.toLowerCase() !== 'key') return 'Usage: /stcfg clear key'
      config.apiKey = ''
      await saveConfig(config, context.configPath)
      return 'API key cleared.'
    default:
      return [
        'Usage:',
        '/stcfg baseURL <url>',
        '/stcfg model <modelId>',
        '/stcfg key <apiKey>',
        '/stcfg enable on|off',
        '/stcfg group on|off [groupId]',
        '/stcfg blacklist add|remove <groupId>',
        '/stcfg blacklist list',
        '/stcfg limit daily <number>',
        '/stcfg limit group <number>',
        '/stcfg show',
        '/stcfg clear key'
      ].join('\n')
  }

  async function saveValue(key: 'baseURL' | 'modelId' | 'apiKey', value: string) {
    const trimmed = value.trim()
    if (!trimmed) return `Missing value for ${key}.`
    config[key] = trimmed
    await saveConfig(config, context.configPath)
    return `${key} saved.`
  }

  async function saveBoolean(key: 'enabled', value: string | undefined, label: string) {
    const enabled = parseSwitch(value)
    if (enabled === null) return `Usage: /stcfg ${key === 'enabled' ? 'enable' : key} on|off`
    config[key] = enabled
    await saveConfig(config, context.configPath)
    return `${label} ${enabled ? 'enabled' : 'disabled'}.`
  }

  async function saveGroupSwitch(args: string[]) {
    const enabled = parseSwitch(args[0])
    const groupId = args[1]?.trim() || context.groupId?.trim()
    if (enabled === null || !groupId) return 'Usage: /stcfg group on|off [groupId]'
    config.groupEnabled[groupId] = enabled
    await saveConfig(config, context.configPath)
    return `Group ${groupId} ${enabled ? 'enabled' : 'disabled'}.`
  }

  async function saveBlacklist(args: string[]) {
    const subAction = args[0]?.toLowerCase()
    const groupId = args[1]?.trim()
    if (subAction === 'list') {
      return config.groupBlacklist.length > 0
        ? `Group blacklist:\n${config.groupBlacklist.join('\n')}`
        : 'Group blacklist is empty.'
    }
    if ((subAction !== 'add' && subAction !== 'remove') || !groupId) {
      return 'Usage: /stcfg blacklist add|remove <groupId>'
    }
    if (subAction === 'add') {
      config.groupBlacklist = Array.from(new Set([...config.groupBlacklist, groupId]))
      await saveConfig(config, context.configPath)
      return `Group ${groupId} added to blacklist.`
    }
    config.groupBlacklist = config.groupBlacklist.filter(item => item !== groupId)
    await saveConfig(config, context.configPath)
    return `Group ${groupId} removed from blacklist.`
  }

  async function saveLimit(args: string[]) {
    const scope = args[0]?.toLowerCase()
    const limit = parseLimit(args[1])
    if ((scope !== 'daily' && scope !== 'group') || limit === null) {
      return 'Usage: /stcfg limit daily|group <number>'
    }
    if (scope === 'daily') {
      config.dailyLimit = limit
      await saveConfig(config, context.configPath)
      return `Daily limit set to ${formatLimit(limit)}.`
    }
    config.groupDailyLimit = limit
    await saveConfig(config, context.configPath)
    return `Group daily limit set to ${formatLimit(limit)}.`
  }
}

export async function handleChineseConfigCommand(input: string, context: ConfigCommandContext = {}): Promise<string> {
  const normalized = normalizeChineseConfigInput(input)
  if (!normalized) return chineseConfigUsage()
  const output = await handleConfigCommand(normalized, context)
  return output.startsWith('Usage:') ? chineseConfigUsage() : output
}

function formatConfigShow(config: ReturnType<typeof redactConfig>): string {
  return [
    `baseURL: ${config.baseURL}`,
    `modelId: ${config.modelId}`,
    `apiKey: ${config.apiKey}`,
    `quality: ${config.quality}`,
    `size: ${config.size}`,
    `n: ${config.n}`,
    `format: ${config.format}`,
    `enabled: ${config.enabled}`,
    `disabledGroups: ${config.disabledGroups.length > 0 ? config.disabledGroups.join(', ') : '(none)'}`,
    `groupBlacklist: ${config.groupBlacklist.length > 0 ? config.groupBlacklist.join(', ') : '(none)'}`,
    `dailyLimit: ${config.dailyLimit}`,
    `groupDailyLimit: ${config.groupDailyLimit}`
  ].join('\n')
}

function parseSwitch(value: string | undefined): boolean | null {
  const normalized = value?.toLowerCase()
  if (normalized === 'on' || normalized === 'true' || normalized === '1') return true
  if (normalized === 'off' || normalized === 'false' || normalized === '0') return false
  return null
}

function parseLimit(value: string | undefined): number | null {
  if (!value) return null
  const limit = Number(value)
  if (!Number.isInteger(limit) || limit < 0) return null
  return limit
}

function formatLimit(value: number): string {
  return value > 0 ? String(value) : 'unlimited'
}

function normalizeChineseConfigInput(input: string): string {
  const [action = '', ...rest] = input.trim().split(/\s+/)
  const value = rest.join(' ')

  switch (action) {
    case '地址':
    case '接口':
    case 'baseURL':
      return `baseURL ${value}`.trim()
    case '模型':
    case '模型ID':
      return `model ${value}`.trim()
    case '密钥':
    case 'key':
    case 'apikey':
    case 'apiKey':
      return `key ${value}`.trim()
    case '查看':
      return 'show'
    case '清除密钥':
    case '清空密钥':
      return 'clear key'
    case '总开关':
      return `enable ${normalizeChineseSwitch(rest[0]) || ''}`.trim()
    case '群开关':
      return ['group', normalizeChineseSwitch(rest[0]), ...rest.slice(1)].filter(Boolean).join(' ')
    case '拉黑群':
      return `blacklist add ${value}`.trim()
    case '取消拉黑群':
      return `blacklist remove ${value}`.trim()
    case '群黑名单':
      return 'blacklist list'
    case '每日上限':
      return `limit daily ${value}`.trim()
    case '群每日上限':
      return `limit group ${value}`.trim()
    default:
      return ''
  }
}

function normalizeChineseSwitch(value: string | undefined): string {
  if (value === '开' || value === '开启' || value === '打开' || value === 'on') return 'on'
  if (value === '关' || value === '关闭' || value === 'off') return 'off'
  return ''
}

function chineseConfigUsage(): string {
  return [
    '用法：',
    '/萌绘生图 地址 <baseURL>',
    '/萌绘生图 模型 <模型ID>',
    '/萌绘生图 密钥 <API Key>',
    '/萌绘生图 查看',
    '/萌绘生图 清除密钥',
    '/萌绘生图 总开关 开|关',
    '/萌绘生图 群开关 开|关 [群ID]',
    '/萌绘生图 拉黑群 <群ID>',
    '/萌绘生图 取消拉黑群 <群ID>',
    '/萌绘生图 群黑名单',
    '/萌绘生图 每日上限 <数量>',
    '/萌绘生图 群每日上限 <数量>'
  ].join('\n')
}
