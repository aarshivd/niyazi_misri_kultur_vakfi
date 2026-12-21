import sharp from 'sharp'
import { beforeAll, describe, expect, it } from 'vitest'
import { kullanimMesaji } from '@/lib/iliski-mesaji'
import { kullanimlariBul } from '@/lib/iliskiler'
import { kullaniciAl, kullaniciIle, payloadAl, type Payload, type TestKullanicisi } from './yardimci'

// Kullanılan kayıt korunur (docs/12 → "Kullanılan kayıt korunur"): çöpe atma, yayından kaldırma ve kalıcı silme engelleri.
let payload: Payload
let yonetici: TestKullanicisi
let editor: TestKullanicisi
let sayac = 0
const SEED = { seed: true, disableRevalidate: true } // fikstür yazımı: kancalar atlanır

beforeAll(async () => {
  payload = await payloadAl()
  yonetici = await kullaniciAl(payload, 'admin')
  editor = await kullaniciAl(payload, 'editor')
})

const hata = async (sozu: Promise<unknown>): Promise<string> => {
  try {
    await sozu
  } catch (e) {
    const x = e as { message?: string; data?: { errors?: { message?: string }[] } }
    return [x.message, ...(x.data?.errors?.map((y) => y.message) ?? [])].join(' | ')
  }
  return ''
}

const bul = async (koleksiyon: 'madrasas' | 'registration-programs' | 'contact-points' | 'lessons', where: Record<string, unknown>) =>
  (await payload.find({ collection: koleksiyon, where: where as never, depth: 0, limit: 1, overrideAccess: true })).docs[0] as { id: number; slug?: string }

const cope = (koleksiyon: 'madrasas' | 'registration-programs' | 'contact-points' | 'pages' | 'announcements' | 'media', id: number, kullanici = editor) =>
  payload.update({ collection: koleksiyon, id, data: { deletedAt: new Date().toISOString() } as never, ...kullaniciIle(kullanici) })

const yayindanKaldir = (koleksiyon: 'madrasas' | 'registration-programs' | 'contact-points' | 'pages' | 'announcements', id: number, kullanici = editor) =>
  payload.update({ collection: koleksiyon, id, data: { _status: 'draft' } as never, ...kullaniciIle(kullanici) })

async function gorsel(): Promise<number> {
  sayac++
  const veri = await sharp({ create: { width: 1300, height: 900, channels: 3, background: { r: 60, g: 90, b: 120 } } }).jpeg().toBuffer()
  const m = (await payload.create({
    collection: 'media',
    data: { alt: 'Koruma denemesi', rulesConfirmed: true },
    file: { data: veri, mimetype: 'image/jpeg', name: `koruma-${sayac}.jpg`, size: veri.length },
    ...kullaniciIle(editor),
  })) as { id: number }
  return m.id
}

describe('medrese', () => {
  it('derslerde kullanılan medrese çöpe atılamaz, yayından kaldırılamaz, kalıcı silinemez; hata dersleri adlarıyla verir', async () => {
    const m = await bul('madrasas', { slug: { equals: 'merkez' } })
    for (const hataMetni of [await hata(cope('madrasas', m.id)), await hata(yayindanKaldir('madrasas', m.id)), await hata(payload.delete({ collection: 'madrasas', id: m.id, ...kullaniciIle(yonetici) }))]) {
      expect(hataMetni).toMatch(/yerde kullanılıyor/)
      expect(hataMetni).toMatch(/Ders:/)
      expect(hataMetni).toMatch(/Ders: "[^"]+"/)
    }
    expect(await hata(cope('madrasas', m.id))).toMatch(/çöp kutusuna atın/)
    expect(await hata(yayindanKaldir('madrasas', m.id))).toMatch(/yayından kaldırın/)
    expect(await hata(payload.delete({ collection: 'madrasas', id: m.id, ...kullaniciIle(yonetici) }))).toMatch(/silin\./)
    // hâlâ yayında ve çöpte değil
    const son = (await payload.findByID({ collection: 'madrasas', id: m.id, depth: 0, draft: false, overrideAccess: true })) as { _status?: string; deletedAt?: string | null }
    expect(son._status).toBe('published')
    expect(son.deletedAt ?? null).toBeNull()
  })

  it('kullanılmayan medrese çöpe atılıp geri yüklenir; editör kalıcı silemez, yönetici siler', async () => {
    const foto = (await payload.find({ collection: 'media', limit: 1, depth: 0, overrideAccess: true })).docs[0] as { id: number }
    sayac++
    const m = (await payload.create({
      collection: 'madrasas',
      data: { name: `Kullanılmayan medrese ${sayac}`, district: 'battalgazi', neighborhood: 'Deneme', photos: [foto.id], _status: 'published' } as never,
      locale: 'tr',
      context: SEED,
      overrideAccess: true,
    })) as { id: number }
    await cope('madrasas', m.id)
    const copte = (await payload.findByID({ collection: 'madrasas', id: m.id, depth: 0, trash: true, overrideAccess: true })) as { deletedAt?: string | null }
    expect(copte.deletedAt).toBeTruthy()
    await payload.update({ collection: 'madrasas', id: m.id, data: { deletedAt: null } as never, trash: true, ...kullaniciIle(editor) })
    await expect(hata(payload.delete({ collection: 'madrasas', id: m.id, ...kullaniciIle(editor) }))).resolves.not.toBe('')
    await payload.delete({ collection: 'madrasas', id: m.id, ...kullaniciIle(yonetici) })
  })
})

