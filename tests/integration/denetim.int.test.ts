import { readFileSync } from 'node:fs'
import { createLocalReq } from 'payload'
import type { CollectionSlug, GlobalSlug } from 'payload'
import { beforeAll, describe, expect, it } from 'vitest'
import { kayitBulgulari } from '@/hooks/denetim-sunucu'
import type { GezginAlan } from '@/lib/denetim/alan-gezgini'
import { kayitKurallari } from '@/lib/denetim/kurallar'
import { kullaniciAl, kullaniciIle, payloadAl, type Payload, type TestKullanicisi } from './yardimci'

let payload: Payload
let editor: TestKullanicisi
let cevirmen: TestKullanicisi
let sayac = 0

beforeAll(async () => {
  payload = await payloadAl()
  editor = await kullaniciAl(payload, 'editor')
  cevirmen = await kullaniciAl(payload, 'translator', ['en', 'ar'])
})

type Duyuru = { id: number; reviewStatus?: string | null; _status?: string }
const duyuruOku = (id: number, taslak = true) =>
  payload.findByID({ collection: 'announcements', id, draft: taslak, depth: 0, locale: 'tr', overrideAccess: true }) as Promise<Duyuru>

async function taslakDuyuru(veri: Record<string, unknown> = {}): Promise<Duyuru> {
  sayac++
  return (await payload.create({
    collection: 'announcements',
    data: { title: `Denetim denemesi numara ${sayac}`, category: 'duyuru', ...veri } as never,
    draft: true,
    locale: 'tr',
    ...kullaniciIle(editor),
  })) as Duyuru
}

const hata = async (sozu: Promise<unknown>): Promise<string> => {
  try {
    await sozu
  } catch (e) {
    const x = e as { data?: { errors?: { message?: string }[] }; message?: string }
    return [x.message, ...(x.data?.errors?.map((y) => y.message) ?? [])].join(' | ')
  }
  return ''
}

const yayinla = (id: number, ek: Record<string, unknown> = {}, dil = 'tr', kullanici = editor) =>
  payload.update({ collection: 'announcements', id, data: { _status: 'published', ...ek } as never, locale: dil as never, ...kullaniciIle(kullanici) })

describe('kayıt tablosu yapılandırmayla eşleşir', () => {
  it('taslaklı her koleksiyon ve tekil kaydın kuralı var', () => {
    const taslakli = (v: unknown) => !!v && typeof v === 'object' && 'drafts' in (v as object) && !!(v as { drafts?: unknown }).drafts
    const koleksiyonlar = payload.config.collections.filter((c) => taslakli(c.versions)).map((c) => c.slug)
    const tekiller = payload.config.globals.filter((g) => taslakli(g.versions)).map((g) => g.slug)
    expect([...koleksiyonlar, ...tekiller].sort()).toEqual(Object.keys(kayitKurallari).sort())
  })
})

describe('reviewStatus', () => {
  it('temiz taslakta temiz, uyarılı taslakta uyarı, engelli taslakta engel yazılır (taslak kaydedilir, yayın reddedilir)', async () => {
    const temiz = await taslakDuyuru()
    expect((await duyuruOku(temiz.id)).reviewStatus).toBe('temiz')

    const uyarili = await taslakDuyuru({ title: 'Ücretsiz kitap dağıtımı, uyarılı taslak' })
    expect((await duyuruOku(uyarili.id)).reviewStatus).toBe('uyari')

    const engelli = await taslakDuyuru({ title: 'Bu ders herkese açık, engelli taslak' })
    expect((await duyuruOku(engelli.id)).reviewStatus).toBe('engel')
    await expect(hata(yayinla(engelli.id))).resolves.toMatch(/herkese açık/)
    expect((await duyuruOku(engelli.id))._status).toBe('draft')
  })

  it('düzeltilince engel temizlenir ve yayın geçer', async () => {
    const d = await taslakDuyuru({ title: 'Bu ders herkese açık, düzeltilecek' })
    await payload.update({ collection: 'announcements', id: d.id, data: { title: 'Güzel bir ders duyurusu' }, draft: true, ...kullaniciIle(editor) })
    expect((await duyuruOku(d.id)).reviewStatus).toBe('temiz')
    await yayinla(d.id)
    expect((await duyuruOku(d.id, false))._status).toBe('published')
  })

  it('başka dildeki engel de kayda yazılır; çevirmen kendi dilinde yazarken bunu göremez ama değeri sistem yazar', async () => {
    const d = await taslakDuyuru()
    await payload.update({ collection: 'announcements', id: d.id, data: { title: 'Open to everyone' }, draft: true, locale: 'en', ...kullaniciIle(cevirmen) })
    expect((await duyuruOku(d.id)).reviewStatus).toBe('engel')
  })

  it('tekil kayıtta da yazılır', async () => {
    await payload.updateGlobal({ slug: 'site-settings', data: { educationTerm: '2026–2027' }, draft: true, ...kullaniciIle(editor) })
    const k = (await payload.findGlobal({ slug: 'site-settings', draft: true, depth: 0, overrideAccess: true })) as { reviewStatus?: string }
    expect(['temiz', 'uyari']).toContain(k.reviewStatus)
  })
})

