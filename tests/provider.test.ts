import { Buffer } from 'node:buffer'
import { describe, expect, it } from 'vitest'
import { normalizeEndpoint, normalizeProviderResponse } from '../src/provider'

describe('provider', () => {
  const request = { prompt: 'cat', size: '1024x1024', quality: 'auto' as const, n: 1, format: 'png' as const }

  it('normalizes endpoint', () => {
    expect(normalizeEndpoint('https://api.example.com')).toBe('https://api.example.com/v1/images/generations')
    expect(normalizeEndpoint('https://api.example.com/v1/images/generations')).toBe('https://api.example.com/v1/images/generations')
  })

  it('normalizes data b64_json response', async () => {
    const response = await normalizeProviderResponse({ data: [{ b64_json: Buffer.from('a').toString('base64') }] }, request)
    expect(response.images).toHaveLength(1)
    expect(response.images[0].buffer.toString()).toBe('a')
    expect(response.images[0].mimeType).toBe('image/png')
  })

  it('normalizes images base64 data URL response', async () => {
    const response = await normalizeProviderResponse({ images: [{ base64: `data:image/webp;base64,${Buffer.from('b').toString('base64')}` }] }, request)
    expect(response.images[0].buffer.toString()).toBe('b')
    expect(response.images[0].mimeType).toBe('image/webp')
  })

  it('downloads URL images', async () => {
    const originalFetch = globalThis.fetch
    globalThis.fetch = (async () => new Response(Buffer.from('img'), { headers: { 'content-type': 'image/jpeg' } })) as typeof fetch
    try {
      const response = await normalizeProviderResponse({ data: [{ url: 'https://example.com/image.jpg' }] }, request)
      expect(response.images[0].buffer.toString()).toBe('img')
      expect(response.images[0].mimeType).toBe('image/jpeg')
    } finally {
      globalThis.fetch = originalFetch
    }
  })
})
