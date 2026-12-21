import sharp from 'sharp'
import { describe, expect, it } from 'vitest'
import { bulanikOnizleme } from '@/lib/gorsel'
import { ONIZLEME_EN_FAZLA, ONIZLEME_ONEKI } from '@/lib/gorsel-onizleme'

describe('bulanikOnizleme', () => {
  it('görselden küçük bir WebP data adresi üretir', async () => {
    const kaynak = await sharp({ create: { width: 640, height: 400, channels: 3, background: '#c8782a' } }).jpeg().toBuffer()
    const adres = await bulanikOnizleme(kaynak)
    expect(adres).not.toBeNull()
    expect(adres!.startsWith(ONIZLEME_ONEKI)).toBe(true)
    expect(adres!.length).toBeLessThanOrEqual(ONIZLEME_EN_FAZLA)
    const cozulen = Buffer.from(adres!.slice(ONIZLEME_ONEKI.length), 'base64')
    const bilgi = await sharp(cozulen).metadata()
    expect(bilgi.format).toBe('webp')
    expect(Math.max(bilgi.width ?? 0, bilgi.height ?? 0)).toBeLessThanOrEqual(16)
  })

  it('en-boy oranını korur', async () => {
    const kaynak = await sharp({ create: { width: 800, height: 200, channels: 3, background: '#103a2e' } }).png().toBuffer()
    const adres = await bulanikOnizleme(kaynak)
    const bilgi = await sharp(Buffer.from(adres!.slice(ONIZLEME_ONEKI.length), 'base64')).metadata()
    expect(bilgi.width).toBe(16)
    expect(bilgi.height).toBe(4)
  })

  it('okunamayan veride null döner (yükleme düşmez)', async () => {
    expect(await bulanikOnizleme(Buffer.from('görsel değil'))).toBeNull()
  })
})
