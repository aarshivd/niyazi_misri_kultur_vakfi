import { describe, expect, it, vi } from 'vitest'
import { paylas } from '@/lib/share'

const veri = { url: 'https://ornek.test/tr/duyurular/a', title: 'Duyuru' }

describe('paylas', () => {
  it('navigator.share varsa onu kullanır', async () => {
    const share = vi.fn(async () => {})
    const yaz = vi.fn(async () => {})
    expect(await paylas(veri, { share, yaz })).toBe('paylasildi')
    expect(share).toHaveBeenCalledWith(veri)
    expect(yaz).not.toHaveBeenCalled()
  })

  it('paylaşım yoksa panoya kopyalar', async () => {
    const yaz = vi.fn(async () => {})
    expect(await paylas(veri, { yaz })).toBe('kopyalandi')
    expect(yaz).toHaveBeenCalledWith(veri.url)
  })

  it('kullanıcı iptal ederse (AbortError) kopyalamaya düşmez', async () => {
    const share = vi.fn(async () => {
      throw new DOMException('iptal', 'AbortError')
    })
    const yaz = vi.fn(async () => {})
    expect(await paylas(veri, { share, yaz })).toBe('basarisiz')
    expect(yaz).not.toHaveBeenCalled()
  })

  it('paylaşım başka nedenle başarısızsa kopyalamaya düşer', async () => {
    const share = vi.fn(async () => {
      throw new Error('desteklenmiyor')
    })
    const yaz = vi.fn(async () => {})
    expect(await paylas(veri, { share, yaz })).toBe('kopyalandi')
  })

  it('hiçbiri yoksa veya pano reddederse başarısız', async () => {
    expect(await paylas(veri, {})).toBe('basarisiz')
    expect(
      await paylas(veri, {
        yaz: async () => {
          throw new Error('izin yok')
        },
      }),
    ).toBe('basarisiz')
  })
})
