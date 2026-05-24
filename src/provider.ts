import { Buffer } from 'node:buffer'
import type { ImagePluginConfig } from './config'

export type GenerationMode = 'text' | 'edit'

export type ProviderRequest = {
  prompt: string
  size: string
  quality: ImagePluginConfig['quality']
  n: number
  format: ImagePluginConfig['format']
}

export type InputImage = {
  filename: string
  mimeType: string
  buffer: Buffer
}

export type NormalizedImage = {
  id: string
  mimeType: string
  buffer: Buffer
}

export type NormalizedProviderResponse = {
  images: NormalizedImage[]
  revisedPrompt: string
  durationMs: number
  warnings: string[]
  providerRaw: unknown
}

export function normalizeEndpoint(baseURL: string): string {
  const trimmed = baseURL.trim().replace(/\/+$/, '')
  if (!trimmed) return ''
  if (trimmed.endsWith('/v1/images/generations')) return trimmed
  return `${trimmed}/v1/images/generations`
}

export async function generateText(config: ImagePluginConfig, request: ProviderRequest): Promise<NormalizedProviderResponse> {
  const startedAt = Date.now()
  const response = await fetch(normalizeEndpoint(config.baseURL), {
    method: 'POST',
    headers: {
      authorization: `Bearer ${config.apiKey}`,
      'content-type': 'application/json'
    },
    body: JSON.stringify(buildBaseBody(config, request))
  })
  const raw = await readJSONResponse(response)
  return normalizeProviderResponse(raw, request, startedAt)
}

export async function generateEdit(config: ImagePluginConfig, request: ProviderRequest, images: InputImage[]): Promise<NormalizedProviderResponse> {
  const form = new FormData()
  const body = buildBaseBody(config, request)
  for (const [key, value] of Object.entries(body)) {
    form.set(key, String(value))
  }
  for (const image of images) {
    const bytes = image.buffer.buffer.slice(image.buffer.byteOffset, image.buffer.byteOffset + image.buffer.byteLength) as ArrayBuffer
    form.append('image', new Blob([bytes], { type: image.mimeType }), image.filename)
  }

  const startedAt = Date.now()
  const response = await fetch(normalizeEndpoint(config.baseURL), {
    method: 'POST',
    headers: {
      authorization: `Bearer ${config.apiKey}`
    },
    body: form
  })
  const raw = await readJSONResponse(response)
  return normalizeProviderResponse(raw, request, startedAt)
}

export async function normalizeProviderResponse(raw: any, request: ProviderRequest, startedAt = Date.now()): Promise<NormalizedProviderResponse> {
  const source = Array.isArray(raw?.images) ? raw.images : Array.isArray(raw?.data) ? raw.data : []
  const images: NormalizedImage[] = []

  for (const item of source) {
    const image = await normalizeImageItem(item, request.format)
    if (image) images.push(image)
  }

  return {
    images,
    revisedPrompt: stringValue(raw, 'revisedPrompt', 'revised_prompt') || request.prompt,
    durationMs: Math.max(0, Date.now() - startedAt),
    warnings: Array.isArray(raw?.warnings) ? raw.warnings.filter((item: unknown) => typeof item === 'string') : [],
    providerRaw: raw
  }
}

function buildBaseBody(config: ImagePluginConfig, request: ProviderRequest) {
  const body: Record<string, string | number> = {
    model: config.modelId,
    prompt: request.prompt,
    size: request.size,
    n: request.n,
    response_format: 'b64_json',
    output_format: request.format
  }
  if (request.quality !== 'auto') {
    body.quality = request.quality
  }
  return body
}

async function normalizeImageItem(item: any, fallbackFormat: string): Promise<NormalizedImage | null> {
  const base64Value = stringValue(item, 'base64', 'b64_json')
  let mimeType = stringValue(item, 'mimeType', 'mime_type')

  if (base64Value) {
    const { data, mimeType: detectedMime } = stripDataURL(base64Value)
    mimeType ||= detectedMime || `image/${fallbackFormat}`
    return {
      id: stringValue(item, 'id') || randomImageID(),
      mimeType,
      buffer: Buffer.from(data, 'base64')
    }
  }

  const imageURL = stringValue(item, 'url', 'image_url')
  if (!imageURL) return null

  const downloaded = await downloadImage(imageURL)
  return {
    id: stringValue(item, 'id') || randomImageID(),
    mimeType: mimeType || downloaded.mimeType || `image/${fallbackFormat}`,
    buffer: downloaded.buffer
  }
}

async function downloadImage(url: string): Promise<{ buffer: Buffer; mimeType: string }> {
  const response = await fetch(url)
  if (!response.ok) {
    throw new Error(`Failed to download provider image: ${response.status}`)
  }
  const arrayBuffer = await response.arrayBuffer()
  return {
    buffer: Buffer.from(arrayBuffer),
    mimeType: response.headers.get('content-type')?.split(';')[0] || ''
  }
}

async function readJSONResponse(response: Response): Promise<any> {
  const text = await response.text()
  if (!response.ok) {
    throw new Error(`Provider request failed: ${response.status} ${text.slice(0, 300)}`)
  }
  try {
    return JSON.parse(text)
  } catch {
    throw new Error('Provider returned non-JSON response')
  }
}

function stripDataURL(value: string): { data: string; mimeType: string } {
  if (!value.startsWith('data:')) return { data: value, mimeType: '' }
  const [header, data] = value.split(',', 2)
  const mimeType = header.replace(/^data:/, '').split(';')[0]
  return { data: data || '', mimeType }
}

function stringValue(obj: any, ...keys: string[]): string {
  for (const key of keys) {
    if (typeof obj?.[key] === 'string') return obj[key]
  }
  return ''
}

function randomImageID(): string {
  return `img_${Math.random().toString(36).slice(2, 10)}`
}
