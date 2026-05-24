# HTTP, modules, platforms, and desktop extensions

## HTTP routes

Default address: `http://localhost:17117/app`.

Supported HTTP capabilities:

- Main app public HTTP service.
- Plugin app public HTTP service.
- `koaRouter` returned directly from `defineChildren().register()`.

HTTP service is runtime-state controlled. Only `ready` apps should serve. Common response semantics:

- Not registered / not enabled: `404`.
- Initializing: `503`.
- Initialization failed: `500`.
- Disposed: `410`.

Register Koa routes:

```ts
import KoaRouter from 'koa-router'
import { defineChildren } from 'alemonjs'

const router = new KoaRouter({ prefix: '/demo' })

router.get('/ping', ctx => {
  ctx.body = {
    code: 200,
    message: 'pong'
  }
})

router.post('/echo', ctx => {
  ctx.body = {
    code: 200,
    data: ctx.request.body
  }
})

export default defineChildren({
  register() {
    return {
      koaRouter: router
    }
  }
})
```

Reasons to prefer explicit Koa routes:

- Methods, prefixes, and entrypoints are declared in code.
- Easier auditing, permission control, and security review.
- Clear list of public HTTP capabilities.

Static assets:

- `/app/` serves the current app's public web root, such as `index.html`.
- Configure root in `package.json` under `alemonjs.web.root`, for example `"dist"`.
- For package-managed apps, export package metadata with `"./package": "./package.json"`.
- In HTML and frontend API calls, prefer relative paths rather than absolute paths.
- Hash routing is recommended for frontend routing compatibility.

Security:

- Static paths are protected against traversal such as `../`; traversal attempts return `403`.
- Plugin app names are validated as legal npm package names; invalid names return `400`.

`onHttpError({ ctx, error, appName, path, method, kind })` fires when API, static resource, or Koa router handling throws. Return `'handled'` after writing your own response so the framework does not add the default 500.

## HTTP route middleware

Use Koa middleware patterns. Typical needs are body parsing and prefix-level splitting. Keep route middleware explicit and local to the route surface that needs it.

## Modules and `defineChildren`

A module/child app exposes lifecycle hooks and a `register()` method.

```ts
import { defineChildren } from 'alemonjs'

export default defineChildren({
  onCreated() {},
  async onReady(store) {},
  register() {
    return {
      responseRouter,
      middlewareRouter,
      koaRouter
    }
  },
  async onDispose(error) {}
})
```

Module config convention: module-specific config should use the module/package name key in `alemon.config.yaml`.

## Custom platforms

Use `definePlatform` to connect custom chat platforms. The platform bridges external events into normalized AlemonJS events and consumes actions/APIs from the framework.

Essential pieces:

- Export a platform name.
- Read platform config with `getConfigValue()`.
- Connect to CBP with `cbpPlatform(url)`.
- Build events with `FormatEvent.create(eventName)`.
- Send events through `cbp.send(event)`.
- Handle `cbp.onactions` for actions such as `message.send`.
- Handle `cbp.onapis` for API calls.
- Return `createResult(ResultCode.Ok | ResultCode.Fail, message, data)`.

Skeleton:

```ts
import {
  FormatEvent,
  ResultCode,
  cbpPlatform,
  createResult,
  definePlatform,
  getConfigValue
} from 'alemonjs'

export const platform = 'bot-name'

const main = () => {
  const config = getConfigValue()?.[platform] || {}
  const port = process.env?.port || 17117
  const cbp = cbpPlatform(`ws://127.0.0.1:${port}`)

  const emitMessage = data => {
    const event = FormatEvent.create('message.create')
      .addPlatform({ Platform: platform, value: data, BotId: '' })
      .addGuild({ GuildId: '', SpaceId: '' })
      .addChannel({ ChannelId: '' })
      .addUser({ UserId: '', UserKey: '', IsMaster: false, IsBot: false })
      .addMessage({ MessageId: '' })
      .addText({ MessageText: '' })
      .addOpen({ OpenId: '' })
      .value

    cbp.send(event)
  }

  cbp.onactions(async (data, consume) => {
    if (data.action === 'message.send') {
      consume([createResult(ResultCode.Ok, 'sent', null)])
      return
    }

    consume([createResult(ResultCode.Fail, 'unknown request', null)])
  })
}

export default definePlatform({ main })
```

## Desktop extensions

Extension packages are discovered through `node_modules/<pkg>/package.json`, `main`, and the entry file directory.

Server-side package requirements:

- ESM only: `"type": "module"`.
- Main export such as `"main": "lib/index.js"`.
- Export `"."` and `"./package"`.
- Include keyword `"alemonjs"`.
- Public publish config if publishing to npm.
- Optional `alemonjs.web.root` for web assets.
- Do not publish with `"private": true` or workspace-only settings.

Desktop extension entry:

- Export `"./desktop": "./lib/desktop.js"`.
- Configure `alemonjs.desktop.logo`, `command`, `sidebars`, `menus`, and `controls`.
- Command naming conventions include `view.*` and `app.*`.
- `activate(context)` is called on activation.

Desktop examples:

```ts
export const activate = context => {
  context.notification('extension loaded')
}
```

Render webview:

```ts
import { readFileSync } from 'fs'
import { dirname, join } from 'path'
import { fileURLToPath } from 'url'

const __dirname = dirname(fileURLToPath(import.meta.url))

export const activate = context => {
  const sidebarWebView = context.createSidebarWebView(context)
  context.onCommand('open.test', () => {
    const html = readFileSync(join(__dirname, 'assets', 'index.html'), 'utf-8')
    sidebarWebView.loadWebView(html)
  })
}
```

Webview/app messaging:

- From webview: `createDesktopAPI().postMessage({ type, data })`.
- In desktop extension: `sidebarWebView.onMessage(data => {})`.
- From desktop extension: `sidebarWebView.postMessage({ type, data })`.
- In webview: `createDesktopAPI().onMessage(data => {})`.

Theme variables are CSS custom properties beginning with `--alemonjs`.
