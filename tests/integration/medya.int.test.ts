import { readFile } from 'node:fs/promises'
import path from 'node:path'
import sharp from 'sharp'
import { beforeAll, describe, expect, it } from 'vitest'
import { kullaniciAl, kullaniciIle, payloadAl, type Payload, type TestKullanicisi } from './yardimci'

let payload: Payload
let editor: TestKullanicisi
let cevirmen: TestKullanicisi

beforeAll(async () => {
  payload = await payloadAl()
  editor = await kullaniciAl(payload, 'editor')
  cevirmen = await kullaniciAl(payload, 'translator', ['en'])
})

// GPS ve cihaz bilgisi taşıyan JPEG üretir (sharp EXIF yazabilir).
async function gpsliJpeg(genislik = 900, yukseklik = 600): Promise<Buffer> {
  return sharp({ create: { width: genislik, height: yukseklik, channels: 3, background: { r: 200, g: 180, b: 120 } } })
    .withExif({
      IFD0: { Make: 'TestCihaz', Model: 'Model-1' },
      IFD3: { GPSLatitudeRef: 'N', GPSLatitude: '38 25 35.1', GPSLongitudeRef: 'E', GPSLongitude: '38 21 45.2' },
    })
    .jpeg({ quality: 90 })
    .toBuffer()
}

let medyaSayac = 0
async function medyaYukle(veri: Buffer, kullanici: TestKullanicisi = editor, ad?: string) {
  medyaSayac++
  const dosyaAdi = ad ?? `deneme-gorsel-${medyaSayac}.jpg`
  return payload.create({
    collection: 'media',
    data: { alt: 'Deneme görseli', rulesConfirmed: true },
    file: { data: veri, mimetype: 'image/jpeg', name: dosyaAdi, size: veri.length },
    ...kullaniciIle(kullanici),
  }) as Promise<{ id: number; filename: string; url?: string; sizes?: Record<string, { filename?: string | null }>; width?: number; luminance?: { start?: number; end?: number } }>
}

// Payload'ın yerel diske yazdığı dosya (R2 değişkenleri testte silinir): staticDir varsayılanı.
async function dosyaOku(ad: string): Promise<Buffer> {
  const staticDir = payload.collections['media'].config.upload.staticDir as string
  return readFile(path.resolve(process.cwd(), staticDir, ad))
}

describe('yükleme', () => {
  it('özgün dosyada ve bütün boyutlarda EXIF/GPS kalmaz; biçim ve ad korunur', async () => {
    const kaynak = await gpsliJpeg()
    // Girdi gerçekten GPS taşıyor
    expect((await sharp(kaynak).metadata()).exif).toBeDefined()

    const m = await medyaYukle(kaynak)
    const ozgun = await dosyaOku(m.filename)
    const ozgunMeta = await sharp(ozgun).metadata()
    expect(ozgunMeta.format).toBe('jpeg')
    expect(ozgunMeta.exif).toBeUndefined()
    // EXIF içindeki ham metinler de yok
    expect(ozgun.includes(Buffer.from('TestCihaz'))).toBe(false)

    expect(m.filename).toMatch(/^deneme-gorsel-\d+\.jpg$/)
    const boyutlar = Object.values(m.sizes ?? {}).map((b) => b.filename).filter((f): f is string => !!f)
    expect(boyutlar.length).toBeGreaterThan(0)
    for (const boyut of boyutlar) expect((await sharp(await dosyaOku(boyut)).metadata()).exif, boyut).toBeUndefined()
  })

  it('yükleme sırasında okunurluk için parlaklık hesaplanır (sol/sağ %55)', async () => {
    const yari = await sharp({ create: { width: 200, height: 100, channels: 3, background: { r: 0, g: 0, b: 0 } } })
      .composite([{ input: { create: { width: 100, height: 100, channels: 3, background: { r: 255, g: 255, b: 255 } } }, left: 100, top: 0 }])
      .jpeg()
      .toBuffer()
    const m = await medyaYukle(yari)
    const doc = (await payload.findByID({ collection: 'media', id: m.id, depth: 0, overrideAccess: true })) as { luminance?: { start?: number; end?: number } }
    // sol bölge ağırlıkla siyah, sağ bölge ağırlıkla beyaz
    expect(doc.luminance?.start).toBeLessThan(0.3)
    expect(doc.luminance?.end).toBeGreaterThan(0.7)
  })

  it('fotoğraf kuralları onayı ve alt metin zorunlu; süs görselinde alt metin boş olabilir', async () => {
    const veri = await gpsliJpeg(400, 300)
    const dosya = (ad: string) => ({ data: veri, mimetype: 'image/jpeg', name: ad, size: veri.length })
    await expect(payload.create({ collection: 'media', data: { alt: 'x', rulesConfirmed: false }, file: dosya('onaysiz.jpg'), ...kullaniciIle(editor) })).rejects.toThrow()
    await expect(payload.create({ collection: 'media', data: { alt: '', rulesConfirmed: true }, file: dosya('altsiz.jpg'), ...kullaniciIle(editor) })).rejects.toThrow()
    await expect(
      payload.create({ collection: 'media', data: { alt: '', decorative: true, rulesConfirmed: true }, file: dosya('suslu.jpg'), ...kullaniciIle(editor) }),
    ).resolves.toBeDefined()
  })

  it('çevirmen görsel yükleyemez; yalnızca kendi dilinde alt metni günceller', async () => {
    const veri = await gpsliJpeg(400, 300)
    await expect(
      payload.create({ collection: 'media', data: { alt: 'x', rulesConfirmed: true }, file: { data: veri, mimetype: 'image/jpeg', name: 'cevirmen.jpg', size: veri.length }, ...kullaniciIle(cevirmen) }),
    ).rejects.toThrow()
    const m = await medyaYukle(veri)
    await expect(payload.update({ collection: 'media', id: m.id, data: { alt: 'English alt text' }, locale: 'en', ...kullaniciIle(cevirmen) })).resolves.toBeDefined()
    const en = (await payload.findByID({ collection: 'media', id: m.id, locale: 'en', fallbackLocale: false, depth: 0, overrideAccess: true })) as { alt?: string }
    expect(en.alt).toBe('English alt text')
    await expect(payload.update({ collection: 'media', id: m.id, data: { alt: 'Kurdî' }, locale: 'ku', ...kullaniciIle(cevirmen) })).rejects.toThrow()
    // dosya değiştiremez
    await expect(
      payload.update({ collection: 'media', id: m.id, data: {}, file: { data: veri, mimetype: 'image/jpeg', name: 'yeni.jpg', size: veri.length }, locale: 'en', ...kullaniciIle(cevirmen) }),
    ).rejects.toThrow()
  })
})

