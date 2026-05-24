import { useEvent, useMessage } from 'alemonjs'
import { buildProviderRequest, parseCommand } from '../commands'
import { loadConfig, missingConfig } from '../config'
import { generateText } from '../provider'
import { sendImages, sendText } from '../reply'

export default async () => {
  const [event, next] = useEvent({
    selects: ['message.create', 'private.message.create']
  })
  const command = parseCommand(event.current?.MessageText, 'st')
  if (!event.match.selects || !command.matched) {
    next()
    return
  }

  const [message] = useMessage()
  if (!command.prompt) {
    await sendText(message, 'Usage: /st <prompt>')
    return
  }

  const config = await loadConfig()
  const missing = missingConfig(config)
  if (missing.length > 0) {
    await sendText(message, `Missing config: ${missing.join(', ')}. Use /stcfg to set it.`)
    return
  }

  await sendText(message, 'Generating image...')
  try {
    const response = await generateText(config, buildProviderRequest(command.prompt, config))
    await sendImages(message, response)
  } catch (error) {
    await sendText(message, `Generation failed: ${(error as Error).message}`)
  }
}
