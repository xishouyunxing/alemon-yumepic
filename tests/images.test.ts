import { Buffer } from 'node:buffer'
import { describe, expect, it } from 'vitest'
import { extractInputImages } from '../src/images'

describe('extractInputImages', () => {
  it('uses current message image first', async () => {
    mockFetch('direct')
    const images = await extractInputImages({
      MessageMedia: [{ Type: 'image', Url: 'https://example.com/direct.png', MimeType: 'image/png' }],
      ReplyId: 'reply'
    }, {
      async list() {
        throw new Error('should not call history')
      }
    })
    expect(images[0].buffer.toString()).toBe('direct')
  })

  it('falls back to replied message image from history', async () => {
    mockFetch('reply')
    const images = await extractInputImages({ ReplyId: 'm1' }, {
      async list() {
        return {
          code: 0,
          data: {
            items: [
              { MessageId: 'm1', MessageMedia: [{ Type: 'image', Url: 'https://example.com/reply.png', MimeType: 'image/png' }] }
            ]
          }
        }
      }
    })
    expect(images[0].buffer.toString()).toBe('reply')
  })

  it('returns empty without image', async () => {
    const images = await extractInputImages({})
    expect(images).toEqual([])
  })

  it('limits reference images to four', async () => {
    let calls = 0
    globalThis.fetch = (async () => {
      calls += 1
      return new Response(Buffer.from(`img${calls}`), { headers: { 'content-type': 'image/png' } })
    }) as typeof fetch

    const images = await extractInputImages({
      MessageMedia: Array.from({ length: 6 }, (_, index) => ({
        Type: 'image',
        Url: `https://example.com/${index}.png`,
        MimeType: 'image/png'
      }))
    })

    expect(images).toHaveLength(4)
    expect(calls).toBe(4)
    expect(images.map(image => image.buffer.toString())).toEqual(['img1', 'img2', 'img3', 'img4'])
  })
})

function mockFetch(text: string) {
  globalThis.fetch = (async () => new Response(Buffer.from(text), { headers: { 'content-type': 'image/png' } })) as typeof fetch
}