describe('dosya koruması', () => {
  it('paket görselinin dosyası değiştirilemez, çöpe atılamaz ve silinemez', async () => {
    const hero = (await payload.find({ collection: 'media', where: { seedKey: { equals: 'hero-malatya.webp' } }, depth: 0, limit: 1, overrideAccess: true })).docs[0] as { id: number }
    const veri = await sharp({ create: { width: 800, height: 600, channels: 3, background: { r: 1, g: 2, b: 3 } } }).webp().toBuffer()
    await expect(
      payload.update({ collection: 'media', id: hero.id, data: {}, file: { data: veri, mimetype: 'image/webp', name: 'hero-malatya.webp', size: veri.length }, ...kullaniciIle(editor) }),
    ).rejects.toThrow(/paketiyle gelen/)
    await expect(payload.update({ collection: 'media', id: hero.id, data: { deletedAt: new Date().toISOString() }, ...kullaniciIle(editor) })).rejects.toThrow(/paketiyle gelen/)
    await expect(payload.delete({ collection: 'media', id: hero.id, trash: true, overrideAccess: true })).rejects.toThrow(/silinemez/)
  })

  it('sayfalarda kullanılan görselin dosyası değiştirilemez; kullanılmayanınki değiştirilebilir', async () => {
    const veri = await gpsliJpeg(1300, 900)
    const kullanilmayan = await medyaYukle(veri)
    await expect(
      payload.update({ collection: 'media', id: kullanilmayan.id, data: {}, file: { data: veri, mimetype: 'image/jpeg', name: 'yeni-dosya.jpg', size: veri.length }, ...kullaniciIle(editor) }),
    ).resolves.toBeDefined()

    // Görünüm ve düzen'in yayındaki ana gösterim görseli olarak kullanılan medya (yönetici yayınlar)
    const kullanilan = await medyaYukle(await gpsliJpeg(1700, 900))
    const eskiHero = (await payload.findGlobal({ slug: 'appearance', depth: 0, draft: false, overrideAccess: true })) as { hero?: { image?: number } }
    await payload.updateGlobal({ slug: 'appearance', data: { hero: { ...(eskiHero.hero ?? {}), image: kullanilan.id }, _status: 'published' } as never, overrideAccess: true })
    await expect(
      payload.update({ collection: 'media', id: kullanilan.id, data: {}, file: { data: veri, mimetype: 'image/jpeg', name: 'degisen.jpg', size: veri.length }, ...kullaniciIle(editor) }),
    ).rejects.toThrow(/kullanılıyor/)
    // eski haline döndür
    await payload.updateGlobal({ slug: 'appearance', data: { hero: eskiHero.hero, _status: 'published' } as never, overrideAccess: true })
  })
})

describe('görsel ölçü denetimi (alan yayındaki sürüme göre değiştiyse engel)', () => {
  it('çok küçük görsel yeni seçilince yayını engeller; paket görseli engele takılmaz', async () => {
    const kucuk = await medyaYukle(await gpsliJpeg(500, 400))
    const olusan = await payload.create({
      collection: 'announcements',
      data: { title: 'Küçük kapak denemesi', category: 'duyuru', coverImage: kucuk.id } as never,
      draft: true,
      ...kullaniciIle(editor),
    })
    await expect(payload.update({ collection: 'announcements', id: olusan.id, data: { _status: 'published' }, ...kullaniciIle(editor) })).rejects.toThrow()
    try {
      await payload.update({ collection: 'announcements', id: olusan.id, data: { _status: 'published' }, ...kullaniciIle(editor) })
    } catch (hata) {
      const e = hata as { data?: { errors?: { message: string }[] } }
      expect(e.data?.errors?.[0]?.message).toMatch(/çok küçük/)
    }
    // Paket görseli (düşük çözünürlüklü yer tutucu) engele takılmaz
    const paket = (await payload.find({ collection: 'media', where: { seedKey: { equals: 'medrese.webp' } }, depth: 0, limit: 1, overrideAccess: true })).docs[0] as { id: number }
    await payload.update({ collection: 'announcements', id: olusan.id, data: { coverImage: paket.id }, draft: true, ...kullaniciIle(editor) })
    await expect(payload.update({ collection: 'announcements', id: olusan.id, data: { _status: 'published' }, ...kullaniciIle(editor) })).resolves.toBeDefined()
  })
})
