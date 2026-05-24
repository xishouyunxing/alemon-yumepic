import { useEvent, useHistory, useMessage } from 'alemonjs'
import { buildProviderRequest, parseCommand } from '../commands'
import { handleChineseConfigCommand } from '../config-command'
import { loadConfig, missingConfig } from '../config'
import { buildHelpText } from '../help-text'
import { extractInputImages } from '../images'
import { checkGenerationPolicy } from '../policy'
import { addCustomPreset, findPreset, formatPresetList, loadAllPresets } from '../presets'
import { generateEdit, generateText } from '../provider'
import { sendImages, sendText } from '../reply'
import { recordUsage } from '../usage'
import { parseYumepicIntent } from '../yumepic-command'

export default async () => {
  const [event, next] = useEvent({
    selects: ['message.create', 'private.message.create']
  })
  const command = parseCommand(event.current?.MessageText, '萌绘')
  if (!event.match.selects || !command.matched) {
    next()
    return
  }

  const [message] = useMessage()
  const presets = await loadAllPresets()
  const intent = parseYumepicIntent(command.prompt, presets.map(preset => preset.name))

  if (intent.type === 'help') {
    await sendText(message, await buildHelpText())
    return
  }

  if (intent.type === 'text') {
    await handleTextGeneration(message, event.current, intent.prompt)
    return
  }

  if (intent.type === 'image') {
    const [history] = useHistory()
    await handleImageGeneration(message, event.current, history, intent.prompt)
    return
  }

  if (intent.type === 'preset-list') {
    await sendText(message, formatPresetList(presets))
    return
  }

  if (intent.type === 'add-preset') {
    if (!event.current?.IsMaster) {
      await sendText(message, '无权限：只有机器人主人可以增加预设。')
      return
    }
    await handleAddPreset(message, intent.name, intent.prompt)
    return
  }

  if (intent.type === 'config') {
    if (!event.current?.IsMaster) {
      await sendText(message, '无权限：只有机器人主人可以修改萌绘配置。')
      return
    }
    const output = await handleChineseConfigCommand(intent.input, {
      groupId: typeof event.current?.GuildId === 'string' ? event.current.GuildId : ''
    })
    await sendText(message, output)
    return
  }

  if (intent.type === 'preset') {
    const preset = await findPreset(intent.name)
    if (!preset) {
      await sendText(message, '未找到该预设。发送 /萌绘help 查看可用预设。')
      return
    }
    const [history] = useHistory()
    await handleAutoPresetGeneration(message, event.current, history, preset.prompt)
    return
  }

  await sendText(message, '未识别的萌绘命令。发送 /萌绘help 查看帮助。')
}

async function handleAddPreset(message: MessageSender, name: string, prompt: string) {
  const result = await addCustomPreset(name, prompt)
  if (result === 'invalid') {
    await sendText(message, '用法：/萌绘 增加预设 <名字> <提示词>')
    return
  }
  if (result === 'system-conflict') {
    await sendText(message, '系统预设不可覆盖，请换一个预设名字。')
    return
  }
  await sendText(message, result === 'created' ? `已增加预设：${name}` : `已更新预设：${name}`)
}

async function handleAutoPresetGeneration(message: MessageSender, current: unknown, history: HistoryReader, prompt: string) {
  let images: InputImages = []
  try {
    images = await extractInputImages(current as any, history)
  } catch {
    images = []
  }

  if (images.length > 0) {
    await handleImageGeneration(message, current, history, prompt, images)
    return
  }

  await handleTextGeneration(message, current, prompt)
}

async function handleTextGeneration(message: MessageSender, current: unknown, prompt: string) {
  if (!prompt) {
    await sendText(message, '用法：/萌绘 文生图 <提示词>')
    return
  }

  const config = await loadConfig()
  const missing = missingConfig(config)
  if (missing.length > 0) {
    await sendText(message, `缺少配置：${missing.join(', ')}。请使用 /萌绘 地址、模型、密钥 配置。`)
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

async function handleImageGeneration(message: MessageSender, current: unknown, history: HistoryReader, prompt: string, inputImages?: InputImages) {
  if (!prompt) {
    await sendText(message, '用法：/萌绘 图生图 <提示词>，并在当前消息带图或回复图片消息。')
    return
  }

  const config = await loadConfig()
  const missing = missingConfig(config)
  if (missing.length > 0) {
    await sendText(message, `缺少配置：${missing.join(', ')}。请使用 /萌绘 地址、模型、密钥 配置。`)
    return
  }

  const denial = await checkGenerationPolicy(config, current)
  if (denial) {
    await sendText(message, denial)
    return
  }

  let images = inputImages
  if (!images) {
    try {
      images = await extractInputImages(current as any, history)
    } catch (error) {
      await sendText(message, `读取参考图失败：${(error as Error).message}`)
      return
    }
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
type InputImages = Awaited<ReturnType<typeof extractInputImages>>
