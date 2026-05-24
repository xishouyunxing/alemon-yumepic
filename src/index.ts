import { Router, defineChildren, logger } from 'alemonjs'

const router = Router.create({
  events: ['message.create', 'private.message.create']
})

const app = router.group({
  routeText: {
    prefixes: ['/'],
    stripPrefix: true,
    allowBare: false
  },
  keyPolicy: {
    maxWords: 1
  }
})

app.use('st', () => import('./response/st'))
app.use('tst', () => import('./response/tst'))
app.use('stcfg', () => import('./response/config'))
app.use('萌绘help', () => import('./response/help'))
app.use('萌绘生图', () => import('./response/yumepic'))

export default defineChildren({
  register() {
    return {
      responseRouter: router.define
    }
  },
  onReady() {
    logger.info('alemonjs-image-plugin ready')
  }
})
