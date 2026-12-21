import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest'
import { GET } from '@/app/api/ara/route'
import { hizSiniriniSifirla } from '@/lib/rate-limit'
import { payloadAl, type Payload } from './yardimci'

// docs/08-entegrasyonlar.md → "10. Site içi arama": GET /api/ara (seed verisi + kendi deneme kayıtları). Route doğrudan çağrılır.
// Deneme kayıtlarının adları "Arabulgu" ile başlar; tohum verisiyle karışmaz. Bitince hepsi silinir.

const BAGLAM = { disableRevalidate: true, seed: true }

type Sonuc = {
  tur: string
  baslik: { text: string; lang: string }
  alt: { text: string; lang: string } | null
  href: string
}
type Yanit = {
  status: number
  headers: Headers
  govde: { sonuclar: Sonuc[] } | null
  metin: string
}

let payload: Payload
const olusturulan: {
  koleksiyon: 'announcements' | 'lessons' | 'madrasas' | 'pages'
  id: number | string
}[] = []

async function ara(q: string, dil = 'tr', ek: Record<string, string> = {}): Promise<Yanit> {
  const adres = `http://localhost/api/ara?q=${encodeURIComponent(q)}&dil=${dil}`
  const yanit = await GET(new Request(adres, { headers: ek }))
  const metin = await yanit.text()
  return {
    status: yanit.status,
    headers: yanit.headers,
    metin,
    govde: metin ? (JSON.parse(metin) as { sonuclar: Sonuc[] }) : null,
  }
}

const sonuclar = async (q: string, dil = 'tr') => (await ara(q, dil)).govde?.sonuclar ?? []
const basliklar = async (q: string, dil = 'tr') =>
  (await sonuclar(q, dil)).map((s) => s.baslik.text)

async function olustur(
  koleksiyon: 'announcements' | 'lessons' | 'madrasas' | 'pages',
  veri: Record<string, unknown>,
  yayinla: boolean,
) {
  const kayit = await payload.create({
    collection: koleksiyon,
    data: { ...veri, ...(yayinla ? { _status: 'published' } : {}) } as never,
    draft: !yayinla,
    locale: 'tr',
    overrideAccess: true,
    context: BAGLAM,
  })
  olusturulan.push({ koleksiyon, id: kayit.id })
  return kayit as unknown as { id: number | string; slug: string }
}

const duyuru = (title: string, yayinla: boolean, ek: Record<string, unknown> = {}) =>
  olustur('announcements', { title, category: 'duyuru', ...ek }, yayinla)

const sayfaBlogu = (baslik: string) => ({
  blockType: 'pageHero',
  title: baslik,
  background: 'pattern',
})

let yayindaki: { id: number | string; slug: string }
let cevrilmemis: { id: number | string; slug: string }

beforeAll(async () => {
  payload = await payloadAl()
  yayindaki = await duyuru('Arabulgu Işıldak Duyurusu', true, { excerpt: 'Arabulgu özet metni' })
  await payload.update({
    collection: 'announcements',
    id: yayindaki.id,
    data: { title: 'Arabulgu Lantern Notice' } as never,
    locale: 'en',
    overrideAccess: true,
    context: BAGLAM,
  })
  cevrilmemis = await duyuru('Arabulgu Çevrilmemiş Duyuru', true)
  await duyuru('Arabulgu Taslakduyuru', false)

  // Yayımlı kaydın yeni taslağı: yayındaki hâl aranır, taslak başlık çıkmaz.
  const degisen = await duyuru('Arabulgu Yayindaki Baslik', true)
  await payload.update({
    collection: 'announcements',
    id: degisen.id,
    data: { title: 'Arabulgu Hayalet Baslik' } as never,
    draft: true,
    locale: 'tr',
    overrideAccess: true,
    context: BAGLAM,
  })

  // Çöp kutusundaki kayıt.
  const cop = await duyuru('Arabulgu Copkutusu', true)
  await payload.delete({
    collection: 'announcements',
    id: cop.id,
    trash: true,
    overrideAccess: true,
    context: BAGLAM,
  })

  await olustur(
    'lessons',
    {
      title: 'Arabulgu Aktifders',
      type: 'mahalle',
      period: 'haftalik',
      day: 'sal',
      time: '19.30',
      active: true,
    },
    true,
  )
  await olustur(
    'lessons',
    {
      title: 'Arabulgu Pasifders',
      type: 'mahalle',
      period: 'haftalik',
      day: 'sal',
      time: '19.30',
      active: false,
    },
    true,
  )

  await olustur(
    'pages',
    {
      title: 'Arabulgu Yaz Sayfasi',
      slug: 'arabulgu-yaz-sayfasi',
      layout: [sayfaBlogu('Arabulgu Yaz Sayfasi')],
    },
    true,
  )
  await olustur(
    'pages',
    {
      title: 'Arabulgu Taslaksayfa',
      slug: 'arabulgu-taslaksayfa',
      layout: [sayfaBlogu('Arabulgu Taslaksayfa')],
    },
    false,
  )

  // Yer tutucu mahalleli, konumlu medrese: konum yanıta girmemeli, "[Mahalle]" aranmamalı.
  const tohum = (
    await payload.find({
      collection: 'madrasas',
      where: { slug: { equals: 'merkez' } },
      limit: 1,
      depth: 0,
      overrideAccess: true,
    })
  ).docs[0] as { photos?: Array<number | string | { id: number | string }> } | undefined
  const fotograflar = (tohum?.photos ?? []).map((f) => (typeof f === 'object' ? f.id : f))
  await olustur(
    'madrasas',
    {
      name: 'Arabulgu Medresesi',
      district: 'battalgazi',
      neighborhood: '[Mahalle]',
      location: { lat: 38.43217, lng: 38.35671 },
      photos: fotograflar,
    },
    true,
  )
})

