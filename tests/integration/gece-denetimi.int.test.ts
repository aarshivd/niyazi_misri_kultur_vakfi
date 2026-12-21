import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest'
import { POST as cronPost } from '@/app/api/cron/[is]/route'
import { GET as saglikDenetim } from '@/app/api/saglik/denetim/route'
import { now } from '@/lib/now'
import { geceDenetimiCalistir } from '@/lib/site-durumu/denetim'
import type { Getir } from '@/lib/site-durumu/tarama'
import { sistemDurumuOku } from '@/lib/sistem-durumu'
import { payloadAl, type Payload } from './yardimci'

// Gece denetimi (docs/12 → "Gece denetimi"): veri kontrolleri + tarama + temizlik → `site-checks` ve `system-status`; `/api/saglik/denetim` 200/503; `/api/cron/site-denetimi` 202.
vi.mock('next/cache', () => ({ revalidatePath: vi.fn() }))

const ANAHTAR = 'test-cron-anahtari'
const SAAT = 3_600_000
const SISTEM_BAGLAMI = { disableRevalidate: true, fromJob: true } as const

// Grup alanları kısmi veriyle birleşir: boş nesne eski değerleri silmez, bu yüzden değerler açıkça null yapılır.
const BOS_IS = { lastRunAt: null, lastSuccessAt: null, ok: null, message: null }

let payload: Payload

// Sağlıklı site: her dil önekli adres geçerli HTML döner; olmayan adres 404.
function saglikliSite(ek: (adres: string) => { durum: number; govde: string } | null = () => null): Getir {
  return async (adres) => {
    const ozel = ek(adres)
    if (ozel) return { durum: ozel.durum, konum: null, govde: ozel.govde }
    if (adres === '/sitemap.xml') return { durum: 200, konum: null, govde: '<urlset></urlset>' }
    const dil = /^\/(tr|en|ar|ku|zza)(\/|$)/.exec(adres)?.[1]
    if (!dil) return { durum: 404, konum: null, govde: null }
    if (adres.endsWith('/yok-boyle')) return { durum: 404, konum: null, govde: `<html lang="${dil}" dir="ltr"></html>` }
    return {
      durum: 200,
      konum: null,
      govde: `<html lang="${dil}" dir="${dil === 'ar' ? 'rtl' : 'ltr'}"><head><title>Sayfa</title></head><body><h1>Başlık</h1><p>Metin</p></body></html>`,
    }
  }
}

async function denetimleriTemizle(): Promise<void> {
  await payload.delete({ collection: 'site-checks', where: { id: { exists: true } } as never, overrideAccess: true, context: SISTEM_BAGLAMI })
}

async function sistemiSifirla(firstSeenAt: string | null): Promise<void> {
  await payload.updateGlobal({
    slug: 'system-status',
    data: { firstSeenAt, jobs: { nightlyRefresh: BOS_IS, prayerTimes: BOS_IS, notifications: BOS_IS, siteCheck: BOS_IS } },
    overrideAccess: true,
    context: SISTEM_BAGLAMI,
  })
}

async function hataliIsleriTemizle(): Promise<void> {
  await payload.delete({ collection: 'payload-jobs', where: { hasError: { equals: true } } as never, overrideAccess: true })
}

const saglikDurumu = async (): Promise<number> => (await saglikDenetim()).status

async function denetimEkle(ek: { result: 'clean' | 'warning' | 'error'; saatOnce: number }): Promise<void> {
  const zaman = new Date(now().getTime() - ek.saatOnce * SAAT).toISOString()
  await payload.create({ collection: 'site-checks', data: { startedAt: zaman, finishedAt: zaman, result: ek.result, findings: [] } as never, overrideAccess: true, context: SISTEM_BAGLAMI })
}

beforeAll(async () => {
  payload = await payloadAl()
  process.env.CRON_SECRET = ANAHTAR
})

beforeEach(async () => {
  await denetimleriTemizle()
  await hataliIsleriTemizle()
})

afterAll(async () => {
  delete process.env.CRON_SECRET
  await denetimleriTemizle()
  await hataliIsleriTemizle()
  await sistemiSifirla(null)
})

