import { useEvent, useMessage } from 'alemonjs'
import { loadConfig, redactConfig, saveConfig } from '../config'
import { parseCommand } from '../commands'
import { sendText } from '../reply'

export default async () => {
  const [event, next] = useEvent({
    selects: ['message.create', 'private.message.create']
  })
  const command = parseCommand(event.current?.MessageText, 'stcfg')
  if (!event.match.selects || !command.matched) {
    next()
    return
  }

  const [message] = useMessage()
  if (!event.current?.IsMaster) {
    await sendText(message, 'Permission denied. Only bot master can change image config.')
    return
  }

  const output = await handleConfigCommand(command.prompt)
  await sendText(message, output)
}

export async function handleConfigCommand(input: string): Promise<string> {
  const [action = '', ...rest] = input.trim().split(/\s+/)
  const config = await loadConfig()

  switch (action.toLowerCase()) {
    case 'baseurl':
      return saveValue('baseURL', rest.join(' '))
    case 'model':
      return saveValue('modelId', rest.join(' '))
    case 'key':
      return saveValue('apiKey', rest.join(' '))
    case 'show':
      return formatConfigShow(redactConfig(config))
    case 'clear':
      if (rest[0]?.toLowerCase() !== 'key') return 'Usage: /stcfg clear key'
      config.apiKey = ''
      await saveConfig(config)
      return 'API key cleared.'
    default:
      return [
        'Usage:',
        '/stcfg baseURL <url>',
        '/stcfg model <modelId>',
        '/stcfg key <apiKey>',
        '/stcfg show',
        '/stcfg clear key'
      ].join('\n')
  }

  async function saveValue(key: 'baseURL' | 'modelId' | 'apiKey', value: string) {
    const trimmed = value.trim()
    if (!trimmed) return `Missing value for ${key}.`
    config[key] = trimmed
    await saveConfig(config)
    return `${key} saved.`
  }
}

function formatConfigShow(config: ReturnType<typeof redactConfig>): string {
  return [
    `baseURL: ${config.baseURL}`,
    `modelId: ${config.modelId}`,
    `apiKey: ${config.apiKey}`,
    `quality: ${config.quality}`,
    `size: ${config.size}`,
    `n: ${config.n}`,
    `format: ${config.format}`
  ].join('\n')
}
