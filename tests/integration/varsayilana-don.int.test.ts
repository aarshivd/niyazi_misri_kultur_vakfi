import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest'
import { ARAYUZ_ANAHTARLARI } from '@/lib/arayuz-anahtarlari'
import { GORUNUM_VARSAYILANI } from '@/lib/varsayilanlar'
import { gorunumTaslakVerisi, varsayilanGorselAdlari } from '@/payload/varsayilana-don'
import { kullaniciAl, payloadAl, type Payload, type TestKullanicisi } from './yardimci'

// `POST /api/panel/varsayilana-don` (docs/12 → "Geri alma"): Görünüm ve düzen paket varsayılanına TASLAK olarak döner (yayındaki site değişmez),
// yalnızca yönetici çağırabilir, ana sayfa bölüm sırası ayrıca sıfırlanabilir, arayüz metni çöp kutusuna gider, eksik paket görseli `public/varsayilan/`'dan yüklenir.
vi.mock('next/cache', () => ({ revalidatePath: vi.fn() }))

let payload: Payload
let yonetici: TestKullanicisi
let editor: TestKullanicisi
let cevirmen: TestKullanicisi

const BAGLAM = { seed: true, disableRevalidate: true } as const

async function don(hedef: Record<string, unknown>, kullanici: TestKullanicisi | null): Promise<Response> {
  const { POST } = await import('@/app/(payload)/api/[...slug]/route')
  const baslik: Record<string, string> = { 'Content-Type': 'application/json' }
  if (kullanici) {
    const { token } = await payload.login({ collection: 'users', data: { email: kullanici.email, password: 'Deneme-12345' } })
    baslik.Authorization = `JWT ${token}`
  }
  return POST(new Request('http://localhost:3000/api/panel/varsayilana-don', { method: 'POST', headers: baslik, body: JSON.stringify(hedef) }), {
    params: Promise.resolve({ slug: ['panel', 'varsayilana-don'] }),
  })
}

async function paketKimlikleri(): Promise<Map<string, number | string>> {
  const harita = new Map<string, number | string>()
  for (const ad of varsayilanGorselAdlari()) {
    const m = (
      await payload.find({ collection: 'media', where: { and: [{ packageDefault: { equals: true } }, { seedKey: { equals: ad } }] }, limit: 1, depth: 0, overrideAccess: true })
    ).docs[0]
    if (m) harita.set(ad, m.id)
  }
  return harita
}

// Yayındaki görünümü paket varsayılanına geri koyar (testlerin birbirini ve diğer dosyaları bozmaması için).
async function varsayilaniYayinla(): Promise<void> {
  const harita = await paketKimlikleri()
  await payload.updateGlobal({
    slug: 'appearance',
    data: { ...gorunumTaslakVerisi((d) => harita.get(d) as number), _status: 'published' } as never,
    locale: 'tr',
    overrideAccess: true,
    context: BAGLAM,
  })
}

async function degistirVeYayinla(): Promise<void> {
  await payload.updateGlobal({
    slug: 'appearance',
    data: {
      theme: 'lacivert',
      heroTone: 'mavisaat',
      hero: { position: 'odak', overlay: 80 },
      homeSections: [
        { section: 'vecize', visible: true },
        { section: 'risale', visible: true },
        { section: 'kayit', visible: true },
        { section: 'dersler', visible: true },
        { section: 'hizmetler', visible: true },
        { section: 'medreseler', visible: true },
        { section: 'akis', visible: false },
      ],
      _status: 'published',
    } as never,
    locale: 'tr',
    overrideAccess: true,
    context: BAGLAM,
  })
}

type GorunumOzeti = {
  theme: string
  heroTone: string
  logo: unknown
  appIcon: unknown
  shareImage: unknown
  hero: { image: unknown; position: string; overlay: number }
  pageImages: Record<string, { image: unknown; position: string }>
  homeSections: { section: string; visible: boolean }[]
  footerLinks: { about: { href: string }[]; programs: { href: string }[] }
}

const kimlik = (d: unknown): string => String(typeof d === 'object' && d !== null ? (d as { id: unknown }).id : d)

beforeAll(async () => {
  payload = await payloadAl()
  yonetici = await kullaniciAl(payload, 'admin')
  editor = await kullaniciAl(payload, 'editor')
  cevirmen = await kullaniciAl(payload, 'translator', ['en', 'ar'])
  await varsayilaniYayinla()
})

afterAll(async () => {
  await varsayilaniYayinla()
})

describe('POST /api/panel/varsayilana-don · yetki ve girdi', () => {
  it('girişsiz 401; editör ve çevirmen 403; geçersiz gövde 400', async () => {
    expect((await don({ hedef: 'appearance' }, null)).status).toBe(401)
    expect((await don({ hedef: 'appearance' }, editor)).status).toBe(403)
    expect((await don({ hedef: 'appearance' }, cevirmen)).status).toBe(403)
    expect((await don({ hedef: 'users' }, yonetici)).status).toBe(400)
    expect((await don({ hedef: 'appearance', fazla: 1 }, yonetici)).status).toBe(400)
    expect((await don({ hedef: 'ui-texts' }, yonetici)).status).toBe(400)
    expect((await don({ hedef: 'ui-texts', id: '../x' }, yonetici)).status).toBe(400)
  })

  it('yanıt önbelleğe alınmaz', async () => {
    const y = await don({ hedef: 'appearance.homeSections' }, yonetici)
    expect(y.headers.get('cache-control')).toBe('no-store')
  })
})

