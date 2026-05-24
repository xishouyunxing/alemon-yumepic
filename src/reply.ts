import { Format } from 'alemonjs'
import type { NormalizedProviderResponse } from './provider'

export async function sendText(message: { send(params: { format: Format }): Promise<unknown> | unknown }, text: string) {
  await message.send({
    format: Format.create().addText(text)
  })
}

export async function sendImages(message: { send(params: { format: Format }): Promise<unknown> | unknown }, response: NormalizedProviderResponse) {
  if (response.images.length === 0) {
    await sendText(message, 'No images returned by provider.')
    return
  }

  for (const image of response.images) {
    await message.send({
      format: Format.create().addImage(image.buffer)
    })
  }

  if (response.warnings.length > 0) {
    await sendText(message, `Warnings: ${response.warnings.join('; ')}`)
  }
}