describe('yayın: içerik kuralı engelleri (beş dil)', () => {
  it('İngilizce taslaktaki kesin ifade Türkçe yayını durdurur ve dili adıyla bildirir', async () => {
    const d = await taslakDuyuru()
    await payload.update({ collection: 'announcements', id: d.id, data: { excerpt: 'Everyone can attend, open to all.' }, draft: true, locale: 'en', ...kullaniciIle(cevirmen) })
    const h = await hata(yayinla(d.id))
    expect(h).toMatch(/English/)
    expect(h).toMatch(/open to all/)
    expect((await duyuruOku(d.id))._status).toBe('draft')
  })

  it('Arapça taslaktaki kesin ifade de durdurur; "yalnızca bu dilde yayınla" yalnızca o dili denetler', async () => {
    const d = await taslakDuyuru()
    await payload.update({ collection: 'announcements', id: d.id, data: { excerpt: 'مفتوح للجميع' }, draft: true, locale: 'ar', ...kullaniciIle(cevirmen) })
    await expect(hata(yayinla(d.id))).resolves.toMatch(/العربية/)
    await payload.update({ collection: 'announcements', id: d.id, data: { _status: 'published' }, locale: 'tr', publishSpecificLocale: 'tr', ...kullaniciIle(editor) } as never)
    expect((await duyuruOku(d.id, false))._status).toBe('published')
  })

  it('metne yazılmış koordinat çifti yayını durdurur, değer iletiye yazılmaz', async () => {
    const d = await taslakDuyuru({ excerpt: 'Konum: 38.42597, 38.36257 adresinde' })
    const h = await hata(yayinla(d.id))
    expect(h).toMatch(/koordinat/i)
    expect(h).not.toContain('38.42597')
  })

  it('zengin metne yazılmış harita bağlantısı yayını durdurur', async () => {
    const icerik = {
      root: {
        type: 'root',
        version: 1,
        direction: null,
        format: '',
        indent: 0,
        children: [{ type: 'paragraph', version: 1, direction: null, format: '', indent: 0, children: [{ type: 'text', version: 1, text: 'Bkz. https://maps.app.goo.gl/abc123', format: 0, mode: 'normal', style: '', detail: 0 }] }],
      },
    }
    const d = await taslakDuyuru({ content: icerik })
    await expect(hata(yayinla(d.id))).resolves.toMatch(/harita bağlantısı/)
  })

  it('bağlamsal ifade (ücretsiz) yayını durdurmaz, uyarıdır', async () => {
    const d = await taslakDuyuru({ title: 'Ücretsiz kitap dağıtımı, yayınlanan' })
    await yayinla(d.id)
    const son = await duyuruOku(d.id, false)
    expect(son._status).toBe('published')
    expect(son.reviewStatus).toBe('uyari')
  })

  it('kayda özel kural: açık kayıt programı tarihsiz yayınlanamaz', async () => {
    const program = (await payload.find({ collection: 'registration-programs', where: { key: { equals: 'lise' } }, depth: 0, limit: 1, overrideAccess: true })).docs[0] as { id: number }
    await payload.update({ collection: 'registration-programs', id: program.id, data: { deadline: null }, draft: true, ...kullaniciIle(editor) } as never)
    const h = await hata(payload.update({ collection: 'registration-programs', id: program.id, data: { status: 'open', _status: 'published' } as never, ...kullaniciIle(editor) }))
    expect(h).toMatch(/son başvuru tarihi/)
  })
})

