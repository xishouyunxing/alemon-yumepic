import { useEvent, useHistory, useMessage } from 'alemonjs'
import { buildProviderRequest, parseCommand } from '../commands'
import { handleChineseConfigCommand } from '../config-command'
import { loadConfig, missingConfig } from '../config'
import { extractInputImages } from '../images'
import { checkGenerationPolicy } from '../policy'
import { generateEdit, generateText } from '../provider'
import { sendImages, sendText } from '../reply'
import { recordUsage } from '../usage'
import { HELP_TEXT } from './help'

const CONFIG_ACTIONS = new Set([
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

export default async () => {
  const [event, next] = useEvent({
    selects: ['message.create', 'private.message.create']
  })
  const command = parseCommand(event.current?.MessageText, '萌绘生图')
  if (!event.match.selects || !command.matched) {
    next()
    return
  }

  const [message] = useMessage()
  const [action = '', ...rest] = command.prompt.trim().split(/\s+/)
  const prompt = rest.join(' ').trim()

  if (!action || action === '帮助' || action.toLowerCase() === 'help') {
    await sendText(message, HELP_TEXT)
    return
  }

  if (action === '文生图') {
    await handleTextGeneration(message, event.current, prompt)
    return
  }

  if (action === '图生图') {
    const [history] = useHistory()
    await handleImageGeneration(message, event.current, history, prompt)
    return
  }

  if (CONFIG_ACTIONS.has(action)) {
    if (!event.current?.IsMaster) {
      await sendText(message, '无权限：只有机器人主人可以修改萌绘生图配置。')
      return
    }
    const output = await handleChineseConfigCommand(command.prompt, {
      groupId: typeof event.current?.GuildId === 'string' ? event.current.GuildId : ''
    })
    await sendText(message, output)
    return
  }

  await sendText(message, HELP_TEXT)
}

async function handleTextGeneration(message: MessageSender, current: unknown, prompt: string) {
  if (!prompt) {
    await sendText(message, '用法：/萌绘生图 文生图 <提示词>')
    return
  }

  const config = await loadConfig()
  const missing = missingConfig(config)
  if (missing.length > 0) {
    await sendText(message, `缺少配置：${missing.join(', ')}。请使用 /萌绘生图 地址、模型、密钥 配置。`)
    return
  }

  const denial = await checkGenerationPolicy(config, current)
  if (denial) {
    await sendText(message, denial)
    return
  }

  await sendText(message, '正在生成图片...')
  try {
    const response = await generateText(config, buildProviderRequest(prompt, config))
    await sendImages(message, response)
    if (response.images.length > 0) {
      await recordUsage(current, response.images.length)
    }
  } catch (error) {
    await sendText(message, `生成失败：${(error as Error).message}`)
  }
}

async function handleImageGeneration(message: MessageSender, current: unknown, history: HistoryReader, prompt: string) {
  if (!prompt) {
    await sendText(message, '用法：/萌绘生图 图生图 <提示词>，并在当前消息带图或回复图片消息。')
    return
  }

  const config = await loadConfig()
  const missing = missingConfig(config)
  if (missing.length > 0) {
    await sendText(message, `缺少配置：${missing.join(', ')}。请使用 /萌绘生图 地址、模型、密钥 配置。`)
    return
  }

  const denial = await checkGenerationPolicy(config, current)
  if (denial) {
    await sendText(message, denial)
    return
  }

  let images
  try {
    images = await extractInputImages(current as any, history)
  } catch (error) {
    await sendText(message, `读取参考图失败：${(error as Error).message}`)
    return
  }

  if (images.length === 0) {
    await sendText(message, '没有找到参考图。请在当前消息带图，或回复一条图片消息后使用图生图。')
    return
  }

  await sendText(message, '正在生成改图...')
  try {
    const response = await generateEdit(config, buildProviderRequest(prompt, config), images)
    await sendImages(message, response)
    if (response.images.length > 0) {
      await recordUsage(current, response.images.length)
    }
  } catch (error) {
    await sendText(message, `生成失败：${(error as Error).message}`)
  }
}

type MessageSender = Parameters<typeof sendText>[0]
type HistoryReader = Parameters<typeof extractInputImages>[1]
