export type YumepicIntent =
  | { type: 'help' }
  | { type: 'text'; prompt: string }
  | { type: 'image'; prompt: string }
  | { type: 'add-preset'; name: string; prompt: string }
  | { type: 'preset-list' }
  | { type: 'config'; input: string }
  | { type: 'preset'; name: string }
  | { type: 'unknown' }

export const CONFIG_ACTIONS = new Set([
  '地址',
  '接口',
  'baseURL',
  '模型',
  '模型ID',
  '密钥',
  'key',
  'apikey',
  'apiKey',
  '查看',
  '清除密钥',
  '清空密钥',
  '总开关',
  '群开关',
  '拉黑群',
  '取消拉黑群',
  '群黑名单',
  '每日上限',
  '群每日上限'
])

export function parseYumepicIntent(input: string, presetNames: Iterable<string> = []): YumepicIntent {
  const trimmed = input.trim()
  if (!trimmed) return { type: 'help' }

  const [action = '', ...rest] = trimmed.split(/\s+/)
  const prompt = rest.join(' ').trim()

  if (action === '帮助' || action.toLowerCase() === 'help') return { type: 'help' }
  if (action === '文生图') return { type: 'text', prompt }
  if (action === '图生图') return { type: 'image', prompt }
  if (action === '预设列表') return { type: 'preset-list' }

  if (action === '增加预设') {
    const [name = '', ...promptParts] = rest
    return {
      type: 'add-preset',
      name,
      prompt: promptParts.join(' ').trim()
    }
  }

  if (CONFIG_ACTIONS.has(action)) return { type: 'config', input: trimmed }

  const names = new Set(presetNames)
  if (names.has(action) && rest.length === 0) return { type: 'preset', name: action }

  return { type: 'unknown' }
}
