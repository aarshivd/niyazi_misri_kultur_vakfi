import { describe, expect, inject, it } from 'vitest'
import { seedYukle } from '../../src/seed/seed'
import { koleksiyonBul, payloadAl } from './yardimci'

// kabul ölçütü: 17 medya, 7 medrese, 16 ders, 1 takvim notu, 10 duyuru, 3 program, 6 iletişim noktası, 14 eser, 4 söz, 5 üye, 1 taslak sayfa
const BEKLENEN: Record<string, number> = {
  media: 17,
  madrasas: 7,
  lessons: 16,
  'calendar-notes': 1,
  announcements: 10,
  'registration-programs': 3,
  'contact-points': 6,
  works: 14,
  'daily-quotes': 4,
  'board-members': 5,
  pages: 1,
}

describe('seed', () => {
  it('boş veritabanındaki ilk seed beklenen kayıt sayılarını yükledi', () => {
    // Genel kurulumun sonucu: diğer testler sonradan kayıt ekleyebildiği için güncel sayılar değil, o andaki sayılar kontrol edilir.
    const ilk = inject('seedSayilari')
    for (const [koleksiyon, adet] of Object.entries(BEKLENEN)) expect(ilk[koleksiyon], koleksiyon).toBe(adet)
  })

  it('beş tekil kayıt yayımlanmış', async () => {
    const payload = await payloadAl()
    for (const slug of ['site-settings', 'admin-settings', 'appearance', 'about-page', 'risale-page'] as const) {
      const g = (await payload.findGlobal({ slug, draft: false, depth: 0 })) as { _status?: string }
      expect(g._status, slug).toBe('published')
    }
  })

  it('yasal metinler yalnızca Türkçe yazılmış: öteki dillere Türkçe kopya düşmemiş', async () => {
    // `languages` grubunun dil anahtarları (en/ar/ku/zza: doğru/yanlış) yerel alan sanılırsa seed ek dil güncellemeleri yapar ve Türkçe metin kopyalanır;
    // sayfa Türkçe metni "çevrilmiş" gösterir ve `lang="tr"` işaretini koymaz.
    const payload = await payloadAl()
    const g = (await payload.findGlobal({ slug: 'admin-settings', locale: 'all', fallbackLocale: false, draft: false, depth: 0 })) as unknown as {
      languages: Record<string, boolean>
      legal: Record<'kvkk' | 'cookies' | 'imprint', Record<string, unknown>>
    }
    expect(g.languages).toEqual({ en: true, ar: true, ku: true, zza: true })
    for (const alan of ['kvkk', 'cookies', 'imprint'] as const) {
      const doluDiller = Object.entries(g.legal[alan] ?? {}).filter(([, v]) => v !== null && v !== undefined)
      expect(doluDiller.map(([dil]) => dil), alan).toEqual(['tr'])
    }
  })

  it('örnek sayfa taslak kalır, diğerleri yayımlanmış', async () => {
    const payload = await payloadAl()
    expect((await koleksiyonBul(payload, 'pages', { slug: { equals: 'ornek-yaz-okulu' } }))?._status).toBe('draft')
    expect((await koleksiyonBul(payload, 'madrasas', { slug: { equals: 'merkez' } }))?._status).toBe('published')
  })

  it('verilen kısa adlar başlıktan ezilmez', async () => {
    const payload = await payloadAl()
    expect(await koleksiyonBul(payload, 'madrasas', { slug: { equals: 'merkez' } })).toBeDefined()
    expect(await koleksiyonBul(payload, 'pages', { slug: { equals: 'ornek-yaz-okulu' } })).toBeDefined()
  })

  it('seed yeniden çalışınca kayıt sayısını değiştirmez', async () => {
    const payload = await payloadAl()
    const sayilar = async () =>
      Object.fromEntries(
        await Promise.all(Object.keys(BEKLENEN).map(async (k) => [k, (await payload.count({ collection: k as never, trash: true })).totalDocs] as const)),
      )
    const once = await sayilar()
    await seedYukle({ sessiz: true })
    expect(await sayilar()).toEqual(once)
  })

  it('Arapça ad ve çeviri durumu yazılmış, Türkçe durum tamam', async () => {
    const payload = await payloadAl()
    const merkez = (await koleksiyonBul(payload, 'madrasas', { slug: { equals: 'merkez' } })) as { id: number }
    const ar = (await payload.findByID({ collection: 'madrasas', id: merkez.id, locale: 'ar', fallbackLocale: false, depth: 0 })) as { name?: string; translationStatus?: string }
    expect(ar.name).toBe('مقر الوقف')
    expect(ar.translationStatus).toBe('taslak')
    const tr = (await payload.findByID({ collection: 'madrasas', id: merkez.id, locale: 'tr', depth: 0 })) as { translationStatus?: string }
    expect(tr.translationStatus).toBe('tamam')
  })

  it('medya: parlaklık hesaplandı, paket görseli işaretli', async () => {
    const payload = await payloadAl()
    const hero = (await koleksiyonBul(payload, 'media', { seedKey: { equals: 'hero-malatya.webp' } })) as {
      packageDefault?: boolean
      luminance?: { start?: number; end?: number }
      rulesConfirmed?: boolean
    }
    expect(hero.packageDefault).toBe(true)
    expect(hero.rulesConfirmed).toBe(true)
    expect(hero.luminance?.start).toBeGreaterThanOrEqual(0)
    expect(hero.luminance?.start).toBeLessThanOrEqual(1)
    expect(hero.luminance?.end).toBeGreaterThanOrEqual(0)
  })

  it('Görünüm ve düzen: yuva konumları tasarım, tema Zümrüt', async () => {
    const payload = await payloadAl()
    const g = (await payload.findGlobal({ slug: 'appearance', draft: false, depth: 0 })) as {
      theme?: string
      heroTone?: string
      hero?: { position?: string; overlay?: number }
      pageImages?: Record<string, { position?: string }>
      homeSections?: { section: string; visible: boolean }[]
    }
    expect(g.theme).toBe('zumrut')
    expect(g.heroTone).toBe('gunbatimi')
    expect(g.hero?.position).toBe('tasarim')
    expect(g.hero?.overlay).toBe(60)
    for (const [ad, yuva] of Object.entries(g.pageImages ?? {})) expect(yuva.position, ad).toBe('tasarim')
    expect(g.homeSections?.map((s) => s.section)).toEqual(['risale', 'kayit', 'dersler', 'hizmetler', 'medreseler', 'akis', 'vecize'])
  })
})
