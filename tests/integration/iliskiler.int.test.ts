import sharp from 'sharp'
import { beforeAll, describe, expect, it } from 'vitest'
import { medyaKullanimi } from '@/lib/iliskiler'
import { kullaniciAl, kullaniciIle, payloadAl, type Payload, type TestKullanicisi } from './yardimci'

let payload: Payload
let editor: TestKullanicisi

beforeAll(async () => {
  payload = await payloadAl()
  editor = await kullaniciAl(payload, 'editor')
})

async function medyaYukle(ad: string) {
  const veri = await sharp({ create: { width: 900, height: 600, channels: 3, background: { r: 120, g: 160, b: 90 } } }).jpeg().toBuffer()
  return payload.create({
    collection: 'media',
    data: { alt: 'Kullanım denemesi', rulesConfirmed: true },
    file: { data: veri, mimetype: 'image/jpeg', name: ad, size: veri.length },
    ...kullaniciIle(editor),
  }) as Promise<{ id: number }>
}

describe('medya kullanım haritası', () => {
  it('yerelleştirilmiş SEO paylaşım görselini (meta.image) de kullanım sayar', async () => {
    const m = await medyaYukle('kullanim-seo-gorseli.jpg')
    const d = (await payload.create({
      collection: 'announcements',
      data: { title: 'SEO görseli kullanım denemesi', category: 'duyuru', meta: { image: m.id }, _status: 'published' } as never,
      locale: 'tr',
      ...kullaniciIle(editor),
    })) as { id: number }
    const kullanim = await medyaKullanimi(payload, m.id)
    expect(kullanim.map((k) => `${k.slug}:${String(k.id)}`)).toContain(`announcements:${d.id}`)
  })

  it('kullanılmayan görsel için boş liste döner', async () => {
    const m = await medyaYukle('kullanilmayan-gorsel.jpg')
    expect(await medyaKullanimi(payload, m.id)).toEqual([])
  })
})
