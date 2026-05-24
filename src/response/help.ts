import { useEvent, useMessage } from 'alemonjs'
import { parseCommand } from '../commands'
import { buildHelpText } from '../help-text'
import { sendText } from '../reply'

export default async () => {
  const [event, next] = useEvent({
    selects: ['message.create', 'private.message.create']
  })
  const command = parseCommand(event.current?.MessageText, '萌绘help')
  if (!event.match.selects || !command.matched) {
    next()
    return
  }

  const [message] = useMessage()
  await sendText(message, await buildHelpText())
}
