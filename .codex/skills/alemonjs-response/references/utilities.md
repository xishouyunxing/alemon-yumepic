# Config, utilities, and scheduled tasks

## Config reading

`alemon.config.yaml` example:

```yaml
port: 17117
input: 'lib/index.js'
```

Read config value:

```ts
import { getConfigValue } from 'alemonjs'

const value = getConfigValue()
console.log('port', value.port)
```

Read full config object:

```ts
import { getConfig } from 'alemonjs'

const config = getConfig()
console.log(config.package)
console.log(config.argv)
console.log(config.value)

const val = config.value
val.apps.push('@alemonjs/db')
config.saveValue(val)
```

Watch config changes:

```ts
import { onWatchConfigValue } from 'alemonjs'

const unwatch = onWatchConfigValue(value => {
  console.log('port', value.port)
})
```

## Utilities

Documented helpers include:

- `Regular`
- `getPublicIP`
- `Counter`
- `createQRCode`
- `getBufferByURL`

Check local package exports before relying on a utility; names may drift across AlemonJS versions.

## Scheduled tasks

Use AlemonJS scheduler APIs instead of native timers when tasks should be associated with app/plugin lifecycle. The framework can auto-clean related tasks when a plugin unloads or hot-reloads.

```ts
import {
  clearInterval,
  clearTimeout,
  listSchedule,
  pauseSchedule,
  resumeSchedule,
  setCron,
  setInterval,
  setTimeout
} from 'alemonjs'
```

Interval:

```ts
const id = setInterval(() => {
  console.log('tick')
}, 5000)

clearInterval(id)
```

Timeout:

```ts
const id = setTimeout(() => {
  console.log('done')
}, 10000)

clearTimeout(id)
```

Cron:

```ts
const id = setCron('0 8 * * *', () => {
  console.log('good morning')
})

clearInterval(id)
```

Cron format has 5 fields: minute, hour, day of month, month, day of week.

Common examples:

- `* * * * *`: every minute.
- `0 * * * *`: hourly.
- `0 8 * * *`: daily at 08:00.
- `0 0 * * 1`: weekly on Monday at midnight.
- `0 0 1 * *`: monthly on the 1st at midnight.
- `*/5 * * * *`: every 5 minutes.

Pause/resume:

```ts
const id = setInterval(() => {
  console.log('working')
}, 3000)

pauseSchedule(id)
resumeSchedule(id)
```

List tasks:

```ts
const all = listSchedule()
const mine = listSchedule('my-plugin')
```

Schedule records include fields such as `id`, `type`, `status`, `ms`, `cron`, `appName`, and `createdAt`.

Auto-cleanup:

```ts
import { defineChildren, setInterval } from 'alemonjs'

export default defineChildren({
  onCreated() {
    setInterval(() => {
      console.log('auto cleanup on unload')
    }, 10000)
  }
})
```

Tasks called inside a plugin are associated with that plugin. Tasks called outside plugins belong to `main`.