afterAll(async () => {
  for (const { koleksiyon, id } of olusturulan) {
    // Çöpteki kayıt için ikinci çağrı kalıcı silmedir.
    await payload
      .delete({ collection: koleksiyon, id, trash: true, overrideAccess: true, context: BAGLAM })
      .catch(() => null)
    await payload
      .delete({ collection: koleksiyon, id, trash: true, overrideAccess: true, context: BAGLAM })
      .catch(() => null)
  }
})

beforeEach(() => {
  hizSiniriniSifirla()
})

describe('Türkçe karaktersiz ve büyük/küçük harf duyarsız arama', () => {
  it('"kuran", "Kur\'an" ve "KURAN" aynı sonucu verir; ders, duyuru ve medrese çıkar', async () => {
    const a = await sonuclar('kuran')
    expect(a.length).toBeGreaterThan(0)
    expect(await sonuclar("Kur'an")).toEqual(a)
    expect(await sonuclar('KURAN')).toEqual(a)
    expect(new Set(a.map((s) => s.tur))).toEqual(new Set(['duyuru', 'ders', 'medrese']))
  })

  it('"darende" duyuru ve medrese bulur; "sozler" eser ve ders; "lemalar" eser', async () => {
    expect(new Set((await sonuclar('darende')).map((s) => s.tur))).toEqual(
      new Set(['ders', 'duyuru', 'medrese']),
    )
    expect((await sonuclar('sozler')).map((s) => s.tur)).toEqual(
      expect.arrayContaining(['eser', 'ders']),
    )
    expect((await sonuclar('lemalar')).map((s) => s.tur)).toContain('eser')
  })

  it('"isildak" fikstürdeki "Işıldak" başlığını bulur', async () => {
    expect(await basliklar('isildak')).toContain('Arabulgu Işıldak Duyurusu')
  })

  it('tür başına en çok 5 sonuç (iki karakterlik geniş sorgu)', async () => {
    const sayim = new Map<string, number>()
    for (const s of await sonuclar('ar')) sayim.set(s.tur, (sayim.get(s.tur) ?? 0) + 1)
    expect(sayim.size).toBeGreaterThan(0)
    for (const adet of sayim.values()) expect(adet).toBeLessThanOrEqual(5)
  })
})