describe('geceDenetimiCalistir', () => {
  it('sağlıklı sitede sonuç temiz (hata yok; uyarı ve bilgi olabilir); sonuç ve son çalışma kaydedilir', async () => {
    await sistemiSifirla(now().toISOString())
    const sonuc = await geceDenetimiCalistir(payload, { getir: saglikliSite() })
    expect(sonuc.hata).toBe(0)
    expect(sonuc.sonuc).toBe('clean')
    const kayit = (await payload.findByID({ collection: 'site-checks', id: sonuc.id, depth: 0, overrideAccess: true })) as unknown as { result: string; startedAt: string; finishedAt: string; stats: { sayfa: number }; findings: unknown[] }
    expect(kayit.result).toBe('clean')
    expect(kayit.startedAt).toBeTruthy()
    expect(kayit.stats.sayfa).toBeGreaterThan(10)
    // Veri kontrollerinin bulguları (yer tutucu uyarıları vb.) sonuca girer.
    expect(kayit.findings.length).toBeGreaterThan(0)
    const durum = await sistemDurumuOku(payload)
    expect(durum.jobs.siteCheck.ok).toBe(true)
    expect(durum.jobs.siteCheck.lastSuccessAt).not.toBeNull()
    expect(await saglikDurumu()).toBe(200)
  })

  it('bir sayfa 404 verirse sonuç hata; adres ve yönetim bağlantısı bulguda, sağlık adresi 503', async () => {
    await sistemiSifirla(now().toISOString())
    const sonuc = await geceDenetimiCalistir(payload, { getir: saglikliSite((a) => (a === '/tr/kvkk' ? { durum: 500, govde: '' } : null)) })
    expect(sonuc.sonuc).toBe('error')
    const kayit = (await payload.findByID({ collection: 'site-checks', id: sonuc.id, depth: 0, overrideAccess: true })) as { findings: { check: string; level: string; url?: string; adminUrl?: string }[] }
    const b = kayit.findings.find((f) => f.check === 'tarama-sayfa-durumu' && f.url === '/tr/kvkk')
    expect(b?.level).toBe('error')
    expect(b?.adminUrl).toBe('/admin/globals/admin-settings')
    // İşin KENDİSİ sağlıklı çalıştı (ok: true); denetimin sonucu `site-checks`'te ve sağlık adresindedir. Yoksa `is-gecikti` iş çalışırken "gecikti" derdi.
    const durum = await sistemDurumuOku(payload)
    expect(durum.jobs.siteCheck.ok).toBe(true)
    expect(durum.jobs.siteCheck.message).toContain('Hata var')
    expect(await saglikDurumu()).toBe(503)
  })

  it('görünür metinde undefined olan sayfa hata verir', async () => {
    const sonuc = await geceDenetimiCalistir(payload, {
      getir: saglikliSite((a) => (a === '/tr/vakfimiz' ? { durum: 200, govde: '<html lang="tr" dir="ltr"><head><title>x</title></head><body><h1>a</h1><p>Hizmetler: undefined</p></body></html>' } : null)),
    })
    expect(sonuc.sonuc).toBe('error')
    const kayit = (await payload.findByID({ collection: 'site-checks', id: sonuc.id, depth: 0, overrideAccess: true })) as { findings: { check: string; url?: string }[] }
    expect(kayit.findings.some((f) => f.check === 'tarama-bozuk-deger' && f.url === '/tr/vakfimiz')).toBe(true)
  })

  it('medrese koordinatı sayfada bulunursa hata; ileti ve sonuç koordinat değerini taşımaz', async () => {
    const medreseler = (await payload.find({ collection: 'madrasas', where: { _status: { equals: 'published' } }, depth: 0, pagination: false, overrideAccess: true })).docs as unknown as { slug: string; location?: { lat?: number; lng?: number } }[]
    const konumlu = medreseler.find((m) => typeof m.location?.lat === 'number')
    expect(konumlu).toBeTruthy()
    const lat = konumlu!.location!.lat!
    const sonuc = await geceDenetimiCalistir(payload, {
      getir: saglikliSite((a) => (a === '/tr/medreseler' ? { durum: 200, govde: `<html lang="tr" dir="ltr"><head><title>x</title></head><body><h1>a</h1><script>{"lat":${lat}}</script></body></html>` } : null)),
    })
    expect(sonuc.sonuc).toBe('error')
    const kayit = await payload.findByID({ collection: 'site-checks', id: sonuc.id, depth: 0, overrideAccess: true })
    const metin = JSON.stringify(kayit)
    expect(metin).toContain('tarama-konum-sizintisi')
    expect(metin).toContain(konumlu!.slug)
    for (const bicim of [lat.toFixed(5), lat.toFixed(4), lat.toFixed(3)]) expect(metin).not.toContain(bicim)
  })

  it('temizlik: son 60 denetim ve 365 günden yeni günlük satırları kalır', async () => {
    for (let i = 0; i < 63; i++) await denetimEkle({ result: 'clean', saatOnce: 48 + i })
    const eski = new Date(now().getTime() - 400 * 24 * SAAT).toISOString()
    const yeni = new Date(now().getTime() - 30 * 24 * SAAT).toISOString()
    const eskiSatir = (await payload.create({ collection: 'audit-logs', data: { action: 'update', entity: 'announcements', docTitle: 'ESKI-GUNLUK-SATIRI', createdAt: eski } as never, overrideAccess: true, context: SISTEM_BAGLAMI })) as { id: number }
    const yeniSatir = (await payload.create({ collection: 'audit-logs', data: { action: 'update', entity: 'announcements', docTitle: 'YENI-GUNLUK-SATIRI', createdAt: yeni } as never, overrideAccess: true, context: SISTEM_BAGLAMI })) as { id: number }
    // 30 günden eski hatalı iş satırı silinir, yeni olan kalır.
    const eskiIs = (await payload.create({ collection: 'payload-jobs', data: { taskSlug: 'schedulePublish', hasError: true, input: {}, updatedAt: eski } as never, overrideAccess: true })) as { id: number }
    const yeniIs = (await payload.create({ collection: 'payload-jobs', data: { taskSlug: 'schedulePublish', hasError: true, input: {}, updatedAt: yeni } as never, overrideAccess: true })) as { id: number }
    await geceDenetimiCalistir(payload, { getir: saglikliSite() })
    const kalanIsler = await payload.find({ collection: 'payload-jobs', where: { id: { in: [eskiIs.id, yeniIs.id] } } as never, depth: 0, overrideAccess: true })
    expect((kalanIsler.docs as unknown as { id: number }[]).map((d) => d.id)).toEqual([yeniIs.id])
    expect((await payload.count({ collection: 'site-checks', overrideAccess: true })).totalDocs).toBe(61)
    const satirlar = await payload.find({ collection: 'audit-logs', where: { id: { in: [eskiSatir.id, yeniSatir.id] } } as never, depth: 0, overrideAccess: true })
    expect((satirlar.docs as unknown as { docTitle: string }[]).map((d) => d.docTitle)).toEqual(['YENI-GUNLUK-SATIRI'])
  })
})

