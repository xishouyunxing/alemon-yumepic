import { mkdir, readFile, rename, writeFile } from 'node:fs/promises'
import { dirname, resolve } from 'node:path'

export type PresetSource = 'system' | 'custom'

export type ImagePreset = {
  name: string
  prompt: string
  source: PresetSource
  summary?: string
}

export type CustomPresetFile = {
  presets: Array<{
    name: string
    prompt: string
  }>
}

export const SYSTEM_PRESETS_PATH = resolve(process.cwd(), 'prompt.md')
export const CUSTOM_PRESETS_PATH = resolve(process.cwd(), 'data', 'presets.json')

const SYSTEM_SUMMARIES: Record<string, string> = {
  手办化: '把角色转成高还原商业手办，带桌面、建模软件和原画展示场景。',
  手办化2: '生成桌面手办与建模过程，并加入玩具包装盒。',
  手办化3: '把照片主体转为带包装的高质量 PVC 商业手办。',
  手办化4: '生成展示柜中的 1/7 PVC 手办，强调立体感、灯光和玻璃反射。',
  手办化5: '按游戏截图角色生成真实 PVC 手办，复刻姿势与材质。',
  手办化6: '生成收藏级 1/7 手办、透明底座和零售包装场景。',
  Q版化: '把角色变成大头小身的柔和 Q 版风格。',
  cos化: '生成真人 coser 复刻原图姿势、表情和构图。',
  cos自拍: '生成卧室第一视角 coser 自拍，手机屏幕显示参考图。',
  痛屋化: '生成高度还原角色周边的沉浸式痛屋场景。',
  痛屋化2: '把室内照片改造成日式痛屋，替换海报、床品和陈列。',
  痛车化: '生成小米 SU7 痛车贴膜，车身覆盖指定角色图案。',
  孤独的我: '生成餐厅第一视角孤独场景，与远处 coser 互动形成反差。',
  第一视角: '生成漫展餐厅第一视角，与同角色 coser 近距离互动。',
  第三视角: '生成快餐店第三视角，附近桌有同角色 coser 互动。',
  鬼图: '把输入图转成伪纪实、低画质的神秘生物目击照片。',
  贴纸化: '把主体转成纸张、布料等混合媒介拼贴艺术。',
  玉足: '生成角色手办坐姿特写，突出低角度脚部透视。',
  玩偶化: '把角色转成高精度 fumo 风格毛绒玩偶。',
  cos相遇: '生成漫画角色与同装 coser 在漫展相遇的场景。',
  三视图: '生成角色正面、侧面、背面的三视图设定。',
  穿搭拆解: '把角色服装拆解成电商风穿搭展示。',
  拆解图: '生成模型套件盒风格的人物机械化拆解展示。',
  角色界面: '把人物转成游戏角色选择界面。',
  角色设定: '生成角色设计、比例、三视图、表情和动作设定。',
  '3D打印': '生成物体收藏手办、包装盒和 3D 打印机制作场景。',
  微型化: '生成手指夹持的超微型产品广告照片。',
  挂件化: '把照片变成可挂在包上的可爱钥匙扣或挂件。',
  姿势表: '根据插图生成多姿势角色动作表。',
  高清修复: '对图片进行高清增强修复。',
  人物转身: '保持场景细节和光照，从背后视角重绘主体。',
  绘画四宫格: '生成线稿、铺色、阴影、细化四阶段绘画过程。',
  发型九宫格: '保留人物特征，生成九宫格不同发型展示。',
  头像九宫格: '生成九宫格头像证件照风格发型变化。',
  表情九宫格: '生成九宫格不同表情展示，并保留角色特征。',
  多机位: '生成正脸、侧身、远景、背影四种镜头合成图。',
  电影分镜: '用角色创作 12 格黑色电影侦探故事分镜。',
  动漫分镜: '根据图片生成九格漫画叙事分镜。',
  真人化: '把角色转成白底棚拍真人 coser 质感。',
  真人化2: '在 Comiket 场景中生成高还原真人 coser。',
  半真人: '下半身保留照片，上半身转成赛博朋克动画风。',
  半融合: '生成真人与漫画风左右半脸融合肖像。',
  洗澡: '生成二次元室内浴室氛围场景，强调不露点。',
  洗澡2: '生成二次元浴室氛围场景的紧凑版提示词。'
}

export async function loadSystemPresets(path = SYSTEM_PRESETS_PATH): Promise<ImagePreset[]> {
  try {
    const content = await readFile(path, 'utf8')
    return parseSystemPresets(content)
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code === 'ENOENT') return []
    throw error
  }
}

export function parseSystemPresets(content: string): ImagePreset[] {
  return parsePresetEntries(content).map(({ name, prompt, summary }) => ({
    name,
    prompt,
    source: 'system',
    summary: summary || summarizePreset(name, prompt)
  }))
}

export async function loadCustomPresets(path = CUSTOM_PRESETS_PATH): Promise<ImagePreset[]> {
  try {
    const content = await readFile(path, 'utf8')
    const file = normalizeCustomPresetFile(JSON.parse(content))
    return file.presets.map(preset => ({
      ...preset,
      source: 'custom'
    }))
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code === 'ENOENT') return []
    throw error
  }
}

