import { useEvent, useHistory, useMessage } from 'alemonjs'
import { buildProviderRequest, parseCommand } from '../commands'
import { loadConfig, missingConfig } from '../config'
import { extractInputImages } from '../images'
import { checkGenerationPolicy } from '../policy'
import { generateEdit } from '../provider'
import { sendImages, sendText } from '../reply'
import { recordUsage } from '../usage'

export default async () => {
  const [event, next] = useEvent({
    selects: ['message.create', 'private.message.create']
  })
  const command = parseCommand(event.current?.MessageText, 'tst')
  if (!event.match.selects || !command.matched) {
    next()
    return
  }

  const [message] = useMessage()
  if (!command.prompt) {
    await sendText(message, 'Usage: /tst <prompt>, with image in this message or replied message.')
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

  let images
  try {
    const [history] = useHistory()
    images = await extractInputImages(event.current, history)
  } catch (error) {
    await sendText(message, `Failed to read input image: ${(error as Error).message}`)
    return
  }

  if (images.length === 0) {
    await sendText(message, 'No input image found. Send /tst with an image, or reply to an image message. Reply image lookup depends on platform history support.')
    return
  }

  await sendText(message, 'Generating edited image...')
  try {
    const response = await generateEdit(config, buildProviderRequest(command.prompt, config), images)
    await sendImages(message, response)
    if (response.images.length > 0) {
      await recordUsage(event.current, response.images.length)
    }
  } catch (error) {
    await sendText(message, `Generation failed: ${(error as Error).message}`)
  }
}
