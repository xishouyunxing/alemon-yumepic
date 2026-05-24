---
name: alemonjs-response
description: Build, review, or modify AlemonJS bot projects for this repository. Use for AlemonJS development manual topics including response handlers, useEvent, Hooks, Format data types, event types, defineRouter, Router DSL, middleware, lifecycle callbacks, Koa HTTP routes, route middleware, defineChildren modules, custom platforms, desktop extensions, config access, utilities, scheduled tasks, src/response files, src/middleware files, and alemon.config.yaml.
---

# AlemonJS Project Skill

Use this skill for AlemonJS work in this project. Inspect the local project first, then load only the relevant reference file.

## Reference Map

- `references/core.md`: response handlers, `useEvent`, `next()`, `defineRouter`, Router DSL, middleware, lifecycle callbacks.
- `references/hooks-and-events.md`: hooks, message sending, mentions, subscriptions, normalized events, `Format` message data.
- `references/http-and-modules.md`: Koa HTTP routes, route middleware, `defineChildren`, modules, custom platforms, desktop extensions.
- `references/utilities.md`: config reading, helper utilities, scheduled tasks.
- `references/docs-index.md`: official page list and source URLs.

## Default Workflow

1. Inspect existing files before editing: `src/index.ts`, `src/router.ts`, `src/response`, `src/middleware`, `alemon.config.yaml`, and `package.json`.
2. Prefer the repo's current registration style:
   - Router DSL with `Router.create`, `group`, `use`, and `router.define`.
   - Classic route arrays with `defineRouter`.
   - Direct `defineChildren({ register() { return { responseRouter, middlewareRouter, koaRouter } } })`.
3. For response handlers, use AlemonJS hooks instead of raw globals. Typical imports are `useEvent`, `useMessage`, `useMention`, `useRoute`, and `Format`.
4. On non-match, call `next()` and return. If a handler consumes the event, do not call `next()`.
5. Prefer route-level matching for command dispatch; use local `useEvent({ selects, regular })` checks inside broad handlers.
6. Use normalized event fields where possible. Reach for `event.value` only when platform-specific data is required.
7. Preserve lifecycle semantics: initialize in `onCreated`/`onMounted`/`onReady`, clean up in `onDispose`, and use AlemonJS scheduler APIs for timers that should be lifecycle-managed.

## Common Templates

Response handler:

```ts
import { Format, useEvent, useMessage } from 'alemonjs'

export default async () => {
  const [event, next] = useEvent({
    selects: ['message.create', 'private.message.create']
  })

  if (!event.match.selects) {
    next()
    return
  }

  const [message] = useMessage()
  await message.send({
    format: Format.create().addText('ok')
  })
}
```

Router registration:

```ts
import { defineChildren, Router } from 'alemonjs'

const router = Router.create({
  events: ['message.create', 'private.message.create']
})

const app = router.group({
  routeText: {
    prefixes: ['/', '#', '!', '.'],
    stripPrefix: true,
    allowBare: true
  }
})

app.use(['help'], () => import('@src/response/help'))

export default defineChildren({
  register() {
    return {
      responseRouter: router.define
    }
  }
})
```
