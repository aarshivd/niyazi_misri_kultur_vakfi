import { readFileSync } from 'node:fs'
import path from 'node:path'
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest'
import { GET } from '@/app/api/harita/[medrese]/route'
import { hizSiniriniSifirla } from '@/lib/rate-limit'
import { payloadAl, type Payload } from './yardimci'

// docs/08-entegrasyonlar.md → "2. Haritada aç": /api/harita/<kısa-ad> yönlendirmesi (seed verisi). Route doğrudan çağrılır.
// Kendi deneme medreseleri oluşturulur ve bitince silinir (tohum medreselerine dokunulmaz).

const BAGLAM = { disableRevalidate: true, seed: true }
const ANDROID = 'Mozilla/5.0 (Linux; Android 14; Pixel 8) AppleWebKit/537.36 Chrome/126.0 Mobile Safari/537.36'
const IPHONE = 'Mozilla/5.0 (iPhone; CPU iPhone OS 17_5 like Mac OS X) AppleWebKit/605.1.15 Version/17.5 Mobile/15E148 Safari/604.1'
const IPAD = 'Mozilla/5.0 (iPad; CPU OS 17_5 like Mac OS X) AppleWebKit/605.1.15 Version/17.5 Mobile/15E148 Safari/604.1'

type SeedMedrese = { slug: string; name: { tr: string }; location: { lat: number; lng: number } }
const merkez = (JSON.parse(readFileSync(path.join(process.cwd(), 'seed', 'medreseler.json'), 'utf8')) as { kayitlar: SeedMedrese[] }).kayitlar.find(
  (m) => m.slug === 'merkez',
) as SeedMedrese

type Deneme = { id: number | string; slug: string }
let payload: Payload
const olusturulan: Deneme[] = []
let konumlu: Deneme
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
  // Yayın için zorunlu fotoğraf: tohum medresenin görseli yeniden kullanılır.
  const fotograflar = (tohum?.photos ?? []).map((f) => (typeof f === 'object' ? f.id : f))
  konumlu = await medreseOlustur({ name: 'Harita Deneme Medresesi', location: { lat: 38.5, lng: 38.5 }, photos: fotograflar }, true)
  konumsuz = await medreseOlustur({ name: 'Harita Konumsuz Deneme', photos: fotograflar }, true)
  taslak = await medreseOlustur({ name: 'Harita Taslak Deneme', location: { lat: 38.6, lng: 38.6 } }, false)
  await payload.update({
    collection: 'madrasas',
    id: konumlu.id,
    data: { previousSlugs: [{ slug: 'harita-eski-ad' }], _status: 'published' } as never,
    overrideAccess: true,
    context: BAGLAM,
  })
})

afterAll(async () => {
  for (const d of olusturulan) await payload.delete({ collection: 'madrasas', id: d.id, overrideAccess: true, context: BAGLAM })
})

beforeEach(() => {
  hizSiniriniSifirla()
})

function cagir(slug: string, basliklar: Record<string, string> = {}): Promise<Response> {
  return GET(new Request(`http://localhost/api/harita/${slug}`, { headers: basliklar }), { params: Promise.resolve({ medrese: slug }) })
}

function baslikDenetle(yanit: Response): void {
  expect(yanit.headers.get('cache-control')).toBe('private, no-store')
  expect(yanit.headers.get('x-robots-tag')).toBe('noindex, nofollow')
}

