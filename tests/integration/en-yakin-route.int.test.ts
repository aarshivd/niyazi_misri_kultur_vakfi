import { readFileSync } from 'node:fs'
import path from 'node:path'
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest'
import { POST } from '@/app/api/en-yakin/route'
import { haversineKm, kmYuvarla } from '@/lib/mesafe'
import { hizSiniriniSifirla } from '@/lib/rate-limit'
import { payloadAl, type Payload } from './yardimci'

// docs/08-entegrasyonlar.md → "3. Bana en yakın": POST /api/en-yakin (seed verisi). Route doğrudan çağrılır.
// Kendi deneme medreseleri oluşturulur ve bitince silinir (tohum medreselerine dokunulmaz).

const BAGLAM = { disableRevalidate: true, seed: true }

type SeedMedrese = { slug: string; location: { lat: number; lng: number } }
const tohumlar = (JSON.parse(readFileSync(path.join(process.cwd(), 'seed', 'medreseler.json'), 'utf8')) as { kayitlar: SeedMedrese[] }).kayitlar
const MALATYA_MERKEZI = { lat: 38.426, lng: 38.363 }

type Deneme = { id: number | string; slug: string }
let payload: Payload
const olusturulan: Deneme[] = []
let uzak: Deneme
let konumsuz: Deneme
let taslak: Deneme

async function medreseOlustur(veri: Record<string, unknown>, yayinla: boolean): Promise<Deneme> {
  const kayit = await payload.create({
    collection: 'madrasas',
    data: { district: 'battalgazi', neighborhood: 'Deneme', ...veri, ...(yayinla ? { _status: 'published' } : {}) } as never,
    draft: !yayinla,
    overrideAccess: true,
    context: BAGLAM,
  })
  const deneme = { id: kayit.id, slug: String((kayit as { slug?: string }).slug) }
  olusturulan.push(deneme)
  return deneme
}

beforeAll(async () => {
  payload = await payloadAl()
  const tohum = (await payload.find({ collection: 'madrasas', where: { slug: { equals: 'merkez' } }, limit: 1, depth: 0, overrideAccess: true })).docs[0] as
    | { photos?: Array<number | string | { id: number | string }> }
    | undefined
  const fotograflar = (tohum?.photos ?? []).map((f) => (typeof f === 'object' ? f.id : f))
  // İstanbul'da bir deneme medresesi: listede en sonda olmalı.
  uzak = await medreseOlustur({ name: 'Yakın Deneme Uzak Medrese', location: { lat: 41.0082, lng: 28.9784 }, photos: fotograflar }, true)
  konumsuz = await medreseOlustur({ name: 'Yakın Deneme Konumsuz', photos: fotograflar }, true)
  // Malatya merkezine çok yakın ama taslak: listede olmamalı.
  taslak = await medreseOlustur({ name: 'Yakın Deneme Taslak', location: { lat: 38.4261, lng: 38.3631 } }, false)
})

afterAll(async () => {
  for (const d of olusturulan) await payload.delete({ collection: 'madrasas', id: d.id, overrideAccess: true, context: BAGLAM })
})

beforeEach(() => {
  hizSiniriniSifirla()
})

type Sonuc = { slug: string; km: number }

function gonder(govde: unknown, basliklar: Record<string, string> = {}): Promise<Response> {
  return POST(
    new Request('http://localhost/api/en-yakin', {
      method: 'POST',
      headers: { 'content-type': 'application/json', ...basliklar },
      body: typeof govde === 'string' ? govde : JSON.stringify(govde),
    }),
  )
}

function baslikDenetle(yanit: Response): void {
  expect(yanit.headers.get('cache-control')).toBe('private, no-store')
  expect(yanit.headers.get('x-robots-tag')).toBe('noindex, nofollow')
}