describe('yalnızca yayımlanmış ve aktif kayıtlar', () => {
  it('yayımlı kayıt çıkar; taslak, çöp ve pasif ders çıkmaz', async () => {
    const hepsi = await basliklar('arabulgu')
    expect(hepsi).toEqual(
      expect.arrayContaining([
        'Arabulgu Çevrilmemiş Duyuru',
        'Arabulgu Aktifders',
        'Arabulgu Yaz Sayfasi',
        'Arabulgu Medresesi',
      ]),
    )
    expect(hepsi).not.toContain('Arabulgu Taslakduyuru')
    expect(hepsi).not.toContain('Arabulgu Copkutusu')
    expect(hepsi).not.toContain('Arabulgu Pasifders')
    expect(hepsi).not.toContain('Arabulgu Taslaksayfa')
  })

  it('yayımlı sayfa "sayfa" türüyle ve kısa adıyla çıkar; seed taslağı (ornek-yaz-okulu) çıkmaz', async () => {
    const sayfalar = (await sonuclar('arabulgu')).filter((s) => s.tur === 'sayfa')
    expect(sayfalar.map((s) => s.href)).toEqual(['/arabulgu-yaz-sayfasi'])
    expect((await sonuclar('ornek yaz okulu')).filter((s) => s.tur === 'sayfa')).toEqual([])
  })

  it('yayımlı kaydın yeni taslak başlığı aranmaz; yayındaki başlık aranır', async () => {
    expect(await basliklar('hayalet')).toEqual([])
    expect(await basliklar('arabulgu yayindaki')).toContain('Arabulgu Yayindaki Baslik')
  })

  it('bağlantılar dil öneksizdir', async () => {
    const s = await sonuclar('arabulgu')
    expect(s.find((x) => x.baslik.text === 'Arabulgu Çevrilmemiş Duyuru')!.href).toBe(
      `/duyurular/${cevrilmemis.slug}`,
    )
    expect(s.find((x) => x.tur === 'medrese')!.href).toMatch(
      /^\/medreseler\?medrese=arabulgu-medresesi/,
    )
    expect(s.find((x) => x.tur === 'ders')!.href).toMatch(/^\/programlar\?ders=arabulgu-aktifders/)
    for (const x of s) expect(x.href).not.toMatch(/^\/(tr|en|ar|ku|zza)(\/|$)/)
  })
})

describe('dil davranışı', () => {
  it('dil=en: çevirisi olmayan kayıt Türkçe metinle bulunur ve başlık lang="tr" gelir', async () => {
    const s = (await sonuclar('cevrilmemis', 'en')).find((x) => x.tur === 'duyuru')
    expect(s?.baslik).toEqual({ text: 'Arabulgu Çevrilmemiş Duyuru', lang: 'tr' })
  })

  it('dil=en: İngilizce metin ve Türkçe metin aynı kaydı bulur, başlık İngilizce gelir', async () => {
    for (const q of ['lantern', 'isildak']) {
      const s = (await sonuclar(q, 'en')).find((x) => x.href === `/duyurular/${yayindaki.slug}`)
      expect(s?.baslik, q).toEqual({ text: 'Arabulgu Lantern Notice', lang: 'en' })
    }
  })

  it('dil=ar: başka dilin (en) metni bulunmaz, Türkçe metin bulunur', async () => {
    expect(await sonuclar('lantern', 'ar')).toEqual([])
    expect((await sonuclar('isildak', 'ar')).map((x) => x.href)).toContain(
      `/duyurular/${yayindaki.slug}`,
    )
  })

  it('dil=tr: İngilizce metin aranmaz', async () => {
    expect(await sonuclar('lantern', 'tr')).toEqual([])
  })

  it('geçersiz veya eksik dil ve 100 karakterden uzun sorgu 400', async () => {
    expect((await ara('kuran', 'xx')).status).toBe(400)
    expect((await GET(new Request('http://localhost/api/ara?q=kuran'))).status).toBe(400)
    expect((await ara('a'.repeat(101))).status).toBe(400)
    expect((await ara('a'.repeat(100))).status).toBe(200)
  })
})

describe('sorgu güvenliği', () => {
  it('normalleşince 2 karakterden kısa kalan sorgu boş 200 döner', async () => {
    for (const q of ['', 'a', "'a", '%', '_', '%%', '%_%', '\\', ' ']) {
      const y = await ara(q)
      expect(y.status, JSON.stringify(q)).toBe(200)
      expect(y.govde?.sonuclar, JSON.stringify(q)).toEqual([])
    }
  })

  it('joker karakterler sorguyu genişletmez: "a%b" ile "a b" aynı sonucu verir (iki tek harfli kelime → boş)', async () => {
    // "a%b" normalleşirken boşluğa döner ve DB'ye "%" hiç ulaşmaz; "a b" iki tek harfli kelime olduğundan aranmaz.
    expect(await sonuclar('a%b')).toEqual(await sonuclar('a b'))
    expect(await sonuclar('a%b')).toEqual([])
    expect(await sonuclar('%%')).toEqual([])
    // Geçerli bir kelime ile joker: "kur%an" → "kur an" (iki kelime, ikisi de geçmeli) ve "kuran" sonuçlarını genişletmez.
    const geniş = await sonuclar('kur%an')
    const dar = await sonuclar('kuran')
    expect(geniş.length).toBeLessThanOrEqual(dar.length + 0)
  })

  it('en az bir kelimesi 2 karakter olmayan sorgu veritabanına gitmez: "a b", "a b c" boş 200', async () => {
    for (const q of ['a b', 'a b c', 'x y']) {
      const y = await ara(q)
      expect(y.status, q).toBe(200)
      expect(y.govde?.sonuclar, q).toEqual([])
    }
  })
})