describe('yayındaki seed kayıtları kuralları geçer', () => {
  const KOLEKSIYONLAR: CollectionSlug[] = [
    'announcements',
    'lessons',
    'calendar-notes',
    'madrasas',
    'registration-programs',
    'contact-points',
    'works',
    'daily-quotes',
    'board-members',
  ]
  const TEKILLER: GlobalSlug[] = ['site-settings', 'admin-settings', 'appearance', 'about-page', 'risale-page']

  // Seed dosyasındaki kayıt kimlikleri (başka testlerin yayınladığı kayıtlar sayılmaz).
  const seedKimlikleri = (dosya: string): Set<string> => {
    const j = JSON.parse(readFileSync(`seed/${dosya}`, 'utf8')) as { kayitlar: Record<string, unknown>[] }
    return new Set(j.kayitlar.map((k) => String(k.slug ?? k.key ?? k.seedKey)))
  }
  const SEED_DOSYALARI: Partial<Record<CollectionSlug, string>> = {
    announcements: 'duyurular.json',
    lessons: 'dersler.json',
    'calendar-notes': 'takvim-notlari.json',
    madrasas: 'medreseler.json',
    'registration-programs': 'kayit-programlari.json',
    'contact-points': 'iletisim-noktalari.json',
    works: 'eser-tanitimlari.json',
    'daily-quotes': 'gunun-sozleri.json',
    'board-members': 'yonetim-kurulu.json',
  }

  it('hiçbir yayındaki seed kaydında engel yok (örnek sayfa taslaktır, hariç)', async () => {
    const req = await createLocalReq({}, payload)
    const engeller: string[] = []
    let denetlenen = 0

    for (const koleksiyon of KOLEKSIYONLAR) {
      const alanlar = payload.collections[koleksiyon].config.fields as unknown as GezginAlan[]
      const liste = await payload.find({ collection: koleksiyon, where: { _status: { equals: 'published' } } as never, depth: 0, pagination: false, locale: 'tr', fallbackLocale: false, overrideAccess: true })
      const kimlikler = seedKimlikleri(SEED_DOSYALARI[koleksiyon] as string)
      for (const doc of liste.docs as unknown as Record<string, unknown>[]) {
        if (!kimlikler.has(String(doc.slug ?? doc.key ?? doc.seedKey))) continue
        denetlenen++
        const yayindaki = (await payload.findByID({ collection: koleksiyon, id: doc.id as number, draft: false, depth: 0, locale: 'all', fallbackLocale: false, overrideAccess: true })) as unknown as Record<string, unknown>
        const bulgular = await kayitBulgulari({
          req,
          hedef: { tur: 'koleksiyon', slug: koleksiyon, id: doc.id as number },
          alanlar,
          veri: doc,
          birlesikVeri: doc,
          yayindaki,
          dil: 'tr',
          digerDiller: true,
        })
        for (const b of bulgular.filter((x) => x.seviye === 'engel')) engeller.push(`${koleksiyon}:${String(doc.slug ?? doc.key ?? doc.id)} → ${b.kod} ${b.alan ?? ''} ${b.mesaj}`)
      }
    }
    for (const slug of TEKILLER) {
      const alanlar = payload.globals.config.find((g) => g.slug === slug)?.fields as unknown as GezginAlan[]
      const doc = (await payload.findGlobal({ slug, draft: false, depth: 0, locale: 'tr', fallbackLocale: false, overrideAccess: true })) as unknown as Record<string, unknown>
      const yayindaki = (await payload.findGlobal({ slug, draft: false, depth: 0, locale: 'all', fallbackLocale: false, overrideAccess: true })) as unknown as Record<string, unknown>
      const bulgular = await kayitBulgulari({ req, hedef: { tur: 'tekil', slug }, alanlar, veri: doc, birlesikVeri: doc, yayindaki, dil: 'tr', digerDiller: true })
      for (const b of bulgular.filter((x) => x.seviye === 'engel')) engeller.push(`${slug} → ${b.kod} ${b.alan ?? ''} ${b.mesaj}`)
    }
    // Hiçbir kayıt denetlenmeden "temiz" sayılmasın: seed 10 duyuru, 16 ders, 7 medrese… yükler.
    expect(denetlenen).toBeGreaterThan(40)
    expect(engeller).toEqual([])
  })
})

describe('medya: alt metin ve fotoğraf sahibi içerik kuralından geçer', () => {
  async function gorsel(alt: string, credit?: string, kullanici: TestKullanicisi = editor, dil: 'tr' | 'en' = 'tr') {
    const sharp = (await import('sharp')).default
    const veri = await sharp({ create: { width: 900, height: 600, channels: 3, background: { r: 90, g: 120, b: 150 } } }).jpeg().toBuffer()
    sayac++
    return payload.create({
      collection: 'media',
      data: { alt, rulesConfirmed: true, ...(credit ? { credit } : {}) },
      file: { data: veri, mimetype: 'image/jpeg', name: `denetim-medya-${sayac}.jpg`, size: veri.length },
      locale: dil,
      ...kullaniciIle(kullanici),
    }) as Promise<{ id: number }>
  }

  it('kesin ifade içeren alt metin ve fotoğraf sahibi reddedilir; temiz değer kaydedilir', async () => {
    await expect(hata(gorsel('Herkese açık ders salonu'))).resolves.toMatch(/Alt metin: "herkese açık" ifadesi kullanılamaz/)
    await expect(hata(gorsel('Ders salonu', 'Erkekler için fotoğraf'))).resolves.toMatch(/Fotoğraf sahibi/)
    const m = await gorsel('Ders salonunda oturan öğrenciler', 'Vakıf arşivi')
    expect(m.id).toBeGreaterThan(0)
  })

  it('çevirmenin kendi dilindeki alt metni de denetlenir (medya taslaksızdır, değişiklik hemen yayına girer)', async () => {
    const m = await gorsel('Ders salonu')
    await expect(
      hata(payload.update({ collection: 'media', id: m.id, data: { alt: 'Open to everyone' }, locale: 'en', ...kullaniciIle(cevirmen) })),
    ).resolves.toMatch(/open to everyone/)
    await payload.update({ collection: 'media', id: m.id, data: { alt: 'Classroom with students' }, locale: 'en', ...kullaniciIle(cevirmen) })
  })
})