describe('/api/saglik/denetim', () => {
  it('yalnızca { ok } döner ve önbelleğe alınmaz', async () => {
    await sistemiSifirla(now().toISOString())
    const y = await saglikDenetim()
    expect(Object.keys(await y.json())).toEqual(['ok'])
    expect(y.headers.get('cache-control')).toBe('no-store')
  })

  it('denetim yokken: kurulum 26 saatten yeniyse 200, eskiyse 503, bilinmiyorsa 200', async () => {
    await sistemiSifirla(new Date(now().getTime() - 2 * SAAT).toISOString())
    expect(await saglikDurumu()).toBe(200)
    await sistemiSifirla(new Date(now().getTime() - 30 * SAAT).toISOString())
    expect(await saglikDurumu()).toBe(503)
    await sistemiSifirla(null)
    expect(await saglikDurumu()).toBe(200)
  })

  it('son denetim hatasızsa ve 26 saatten yeniyse 200; hatalıysa veya eskiyse 503', async () => {
    await sistemiSifirla(new Date(now().getTime() - 90 * 24 * SAAT).toISOString())
    await denetimEkle({ result: 'clean', saatOnce: 2 })
    expect(await saglikDurumu()).toBe(200)
    await denetimleriTemizle()
    await denetimEkle({ result: 'warning', saatOnce: 2 })
    expect(await saglikDurumu()).toBe(200)
    await denetimleriTemizle()
    await denetimEkle({ result: 'error', saatOnce: 2 })
    expect(await saglikDurumu()).toBe(503)
    await denetimleriTemizle()
    await denetimEkle({ result: 'clean', saatOnce: 30 })
    expect(await saglikDurumu()).toBe(503)
  })
})

describe('/api/cron/site-denetimi', () => {
  const istek = (anahtar: string | null) =>
    cronPost(new Request('http://localhost/api/cron/site-denetimi', { method: 'POST', headers: anahtar ? { Authorization: `Bearer ${anahtar}` } : {} }), { params: Promise.resolve({ is: 'site-denetimi' }) })
  const bekleyenIsler = async () =>
    (await payload.count({ collection: 'payload-jobs', where: { and: [{ taskSlug: { equals: 'siteDenetimi' } }, { completedAt: { exists: false } }] } as never, overrideAccess: true })).totalDocs

  it('anahtarsız 401; anahtarla işi kuyruğa koyar ve 202 döner; bekleyen iş varken ikincisini eklemez', async () => {
    await payload.delete({ collection: 'payload-jobs', where: { taskSlug: { equals: 'siteDenetimi' } } as never, overrideAccess: true })
    expect((await istek(null)).status).toBe(401)
    expect(await bekleyenIsler()).toBe(0)
    const y = await istek(ANAHTAR)
    expect(y.status).toBe(202)
    expect(await bekleyenIsler()).toBe(1)
    expect((await istek(ANAHTAR)).status).toBe(202)
    expect(await bekleyenIsler()).toBe(1)
    await payload.delete({ collection: 'payload-jobs', where: { taskSlug: { equals: 'siteDenetimi' } } as never, overrideAccess: true })
  })
})