describe('POST /api/panel/varsayilana-don · görünüm', () => {
  it('varsayılan TASLAK olarak yazılır; yayındaki site değişmez', async () => {
    await degistirVeYayinla()
    const yanit = await don({ hedef: 'appearance' }, yonetici)
    expect(yanit.status).toBe(200)

    const yayinda = (await payload.findGlobal({ slug: 'appearance', draft: false, depth: 0, locale: 'tr', overrideAccess: true })) as GorunumOzeti
    expect(yayinda.theme).toBe('lacivert')
    expect(yayinda.heroTone).toBe('mavisaat')
    expect(yayinda.hero.overlay).toBe(80)
    expect(yayinda.homeSections[0]?.section).toBe('vecize')

    const taslak = (await payload.findGlobal({ slug: 'appearance', draft: true, depth: 0, locale: 'tr', overrideAccess: true })) as GorunumOzeti
    const paket = await paketKimlikleri()
    expect(taslak.theme).toBe(GORUNUM_VARSAYILANI.theme)
    expect(taslak.heroTone).toBe(GORUNUM_VARSAYILANI.heroTone)
    expect(taslak.hero.overlay).toBe(GORUNUM_VARSAYILANI.hero.overlay)
    expect(taslak.hero.position).toBe('tasarim')
    expect(kimlik(taslak.hero.image)).toBe(String(paket.get(GORUNUM_VARSAYILANI.hero.image)))
    expect(kimlik(taslak.logo)).toBe(String(paket.get(GORUNUM_VARSAYILANI.logo)))
    expect(kimlik(taslak.appIcon)).toBe(String(paket.get(GORUNUM_VARSAYILANI.appIcon)))
    expect(kimlik(taslak.shareImage)).toBe(String(paket.get(GORUNUM_VARSAYILANI.shareImage)))
    for (const [ad, yuva] of Object.entries(GORUNUM_VARSAYILANI.pageImages)) {
      expect(kimlik(taslak.pageImages[ad]?.image)).toBe(String(paket.get(yuva.image)))
      expect(taslak.pageImages[ad]?.position).toBe('tasarim')
    }
    expect(taslak.homeSections.map((b) => `${b.section}:${b.visible}`)).toEqual(
      GORUNUM_VARSAYILANI.homeSections.map((b) => `${b.section}:${b.visible}`),
    )
    expect(taslak.footerLinks.about.map((s) => s.href)).toEqual(GORUNUM_VARSAYILANI.footerLinks.about.map((s) => s.href))
    expect(taslak.footerLinks.programs.map((s) => s.href)).toEqual(GORUNUM_VARSAYILANI.footerLinks.programs.map((s) => s.href))
    await varsayilaniYayinla()
  })

  it('yalnızca bölüm sırası sıfırlanır; tema ve ton taslakta dokunulmadan kalır', async () => {
    await degistirVeYayinla()
    const yanit = await don({ hedef: 'appearance.homeSections' }, yonetici)
    expect(yanit.status).toBe(200)
    const taslak = (await payload.findGlobal({ slug: 'appearance', draft: true, depth: 0, locale: 'tr', overrideAccess: true })) as GorunumOzeti
    expect(taslak.homeSections.map((b) => `${b.section}:${b.visible}`)).toEqual(
      GORUNUM_VARSAYILANI.homeSections.map((b) => `${b.section}:${b.visible}`),
    )
    expect(taslak.theme).toBe('lacivert')
    const yayinda = (await payload.findGlobal({ slug: 'appearance', draft: false, depth: 0, locale: 'tr', overrideAccess: true })) as GorunumOzeti
    expect(yayinda.homeSections[0]?.section).toBe('vecize')
    await varsayilaniYayinla()
  })

  it('eksik paket görseli public/varsayilan/ kopyasından yüklenir', async () => {
    const once = await paketKimlikleri()
    const eskiId = once.get('film.webp')
    expect(eskiId).toBeDefined()
    // Paket görseli normalde silinemez; test yalnızca seed bağlamıyla siler (kullanan satırlar SET NULL olur, sonunda varsayılan yeniden yayınlanır).
    await payload.delete({ collection: 'media', id: eskiId!, overrideAccess: true, context: BAGLAM })
    expect((await paketKimlikleri()).has('film.webp')).toBe(false)

    const yanit = await don({ hedef: 'appearance' }, yonetici)
    expect(yanit.status).toBe(200)
    const yeni = (await paketKimlikleri()).get('film.webp')
    expect(yeni).toBeDefined()
    expect(yeni).not.toBe(eskiId)
    const taslak = (await payload.findGlobal({ slug: 'appearance', draft: true, depth: 0, locale: 'tr', overrideAccess: true })) as GorunumOzeti
    expect(kimlik(taslak.pageImages.filmImage?.image)).toBe(String(yeni))
    await varsayilaniYayinla()
  })
})

describe('POST /api/panel/varsayilana-don · arayüz metni', () => {
  it('kayıt çöp kutusuna gider; olmayan kayıt 404/hata verir', async () => {
    const anahtar = [...ARAYUZ_ANAHTARLARI][0]!
    const kayit = (await payload.create({
      collection: 'ui-texts',
      data: { key: anahtar, value: 'Deneme', _status: 'draft' } as never,
      draft: true,
      locale: 'tr',
      overrideAccess: true,
      context: BAGLAM,
    })) as { id: number | string }
    const yanit = await don({ hedef: 'ui-texts', id: String(kayit.id) }, yonetici)
    expect(yanit.status).toBe(200)
    const copte = (await payload.findByID({ collection: 'ui-texts', id: kayit.id, trash: true, depth: 0, overrideAccess: true })) as { deletedAt?: string | null }
    expect(copte.deletedAt).toBeTruthy()
    expect((await don({ hedef: 'ui-texts', id: '99999999' }, yonetici)).status).toBeGreaterThanOrEqual(400)
    await payload.delete({ collection: 'ui-texts', id: kayit.id, trash: true, overrideAccess: true, context: BAGLAM })
  })
})
