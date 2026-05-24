# Core AlemonJS patterns

## Response handlers and `useEvent`

`useEvent` safely reads the current event and `next` callback.

```ts
import { useEvent } from 'alemonjs'

export default async () => {
  const [event, next] = useEvent({
    selects: ['message.create'],
    regular: /hello/
  })

  if (!event.match.selects || !event.match.regular) {
    next()
    return
  }

  const current = event.current
  const raw = event.value
}
```

Notes:

- `event.match.selects` reports event selector matching.
- `event.match.regular` reports regex matching when `regular` is set.
- `event.current` is the normalized event object.
- `event.value` is the raw platform payload.
- No `next()` means stop later matching.

Response execution order:

1. `subscribe(create)` before middleware
2. `middleware`
3. `subscribe(mount)` after middleware and before response
4. `response`
5. `subscribe(unmount)` after response

`next()` behavior:

- `next()` continues in the current cycle.
- `next(true)` continues in the next cycle.
- `next(true, true)` continues two cycles later.

## Classic `defineRouter`

Classic routes support exact, prefix, regex, platform, and event selector matching.

```ts
import { defineRouter, lazy } from 'alemonjs'

export default defineRouter([
  { exact: '/help', handler: lazy(() => import('./help')) },
  { prefix: '/', handler: lazy(() => import('./command')) },
  { regular: /^(#|\/)?hello$/, handler: lazy(() => import('./hello')) },
  {
    selects: ['message.create', 'private.message.create'],
    regular: /^\/signin$/,
    handler: lazy(() => import('./signin'))
  }
])
```

Match performance order:

1. `exact`: fastest, exact text match.
2. `prefix`: text starts with the configured prefix.
3. `regular`: regex match, slower but flexible.

Register routes in a child app:

```ts
import { defineChildren } from 'alemonjs'
import responseRouter from './router'

export default defineChildren({
  register() {
    return {
      responseRouter
    }
  }
})
```

`register()` can return `responseRouter`, `middlewareRouter`, `response`, `middleware`, and `koaRouter`.

## Router DSL

Use Router DSL for command-heavy apps. It normalizes command style and reduces repeated matching logic.

```ts
import { Router } from 'alemonjs'

const router = Router.create({
  events: ['message.create', 'private.message.create']
})

router.res({}, () => import('@src/response/resMaintenance'))

const app = router.group(
  {
    routeText: {
      prefixes: ['/', '#', '!', '.'],
      stripPrefix: true,
      allowBare: true
    },
    keyPolicy: {
      maxWords: 2
    }
  },
  () => import('@src/response/mw')
)

app.use(['help'], () => import('@src/response/help'))

export default router.define
```

Use `router.res(...)` only for top-level preflight logic such as maintenance mode, onboarding, or "inspect every incoming message" logic. Top-level `res` must call `next()` to pass through; do not rely on `return true`.

Use `group(...)` when a command group shares middleware, prefix parsing, key extraction, fallback strategy, redispatch depth, or duplicate-key behavior.

Use `use(...)` for concrete commands:

```ts
app.use('me', () => import('@src/response/message/me/res'))
app.use(['help', 'manual'], () => import('@src/response/help'))
app.use(
  {
    path: 'task config',
    schema: {
      usage: '/task config <slot> <step> <content>',
      args: [
        { name: 'slot', rules: [{ type: 'number', min: 1 }] },
        { name: 'step', rules: [{ type: 'number', min: 1 }] },
        { name: 'content', rules: [{ type: 'rest' }] }
      ]
    }
  },
  () => import('@src/response/task/settings/res')
)
```

Internal route keys should not include command prefixes. Put prefixes in `routeText`, not in `app.use` keys.

## Middleware

Local middleware is implemented with `defineRouter`/Router groups. Return `true` to allow child routes to continue.

```ts
export default () => {
  console.log('step 1')
  return true
}
```

Global middleware lives under `src/middleware/**/*/mw.ts` and receives `(event, next)`.

```ts
export default (event, next) => {
  event.user_id = event.UserId
  next()
}
```

## Lifecycle callbacks

Application lifecycle:

- `onCreated()`: lightweight initialization, static config, non-route indexes.
- `onMounted(store)`: old-compatible initialization after indexes are built and before ready.
- `onReady(store)`: recommended final readiness hook. Throwing here prevents the app entering `ready`.
- `onDispose(error)`: recommended cleanup hook for DB connections, polling, local resources, temp state.
- `unMounted(error)`: legacy unload hook; prefer `onDispose` in new code.

Event lifecycle:

- `onEventStart({ event, name })`: logging, tracing, light context setup.
- `onEventError({ event, error, appName, phase })`: phases include `middleware`, `response`, `subscribe`, `route`. Return `'continue'` to continue the current chain; other returns stop it.
- `onEventFinished({ event, name, reason, duration, hasSendAttempted, hasSendSucceeded, lastSendError })`: metrics, audit logs, fallback decisions, send result checks.

HTTP lifecycle:

- `onHttpError({ ctx, error, appName, path, method, kind })`: `kind` may be `api`, `web`, or `koa-router`. Return `'handled'` when the callback wrote the response.

Runtime status:

- `onRuntimeStatusChange({ appName, previousStatus, status, error })`: observe `discovered`, `loading`, `ready`, `failed`, `disposed`.

Only `onEventError` and `onHttpError` are intended to change default flow. Treat the others as notifications.
