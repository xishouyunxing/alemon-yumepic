import { useEvent, useMessage } from 'alemonjs'
import { parseCommand } from '../commands'
import { handleConfigCommand } from '../config-command'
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

  const output = await handleConfigCommand(command.prompt, {
    groupId: typeof event.current?.GuildId === 'string' ? event.current.GuildId : ''
  })
  await sendText(message, output)
}
