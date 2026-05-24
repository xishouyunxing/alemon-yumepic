import { formatPresetList, loadAllPresets, type ImagePreset } from './presets'

export async function buildHelpText(systemPath?: string, customPath?: string): Promise<string> {
  const presets = await loadAllPresets(systemPath, customPath)
  return buildHelpTextFromPresets(presets)
}

export function buildHelpTextFromPresets(presets: ImagePreset[]): string {
  return [
    '萌绘AI 帮助',
    '',
    '生图命令：',
    '/萌绘 文生图 <提示词>',
    '/萌绘 图生图 <提示词>',
    '/萌绘 <预设名>',
    '预设调用会自动判断：有当前消息图片或回复图片时走图生图，否则走文生图。',
    '',
    '预设：',
    '/萌绘 预设列表',
    '/萌绘 增加预设 <名字> <提示词>',
    '增加预设仅机器人主人可用。',
    '',
    formatPresetList(presets),
    '',
    '主人配置：',
    '/萌绘 地址 <baseURL>',
    '/萌绘 模型 <模型ID>',
    '/萌绘 密钥 <API Key>',
    '/萌绘 查看',
    '/萌绘 清除密钥',
    '',
    '权限与额度：',
    '/萌绘 总开关 开|关',
    '/萌绘 群开关 开|关 [群ID]',
    '/萌绘 拉黑群 <群ID>',
    '/萌绘 取消拉黑群 <群ID>',
    '/萌绘 群黑名单',
    '/萌绘 每日上限 <数量> - 0 为不限',
    '/萌绘 群每日上限 <数量> - 0 为不限',
    '',
    '触发本帮助：/萌绘help 或 /萌绘 帮助'
  ].join('\n')
}
