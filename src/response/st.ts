import { useEvent, useMessage } from 'alemonjs'
import { buildProviderRequest, parseCommand } from '../commands'
import { loadConfig, missingConfig } from '../config'
import { checkGenerationPolicy } from '../policy'
import { generateText } from '../provider'
import { sendImages, sendText } from '../reply'
import { recordUsage } from '../usage'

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

  const denial = await checkGenerationPolicy(config, event.current)
  if (denial) {
    await sendText(message, denial)
    return
  }

  await sendText(message, 'Generating image...')
  try {
    const response = await generateText(config, buildProviderRequest(command.prompt, config))
    await sendImages(message, response)
    if (response.images.length > 0) {
      await recordUsage(event.current, response.images.length)
    }
  } catch (error) {
    await sendText(message, `Generation failed: ${(error as Error).message}`)
  }
}