describe('GET /api/harita/<kısa-ad> · yönlendirme', () => {
  it('Android / masaüstü: 302 ile Google Haritalar (tohum koordinatı), gövde boş', async () => {
    const yanit = await cagir('merkez', { 'user-agent': ANDROID })
    expect(yanit.status).toBe(302)
    expect(yanit.headers.get('location')).toBe(`https://www.google.com/maps/search/?api=1&query=${merkez.location.lat}%2C${merkez.location.lng}`)
    expect(await yanit.text()).toBe('')
    baslikDenetle(yanit)
  })

  it('User-Agent yoksa da Google Haritalar', async () => {
    const yanit = await cagir('merkez')
    expect(yanit.status).toBe(302)
    expect(yanit.headers.get('location')).toMatch(/^https:\/\/www\.google\.com\/maps\/search\/\?api=1&query=/)
  })

  it('iPhone ve iPad: Apple Haritalar, ll ve kodlanmış ad', async () => {
    for (const ua of [IPHONE, IPAD]) {
      const yanit = await cagir('merkez', { 'user-agent': ua })
      expect(yanit.status).toBe(302)
      expect(yanit.headers.get('location')).toBe(`https://maps.apple.com/?ll=${merkez.location.lat},${merkez.location.lng}&q=${encodeURIComponent(merkez.name.tr)}`)
      expect(await yanit.text()).toBe('')
      baslikDenetle(yanit)
    }
  })

  it('deneme medresesi de yönlenir (yeni yayımlanmış kayıt)', async () => {
    const yanit = await cagir(konumlu.slug, { 'user-agent': ANDROID })
    expect(yanit.status).toBe(302)
    expect(yanit.headers.get('location')).toBe('https://www.google.com/maps/search/?api=1&query=38.5%2C38.5')
  })
})

describe('GET /api/harita/<kısa-ad> · 404, 308, başlıklar', () => {
  it('bilinmeyen, geçersiz biçimli, taslak ve konumsuz medrese 404; gövde boş, başlıklar yerinde', async () => {
    for (const slug of ['yok-boyle-bir-medrese', 'Buyuk-Harf', 'a_b', '-x', 'x-', 'a'.repeat(200), taslak.slug, konumsuz.slug]) {
      const yanit = await cagir(slug)
      expect(yanit.status, slug).toBe(404)
      expect(await yanit.text(), slug).toBe('')
      baslikDenetle(yanit)
      expect(yanit.headers.get('location'), slug).toBeNull()
    }
  })

  it('taslak medrese yayımlanana kadar 404 olur (taslak okunmaz)', async () => {
    expect(taslak.slug).not.toBe('undefined')
    expect((await cagir(taslak.slug)).status).toBe(404)
  })

  it('eski kısa ad: 308 ile güncel adrese (göreli Location), koordinat yok', async () => {
    const yanit = await cagir('harita-eski-ad')
    expect(yanit.status).toBe(308)
    expect(yanit.headers.get('location')).toBe(`/api/harita/${konumlu.slug}`)
    expect(await yanit.text()).toBe('')
    baslikDenetle(yanit)
  })

  it('konumsuz medresenin eski kısa adı 404 olur (boş yönlendirme zinciri yok)', async () => {
    await payload.update({
      collection: 'madrasas',
      id: konumsuz.id,
      data: { previousSlugs: [{ slug: 'harita-konumsuz-eski' }], _status: 'published' } as never,
      overrideAccess: true,
      context: BAGLAM,
    })
    expect((await cagir('harita-konumsuz-eski')).status).toBe(404)
  })
})

describe('GET /api/harita/<kısa-ad> · hız sınırı', () => {
  it('aynı CF-Connecting-IP ile 20 istek geçer, 21. istek 429 + Retry-After; başka IP etkilenmez', async () => {
    const ip = { 'cf-connecting-ip': '203.0.113.7', 'user-agent': ANDROID }
    for (let i = 0; i < 20; i++) expect((await cagir('merkez', ip)).status, `istek ${i + 1}`).toBe(302)
    const red = await cagir('merkez', ip)
    expect(red.status).toBe(429)
    expect(Number(red.headers.get('retry-after'))).toBeGreaterThanOrEqual(1)
    expect(Number(red.headers.get('retry-after'))).toBeLessThanOrEqual(60)
    expect(await red.text()).toBe('')
    baslikDenetle(red)
    expect(red.headers.get('location')).toBeNull()
    expect((await cagir('merkez', { 'cf-connecting-ip': '203.0.113.8' })).status).toBe(302)
  })

  it('hız sınırı 404 yanıtlarını da sayar (kısa ad taraması zorlaşır)', async () => {
    const ip = { 'cf-connecting-ip': '203.0.113.9' }
    for (let i = 0; i < 20; i++) expect((await cagir(`yok-${i}`, ip)).status).toBe(404)
    expect((await cagir('merkez', ip)).status).toBe(429)
  })
})