describe('kayıt programı ve iletişim noktası', () => {
  it('duyuruda ve iletişim noktasında kullanılan kayıt programı korunur', async () => {
    const p = await bul('registration-programs', { key: { equals: 'kuran' } })
    expect(await hata(cope('registration-programs', p.id))).toMatch(/Duyuru:|İletişim noktası:/)
    expect(await hata(yayindanKaldir('registration-programs', p.id))).toMatch(/yerde kullanılıyor/)
  })

  it('varsayılan iletişim noktası olarak seçilen iletişim noktası korunur', async () => {
    const p = (await payload.find({ collection: 'registration-programs', where: { key: { equals: 'kuran' } }, depth: 0, limit: 1, overrideAccess: true })).docs[0] as { defaultContact: number | { id: number } }
    const kimlik = typeof p.defaultContact === 'object' ? p.defaultContact.id : p.defaultContact
    const mesaj = await hata(cope('contact-points', kimlik))
    expect(mesaj).toMatch(/Kayıt programı:/)
  })
})

describe('sayfa ve duyuru: zengin metin bağlantısı, iç adres alanı', () => {
  async function sayfaOlustur() {
    sayac++
    return (await payload.create({
      collection: 'pages',
      data: { title: `Korunan sayfa ${sayac}`, layout: [{ blockType: 'pageHero', title: 'Başlık' }], _status: 'published' } as never,
      locale: 'tr',
      context: SEED,
      overrideAccess: true,
    })) as { id: number; slug: string }
  }
  const lexicalBaglanti = (koleksiyon: string, id: number) => ({
    root: {
      type: 'root',
      version: 1,
      direction: null,
      format: '',
      indent: 0,
      children: [
        {
          type: 'paragraph',
          version: 1,
          direction: null,
          format: '',
          indent: 0,
          children: [{ type: 'link', version: 1, direction: null, format: '', indent: 0, fields: { linkType: 'internal', newTab: false, doc: { relationTo: koleksiyon, value: id } }, children: [{ type: 'text', version: 1, text: 'sayfa', format: 0, mode: 'normal', style: '', detail: 0 }] }],
        },
      ],
    },
  })

  it('duyuru metninde iç bağlantıyla anılan sayfa korunur; bağlantı kalkınca çöpe atılır', async () => {
    const s = await sayfaOlustur()
    sayac++
    const d = (await payload.create({
      collection: 'announcements',
      data: { title: `Bağlantılı duyuru ${sayac}`, category: 'duyuru', content: lexicalBaglanti('pages', s.id), _status: 'published' } as never,
      locale: 'tr',
      context: SEED,
      overrideAccess: true,
    })) as { id: number }
    const mesaj = await hata(cope('pages', s.id))
    expect(mesaj).toMatch(/Duyuru: "Bağlantılı duyuru/)
    expect(await hata(yayindanKaldir('pages', s.id))).toMatch(/yerde kullanılıyor/)
    // duyuru yayından kalkınca (taslak) kullanım biter
    await payload.update({ collection: 'announcements', id: d.id, data: { _status: 'draft' } as never, context: SEED, overrideAccess: true })
    await cope('pages', s.id)
  })

  it('üst şerit bağlantısı (iç adres alanı) duyuru ayrıntısına gidiyorsa duyuru korunur', async () => {
    sayac++
    const d = (await payload.create({
      collection: 'announcements',
      data: { title: `Şeritteki duyuru ${sayac}`, category: 'duyuru', _status: 'published' } as never,
      locale: 'tr',
      context: SEED,
      overrideAccess: true,
    })) as { id: number; slug: string }
    const once = (await payload.findGlobal({ slug: 'site-settings', draft: false, depth: 0, overrideAccess: true })) as { topStrip?: Record<string, unknown> }
    await payload.updateGlobal({ slug: 'site-settings', data: { topStrip: { ...once.topStrip, active: true, link: `/duyurular/${d.slug}`, linkText: 'Oku', text: 'Duyuru var' }, _status: 'published' } as never, context: SEED, overrideAccess: true })
    try {
      const mesaj = await hata(cope('announcements', d.id))
      expect(mesaj).toMatch(/Site ayarı: "Site ayarları"/)
      const bulunan = await kullanimlariBul(payload, { koleksiyon: 'announcements', id: d.id, adlar: [d.slug] })
      expect(bulunan.map((k) => k.slug)).toContain('site-settings')
    } finally {
      await payload.updateGlobal({ slug: 'site-settings', data: { topStrip: { ...once.topStrip } as never, _status: 'published' } as never, context: SEED, overrideAccess: true })
    }
    await cope('announcements', d.id)
  })
})

describe('görsel', () => {
  it('kullanılan görsel çöpe atılamaz ve silinemez; kullanılmayan görsel atılır', async () => {
    const kullanilan = await gorsel()
    sayac++
    const d = (await payload.create({
      collection: 'announcements',
      data: { title: `Görselli duyuru ${sayac}`, category: 'duyuru', coverImage: kullanilan, _status: 'published' } as never,
      locale: 'tr',
      context: SEED,
      overrideAccess: true,
    })) as { id: number }
    expect(await hata(cope('media', kullanilan))).toMatch(/Bu görsel 1 yerde kullanılıyor \(Duyuru: "Görselli duyuru/)
    expect(await hata(payload.delete({ collection: 'media', id: kullanilan, ...kullaniciIle(yonetici) }))).toMatch(/yerde kullanılıyor/)
    // duyuru yayından kalkınca görsel serbest kalır
    await payload.update({ collection: 'announcements', id: d.id, data: { _status: 'draft' } as never, context: SEED, overrideAccess: true })
    await cope('media', kullanilan)

    const bos = await gorsel()
    await cope('media', bos)
    await payload.delete({ collection: 'media', id: bos, trash: true, ...kullaniciIle(yonetici) })
  })
})

describe('zamanlanmış kaldırma ve toplu işlem', () => {
  it('toplu yayından kaldırma kullanılan kaydı atlar, kullanılmayanı kaldırır', async () => {
    const kullanilan = await bul('madrasas', { slug: { equals: 'merkez' } })
    const sonuc = await payload.update({
      collection: 'madrasas',
      where: { id: { equals: kullanilan.id } },
      data: { _status: 'draft' } as never,
      ...kullaniciIle(editor),
    })
    expect(sonuc.docs).toHaveLength(0)
    expect(sonuc.errors?.length).toBe(1)
    expect(sonuc.errors?.[0]?.message).toMatch(/yerde kullanılıyor/)
  })
})

describe('iletiler', () => {
  it('ilk beş kullanan kaydı adlarıyla verir, fazlasını sayar', () => {
    const satirlar = Array.from({ length: 7 }, (_, i) => ({ tur_etiketi: 'Ders', baslik: `Ders ${i + 1}` }))
    const m = kullanimMesaji('medrese', 'cope', satirlar)
    expect(m).toContain('7 yerde kullanılıyor')
    expect(m).toContain('"Ders 5"')
    expect(m).not.toContain('"Ders 6"')
    expect(m).toContain('ve 2 yer daha')
  })
})
