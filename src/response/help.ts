import { useEvent, useMessage } from 'alemonjs'
import { parseCommand } from '../commands'
import { sendText } from '../reply'

export const HELP_TEXT = [
  '萌绘AI 帮助',
  '',
  '生图命令：',
  '/萌绘生图 文生图 <提示词>',
  '/萌绘生图 图生图 <提示词>',
  '图生图支持当前消息图片或回复图片，最多 4 张参考图。',
  '',
  '主人配置：',
  '/萌绘生图 地址 <baseURL>',
  '/萌绘生图 模型 <模型ID>',
  '/萌绘生图 密钥 <API Key>',
  '/萌绘生图 查看',
  '/萌绘生图 清除密钥',
  '',
  '权限与额度：',
  '/萌绘生图 总开关 开|关',
  '/萌绘生图 群开关 开|关 [群ID]',
  '/萌绘生图 拉黑群 <群ID>',
  '/萌绘生图 取消拉黑群 <群ID>',
  '/萌绘生图 群黑名单',
  '/萌绘生图 每日上限 <数量> - 0 为不限',
  '/萌绘生图 群每日上限 <数量> - 0 为不限',
  '',
  '兼容旧命令：/st、/tst、/stcfg',
  '触发本帮助：/萌绘help 或 /萌绘生图 帮助'
].join('\n')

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
  await sendText(message, HELP_TEXT)
}
