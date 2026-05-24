# Hooks, events, and message data

## Hook context

Hooks automatically bind to the current response event context. In non-response contexts, pass the event explicitly where the hook supports it.

## `useMessage`

Use for sending, deleting, editing, pinning, unpinning, and fetching message details.

```ts
import { Format, useEvent, useMessage } from 'alemonjs'

export default async () => {
  const [event] = useEvent()
  const [message] = useMessage()

  await message.send({
    format: Format.create().addText('hello world')
  })

  await message.delete({ messageId: event.current.MessageId })
  await message.edit({
    messageId: event.current.MessageId,
    format: Format.create().addText('edited')
  })
  await message.pin({ messageId: event.current.MessageId })
  await message.unpin({ messageId: event.current.MessageId })
  const detail = await message.get({ messageId: event.current.MessageId })
}
```

Methods:

- `send({ format, replyId? })` or `send(DataEnums[])`
- `delete({ messageId? })`
- `edit({ format, messageId? })`
- `pin({ messageId? })`
- `unpin({ messageId? })`
- `get({ messageId? })`

## `useMention`

Use `find` to return all matched mentioned users and `findOne` to return the first. Default behavior excludes bot users.

```ts
import { Format, useMention, useMessage } from 'alemonjs'

export default async () => {
  const [message] = useMessage()
  const [mention] = useMention()
  const user = await mention.findOne()

  if (!user.count || !user.data) {
    await message.send({ format: Format.create().addText('No mentioned user found') })
    return
  }

  await message.send({
    format: Format.create().addText(`hello, ${user.data.UserName || user.data.UserId}!`)
  })
}
```

Mention filters include `UserId`, `UserKey`, `UserName`, `IsMaster`, and `IsBot`.

## `useSubscribe`

Use for follow-up conversations inside an event lifecycle.

```ts
import { Format, useMessage, useSubscribe } from 'alemonjs'

export default () => {
  const [message] = useMessage()
  const [subscribe] = useSubscribe(['message.create', 'private.message.create'])

  message.send({ format: Format.create().addText('Please enter password') })

  const sub = subscribe.mount(
    (event, next) => {
      const [message] = useMessage(event)
      if (event.MessageText === '123456') {
        message.send({ format: Format.create().addText('Password accepted') })
      } else {
        message.send({ format: Format.create().addText('Try again') })
        next()
      }
    },
    ['UserId']
  )
}
```

Subscribe timing:

- `subscribe.create(callback, keys)`: response creation phase.
- `subscribe.mount(callback, keys)`: after middleware, before response.
- `subscribe.unmount(callback, keys)`: after response.
- `subscribe.cancel(sub)`: cancel subscription.

In subscription callbacks, `next()` keeps the subscription; `next(true)` keeps it and passes to the next subscriber; `next(true, true)` keeps it and passes to the next cycle.

## Other hooks

Common management hooks from the docs:

- `useMember`: `info`, `list`, `search`, `kick`, `ban`, `unban`, `mute`, `admin`, `card`, `title`.
- `useChannel`: `info`, `list`, `create`, `update`, `delete`.
- `useGuild`: guild/server operations.
- `useRole`: role operations.
- `useUser`: user info and actions.
- `useReaction`: add/remove reactions.
- `usePermission`: permission checks.
- `useHistory`: history query.
- `useMedia`: media resource operations.
- `useAnnounce`: announcements.
- `useRequest`: request handling.
- `useClient`: client connection operations.
- `useMe`: current bot info.
- `useRoute`: route match context and params.
- `useValue`: raw platform payload.

## Format data

All platforms receive a common message data format and adapt it to native platform messages. Unsupported data degrades to text. If media cannot be merged backward, AlemonJS sends media first and then later content. Markdown and text convert to whichever one the target platform supports.

`message.send` returns `Result[]`, one item per actual platform API call.

Examples:

```ts
import { Format, useEvent, useMessage } from 'alemonjs'

export default () => {
  const [event] = useEvent()
  const [message] = useMessage()

  message.send({
    format: Format.create()
      .addText('hello ')
      .addMention(event.current.UserId)
      .addText(', welcome')
  })

  message.send({
    format: Format.create().addImage('https://example.com/a.png')
  })

  message.send({
    format: Format.create().addButtonGroup(
      Format.createButtonGroup()
        .addRow()
        .addButton('Docs', 'https://alemonjs.com/', { type: 'link' })
        .addRow()
        .addButton('Confirm', '/confirm', { type: 'call' })
    )
  })
}
```

Format builders include text, image, audio, video, attachment, mention, markdown, link, and button groups. Media supports forms such as `Buffer`, `base64://`, `https://`, and `file://` depending on type/platform.

Button groups are treated as rows of up to 5 buttons. Exceeding that may not send or render reliably.

## Event naming and fields

Naming pattern: `{scope?}.{resource}.{action}`.

- Public events have no prefix and occur in groups/channels/servers.
- Private events use the `private.` prefix and occur in private/friend/one-to-one contexts.

Public events:

- `message.create`
- `message.update`
- `message.delete`
- `message.reaction.add`
- `message.reaction.remove`
- `message.pin`
- `interaction.create`
- `channel.create`
- `channel.delete`
- `channel.update`
- `guild.join`
- `guild.exit`
- `guild.update`
- `member.add`
- `member.remove`
- `member.ban`
- `member.unban`
- `member.update`
- `notice.create`

Private events:

- `private.message.create`
- `private.message.update`
- `private.message.delete`
- `private.interaction.create`
- `private.friend.add`
- `private.friend.remove`
- `private.guild.add`
- `private.notice.create`

Base fields:

- Platform: `Platform`, `BotId`, `value`.
- Guild: `GuildId`, `SpaceId`.
- Channel: `ChannelId`.
- User: `UserId`, `UserKey`, `UserName`, `UserAvatar`, `IsMaster`, `IsBot`.
- Message: `MessageId`, `ReplyId`.
- MessageText: `MessageText`.
- MessageMedia: `MessageMedia` with `Type`, `Url`, `FileId`, `FileName`, `FileSize`, `MimeType`.
- MessageOpen: `OpenId`.

Runtime fields:

- `IsPrivate`: event is private.
- `IsAtMe`: message explicitly mentioned the bot.
- `CreateAt`: event creation timestamp.
- `DeviceId`: source device id.

Send-state fields:

- `_sendAttempted`
- `_sendSucceeded`
- `_lastSendError`
- Legacy compatibility fields: `_has_send_attempt`, `_has_send_success`, `_last_send_error`.

Route context:

- Do not read `event.__route` directly.
- Use `useRoute()` and read `matched`, `key`, `text`, `sourceText`, `rewrittenText`, `rawArgs`, `parsedArgs`, `params`, `param(name)`, `hasParam(name)`.