export async function saveCustomPreset(name: string, prompt: string, path = CUSTOM_PRESETS_PATH): Promise<void> {
  const file = normalizeCustomPresetFile(await readCustomPresetFile(path))
  const presetName = name.trim()
  const presetPrompt = prompt.trim()
  const index = file.presets.findIndex(preset => preset.name === presetName)
  if (index >= 0) {
    file.presets[index] = { name: presetName, prompt: presetPrompt }
  } else {
    file.presets.push({ name: presetName, prompt: presetPrompt })
  }
  file.presets.sort((a, b) => a.name.localeCompare(b.name, 'zh-Hans-CN'))
  await mkdir(dirname(path), { recursive: true })
  const tempPath = `${path}.tmp`
  await writeFile(tempPath, `${JSON.stringify(file, null, 2)}\n`, 'utf8')
  await rename(tempPath, path)
}

export async function loadAllPresets(systemPath = SYSTEM_PRESETS_PATH, customPath = CUSTOM_PRESETS_PATH): Promise<ImagePreset[]> {
  const [systemPresets, customPresets] = await Promise.all([
    loadSystemPresets(systemPath),
    loadCustomPresets(customPath)
  ])
  const systemNames = new Set(systemPresets.map(preset => preset.name))
  return [
    ...systemPresets,
    ...customPresets.filter(preset => !systemNames.has(preset.name))
  ]
}

export async function findPreset(name: string, systemPath = SYSTEM_PRESETS_PATH, customPath = CUSTOM_PRESETS_PATH): Promise<ImagePreset | null> {
  const presetName = name.trim()
  if (!presetName) return null
  const presets = await loadAllPresets(systemPath, customPath)
  return presets.find(preset => preset.name === presetName) || null
}

export async function addCustomPreset(
  name: string,
  prompt: string,
  systemPath = SYSTEM_PRESETS_PATH,
  customPath = CUSTOM_PRESETS_PATH
): Promise<'created' | 'updated' | 'system-conflict' | 'invalid'> {
  const presetName = name.trim()
  const presetPrompt = prompt.trim()
  if (!presetName || !presetPrompt) return 'invalid'

  const systemPresets = await loadSystemPresets(systemPath)
  if (systemPresets.some(preset => preset.name === presetName)) return 'system-conflict'

  const customPresets = await loadCustomPresets(customPath)
  const existed = customPresets.some(preset => preset.name === presetName)
  await saveCustomPreset(presetName, presetPrompt, customPath)
  return existed ? 'updated' : 'created'
}

export function formatPresetList(presets: ImagePreset[]): string {
  const system = presets.filter(preset => preset.source === 'system')
  const custom = presets.filter(preset => preset.source === 'custom')
  return [
    '系统预设：',
    ...(system.length > 0 ? system.map(preset => `${preset.name} - ${preset.summary || summarizePreset(preset.name, preset.prompt)}`) : ['暂无']),
    '',
    '自定义预设：',
    ...(custom.length > 0 ? custom.map(preset => preset.name) : ['暂无'])
  ].join('\n')
}

function parsePresetEntries(content: string): Array<{ name: string; prompt: string; summary?: string }> {
  const trimmed = content.trim().replace(/,\s*$/, '')
  const parsed = tryParseJSONEntries(trimmed) || parseQuotedEntries(trimmed)
  return parsed
    .map(entry => splitPresetEntry(entry))
    .filter((entry): entry is { name: string; prompt: string; summary?: string } => Boolean(entry))
}

function tryParseJSONEntries(content: string): string[] | null {
  try {
    const parsed = JSON.parse(`[${content}]`)
    return Array.isArray(parsed) ? parsed.filter((item): item is string => typeof item === 'string') : null
  } catch {
    return null
  }
}

function parseQuotedEntries(content: string): string[] {
  const entries: string[] = []
  const pattern = /"((?:\\.|[^"\\])*)"/gs
  for (const match of content.matchAll(pattern)) {
    entries.push(match[1].replace(/\\n/g, '\n').replace(/\\"/g, '"').replace(/\\\\/g, '\\'))
  }
  return entries
}

function splitPresetEntry(entry: string): { name: string; prompt: string; summary?: string } | null {
  const separator = entry.indexOf(':')
  if (separator <= 0) return null
  const rawName = entry.slice(0, separator).trim()
  const prompt = entry.slice(separator + 1).trim()
  if (!rawName || !prompt) return null

  const [name, summary] = rawName.split('|').map(item => item.trim())
  return {
    name,
    prompt,
    summary
  }
}

function summarizePreset(name: string, prompt: string): string {
  if (SYSTEM_SUMMARIES[name]) return SYSTEM_SUMMARIES[name]

  const lower = prompt.toLowerCase()
  if (lower.includes('figurine') || lower.includes('pvc')) return '生成高质量手办或收藏摆件风格图片。'
  if (lower.includes('cosplay') || lower.includes('cosplayer')) return '生成真人 cos 或漫展相关场景。'
  if (lower.includes('grid') || lower.includes('九宫格')) return '生成多宫格对比展示。'
  if (lower.includes('comic') || lower.includes('story')) return '生成分镜或故事叙事画面。'
  if (lower.includes('realistic') || lower.includes('photograph')) return '生成偏真实摄影质感的画面。'
  return `${name} 风格预设。`
}

async function readCustomPresetFile(path: string): Promise<unknown> {
  try {
    return JSON.parse(await readFile(path, 'utf8'))
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code === 'ENOENT') {
      return { presets: [] }
    }
    throw error
  }
}

function normalizeCustomPresetFile(value: unknown): CustomPresetFile {
  const presets = Array.isArray((value as CustomPresetFile)?.presets)
    ? (value as CustomPresetFile).presets
    : []
  return {
    presets: presets
      .filter(preset => typeof preset?.name === 'string' && typeof preset?.prompt === 'string')
      .map(preset => ({ name: preset.name.trim(), prompt: preset.prompt.trim() }))
      .filter(preset => preset.name && preset.prompt)
  }
}
