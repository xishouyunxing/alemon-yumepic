import { Buffer } from 'node:buffer'
import type { InputImage } from './provider'

export const MAX_REFERENCE_IMAGES = 4

export type MessageMediaItemLike = {
  Type?: string
  Url?: string
  FileName?: string
  MimeType?: string
}

export type MessageEventLike = {
  MessageMedia?: MessageMediaItemLike[]
  ReplyId?: string
}

export type HistoryLike = {
  list(params?: { limit?: number; before?: string }): Promise<{ code?: number; data?: unknown; message?: unknown }>
}

export async function extractInputImages(event: MessageEventLike, history?: HistoryLike): Promise<InputImage[]> {
  const direct = await imagesFromMedia(event.MessageMedia)
  if (direct.length > 0) return direct

  if (!event.ReplyId || !history) return []

  const result = await history.list({ limit: 10 })
  const items = collectHistoryItems(result.data)
  const replied = items.find(item => String(item?.MessageId || item?.messageId || item?.id || '') === event.ReplyId)
  return imagesFromMedia(replied?.MessageMedia || replied?.messageMedia || replied?.media)
}

export async function imagesFromMedia(media: unknown): Promise<InputImage[]> {
  if (!Array.isArray(media)) return []

  const images: InputImage[] = []
  for (const item of media) {
    const mediaItem = item as MessageMediaItemLike
    if (mediaItem.Type !== 'image' || !mediaItem.Url) continue
    images.push(await downloadInputImage(mediaItem.Url, mediaItem.FileName, mediaItem.MimeType))
    if (images.length >= MAX_REFERENCE_IMAGES) break
  }
  return images
}

async function downloadInputImage(url: string, fileName?: string, mimeType?: string): Promise<InputImage> {
  const response = await fetch(url)
  if (!response.ok) {
    throw new Error(`Failed to download input image: ${response.status}`)
  }
  const contentType = response.headers.get('content-type')?.split(';')[0] || mimeType || 'image/png'
  if (!contentType.startsWith('image/')) {
    throw new Error(`Input URL is not an image: ${contentType}`)
  }
  const data = Buffer.from(await response.arrayBuffer())
  return {
    filename: fileName || fileNameFromURL(url, contentType),
    mimeType: contentType,
    buffer: data
  }
}

function collectHistoryItems(data: unknown): any[] {
  if (Array.isArray(data)) return data
  if (Array.isArray((data as any)?.items)) return (data as any).items
  if (Array.isArray((data as any)?.messages)) return (data as any).messages
  if (Array.isArray((data as any)?.data)) return (data as any).data
  return []
}

function fileNameFromURL(raw: string, mimeType: string): string {
  try {
    const url = new URL(raw)
    const name = url.pathname.split('/').filter(Boolean).pop()
    if (name) return name
  } catch {
    // fall through
  }
  const ext = mimeType.split('/')[1] || 'png'
  return `reference.${ext === 'jpeg' ? 'jpg' : ext}`
}