describe('POST /api/en-yakin · sonuç', () => {
  it('km sırasıyla [{ slug, km }]: Malatya merkezine yakın noktada Vakıf Merkezi ilk, deneme uzak medrese son', async () => {
    const yanit = await gonder(MALATYA_MERKEZI)
    expect(yanit.status).toBe(200)
    expect(yanit.headers.get('content-type')).toContain('application/json')
    baslikDenetle(yanit)
    const liste = (await yanit.json()) as Sonuc[]
    expect(liste[0]?.slug).toBe('merkez')
    expect(liste.at(-1)?.slug).toBe(uzak.slug)
    expect(liste).toHaveLength(tohumlar.length + 1)
    // Sıra artan, km tam sayı.
    for (let i = 1; i < liste.length; i++) expect((liste[i] as Sonuc).km).toBeGreaterThanOrEqual((liste[i - 1] as Sonuc).km)
    for (const s of liste) expect(Number.isInteger(s.km)).toBe(true)
  })

  it('km değerleri Haversine ile uyumlu; 1 km altı 0', async () => {
    const liste = (await (await gonder(MALATYA_MERKEZI)).json()) as Sonuc[]
    for (const t of tohumlar) {
      expect(liste.find((s) => s.slug === t.slug)?.km, t.slug).toBe(kmYuvarla(haversineKm(MALATYA_MERKEZI, t.location)))
    }
    // Vakıf Merkezi'nin koordinatının kendisinden sorulursa 0 ("1 km'den yakın").
    const tam = (await (await gonder(tohumlar.find((t) => t.slug === 'merkez')?.location)).json()) as Sonuc[]
    expect(tam[0]).toEqual({ slug: 'merkez', km: 0 })
  })

  it('yanıt yalnızca slug ve km anahtarlarını taşır; koordinat yok', async () => {
    const metin = await (await gonder(MALATYA_MERKEZI)).text()
    const liste = JSON.parse(metin) as Array<Record<string, unknown>>
    for (const s of liste) expect(Object.keys(s).sort()).toEqual(['km', 'slug'])
    for (const t of tohumlar) {
      for (const sayi of [t.location.lat, t.location.lng]) {
        for (const n of [5, 4, 3]) expect(metin).not.toContain(sayi.toFixed(n))
      }
    }
    expect(metin).not.toMatch(/"(lat|lng|location|name)"/)
  })

  it('konumsuz ve taslak medrese listede yok', async () => {
    const liste = (await (await gonder(MALATYA_MERKEZI)).json()) as Sonuc[]
    const adlar = liste.map((s) => s.slug)
    expect(adlar).not.toContain(konumsuz.slug)
    expect(adlar).not.toContain(taslak.slug)
    expect(adlar).toContain(uzak.slug)
  })
})

describe('POST /api/en-yakin · girdi doğrulama', () => {
  it('Türkiye kutusu dışı konum 400', async () => {
    for (const konum of [{ lat: 51.5, lng: -0.12 }, { lat: 38.4, lng: 60 }, { lat: 10, lng: 38 }, { lat: 0, lng: 0 }]) {
      const yanit = await gonder(konum)
      expect(yanit.status, JSON.stringify(konum)).toBe(400)
      expect(await yanit.text()).toBe('')
      baslikDenetle(yanit)
    }
  })

  it('bozuk JSON, boş gövde, sayı olmayan ve eksik alan 400', async () => {
    for (const govde of ['{bozuk', '', 'null', '[]', '"metin"', { lat: '38.4', lng: '38.3' }, { lat: 38.4 }, { lng: 38.3 }, {}, { lat: null, lng: null }]) {
      const yanit = await gonder(govde)
      expect(yanit.status, JSON.stringify(govde)).toBe(400)
      baslikDenetle(yanit)
    }
  })

  it('1 KB üstü gövde 413 (içerik uzunluğu bildirilse de bildirilmese de)', async () => {
    const buyuk = JSON.stringify({ lat: 38.4, lng: 38.3, doldur: 'x'.repeat(2000) })
    const yanit = await gonder(buyuk)
    expect(yanit.status).toBe(413)
    baslikDenetle(yanit)
    const akis = new Request('http://localhost/api/en-yakin', {
      method: 'POST',
      body: new ReadableStream({
        start(c) {
          c.enqueue(new TextEncoder().encode(buyuk))
          c.close()
        },
      }),
      duplex: 'half',
    } as RequestInit)
    expect((await POST(akis)).status).toBe(413)
  })
})

describe('POST /api/en-yakin · hız sınırı', () => {
  it('aynı CF-Connecting-IP ile 10 istek geçer, 11. istek 429 + Retry-After; başka IP etkilenmez', async () => {
    const ip = { 'cf-connecting-ip': '198.51.100.7' }
    for (let i = 0; i < 10; i++) expect((await gonder(MALATYA_MERKEZI, ip)).status, `istek ${i + 1}`).toBe(200)
    const red = await gonder(MALATYA_MERKEZI, ip)
    expect(red.status).toBe(429)
    expect(Number(red.headers.get('retry-after'))).toBeGreaterThanOrEqual(1)
    expect(Number(red.headers.get('retry-after'))).toBeLessThanOrEqual(60)
    expect(await red.text()).toBe('')
    baslikDenetle(red)
    expect((await gonder(MALATYA_MERKEZI, { 'cf-connecting-ip': '198.51.100.8' })).status).toBe(200)
  })

  it('geçersiz istekler de sayılır', async () => {
    const ip = { 'cf-connecting-ip': '198.51.100.9' }
    for (let i = 0; i < 10; i++) expect((await gonder('{bozuk', ip)).status).toBe(400)
    expect((await gonder(MALATYA_MERKEZI, ip)).status).toBe(429)
  })
})