describe('yer tutucu ve konum gizliliği', () => {
  it('"[Mahalle]" aranmaz: "mahalle" yalnızca gerçekten "Mahalle dersi" yazan medreseleri getirir', async () => {
    // Tohumda mahallesi yer tutucu olan her medrese eşleşseydi hepsi (ve fikstür) gelirdi.
    const eslesen = (await sonuclar('mahalle')).filter((s) => s.tur === 'medrese')
    expect(eslesen.map((s) => s.baslik.text)).not.toContain('Arabulgu Medresesi')
    const yayimli = await payload.find({
      collection: 'madrasas',
      where: { _status: { equals: 'published' } },
      limit: 0,
      depth: 0,
      overrideAccess: true,
    })
    expect(eslesen.length).toBeLessThan(yayimli.totalDocs - 1)
  })

  it('medrese sonucunun alt satırında yer tutucu yok, ilçe adı var', async () => {
    const s = (await sonuclar('arabulgu')).find((x) => x.tur === 'medrese')!
    expect(s.alt?.text).toBe('Battalgazi')
    expect(s.alt?.text).not.toContain('[')
  })

  it('yanıt gövdesinde konum alanı ve koordinat yok', async () => {
    for (const q of ['arabulgu', 'kuran', 'darende', 'medrese']) {
      const { metin } = await ara(q)
      expect(metin, q).not.toMatch(/"(location|lat|lng|latitude|longitude|phone|whatsapp)"/)
      expect(metin, q).not.toContain('38.43217')
      expect(metin, q).not.toContain('38.35671')
    }
  })

  it('sonuç nesneleri yalnızca izin listesindeki anahtarları taşır', async () => {
    for (const s of await sonuclar('arabulgu'))
      expect(Object.keys(s).sort()).toEqual(['alt', 'baslik', 'href', 'tur'])
  })
})

describe('başlıklar ve hız sınırı', () => {
  it('200, 400 ve 429 yanıtları önbelleğe alınmaz ve indekslenmez', async () => {
    const ip = { 'cf-connecting-ip': '198.51.100.31' }
    const ok = await ara('kuran', 'tr', ip)
    const kotu = await ara('kuran', 'xx', ip)
    for (const y of [ok, kotu]) {
      expect(y.headers.get('cache-control')).toBe('private, no-store')
      expect(y.headers.get('x-robots-tag')).toBe('noindex, nofollow')
    }
    for (let i = 0; i < 28; i++) await ara('kuran', 'tr', ip)
    const red = await ara('kuran', 'tr', ip)
    expect(red.status).toBe(429)
    expect(Number(red.headers.get('retry-after'))).toBeGreaterThan(0)
    expect(red.headers.get('cache-control')).toBe('private, no-store')
    expect(red.headers.get('x-robots-tag')).toBe('noindex, nofollow')
  })

  it('aynı IP ile 30 istek geçer, 31. istek 429; başka IP etkilenmez', async () => {
    const ip = { 'cf-connecting-ip': '198.51.100.32' }
    for (let i = 0; i < 30; i++) expect((await ara('kuran', 'tr', ip)).status).toBe(200)
    expect((await ara('kuran', 'tr', ip)).status).toBe(429)
    expect((await ara('kuran', 'tr', { 'cf-connecting-ip': '198.51.100.33' })).status).toBe(200)
  })
})

describe('tohum verisinde arama metni', () => {
  it('yayımlı her tohum kaydında searchText.tr dolu', async () => {
    for (const koleksiyon of ['announcements', 'lessons', 'madrasas', 'works'] as const) {
      const belgeler = await payload.find({
        collection: koleksiyon,
        where: { _status: { equals: 'published' } },
        locale: 'tr',
        depth: 0,
        pagination: false,
        overrideAccess: true,
      })
      for (const b of belgeler.docs as unknown as { id: number | string; searchText?: string }[]) {
        expect(
          typeof b.searchText === 'string' && b.searchText !== '',
          `${koleksiyon}#${b.id}`,
        ).toBe(true)
      }
    }
  })
})
