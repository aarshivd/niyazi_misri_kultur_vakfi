import { describe, expect, it } from 'vitest'
import { SABIT_SAYFALAR } from '@/lib/adresler'
import { robotsDosyasi, siteHaritasiGirdileri, tarihSade, type SiteHaritasiVerisi } from '@/lib/site-haritasi'

const KOK = 'https://niyazimisri.org.tr'
const TUM = ['tr', 'en', 'ar', 'ku', 'zza'] as const

const BOS: SiteHaritasiVerisi = {
  yayindaDiller: TUM,
  duyurular: [],
  sayfalar: [],
  vakfimiz: { guncelleme: null, tamam: ['tr'] },
  risale: { guncelleme: null, tamam: ['tr'] },
  yasal: { guncelleme: null, tamam: ['tr'] },
}

const adresler = (veri: SiteHaritasiVerisi) => siteHaritasiGirdileri(KOK, veri).map((g) => g.url)

describe('tarihSade', () => {
  it('milisaniyeyi atar (koordinat taramasında yanlış alarm vermesin)', () => {
    expect(tarihSade('2026-10-27T13:28:00.123Z')).toBe('2026-10-27T13:28:00Z')
    expect(tarihSade('2026-10-27T13:28:00.000Z')).toBe('2026-10-27T13:28:00Z')
  })

  it('geçersiz veya boş değer null', () => {
    expect(tarihSade(null)).toBeNull()
    expect(tarihSade('')).toBeNull()
    expect(tarihSade('yarın')).toBeNull()
  })
})

describe('siteHaritasiGirdileri', () => {
  it('kayıtsız sayfalar yayındaki her dilde, ana sayfa eğik çizgisiz', () => {
    const a = adresler({ ...BOS, yayindaDiller: ['tr', 'en'] })
    expect(a).toContain(`${KOK}/tr`)
    expect(a).toContain(`${KOK}/en`)
    expect(a).not.toContain(`${KOK}/tr/`)
    expect(a).toContain(`${KOK}/en/programlar`)
    expect(a).toContain(`${KOK}/en/medreseler`)
    expect(a).not.toContain(`${KOK}/ar/programlar`)
  })

  it('her sabit sayfa bulunur; yasal sayfalar da', () => {
    const a = adresler(BOS)
    for (const yol of SABIT_SAYFALAR) expect(a, yol).toContain(`${KOK}/tr${yol === '/' ? '' : yol}`)
  })

  it('kaydı olan sayfa yalnızca çevirisi tamam olan dillerde', () => {
    const a = adresler({ ...BOS, vakfimiz: { guncelleme: null, tamam: ['tr', 'en'] } })
    expect(a).toContain(`${KOK}/en/vakfimiz`)
    expect(a).not.toContain(`${KOK}/ar/vakfimiz`)
    expect(a).toContain(`${KOK}/tr/risale-i-nur`)
    expect(a).not.toContain(`${KOK}/en/risale-i-nur`)
  })

  it('kapalı (yayında olmayan) dil çevirisi tamam olsa da girmez', () => {
    const a = adresler({ ...BOS, yayindaDiller: ['tr', 'en'], vakfimiz: { guncelleme: null, tamam: ['tr', 'en', 'ar', 'ku'] }, yasal: { guncelleme: null, tamam: [...TUM] } })
    expect(a.filter((u) => /\/(ar|ku|zza)(\/|$)/.test(u.replace(KOK, '')))).toEqual([])
  })

  it('yasal sayfalar admin-settings çeviri durumunu izler', () => {
    const a = adresler({ ...BOS, yasal: { guncelleme: null, tamam: ['tr', 'zza'] } })
    for (const yol of ['/kvkk', '/cerez-politikasi', '/kunye']) {
      expect(a).toContain(`${KOK}/zza${yol}`)
      expect(a).not.toContain(`${KOK}/en${yol}`)
    }
  })

  it('duyuru ve panel sayfaları kendi çeviri durumuyla; sorgu parametreli adres yok', () => {
    const veri: SiteHaritasiVerisi = {
      ...BOS,
      duyurular: [{ slug: 'ornek-duyuru', guncelleme: '2026-10-01T10:00:00.000Z', tamam: ['tr', 'ar'] }],
      sayfalar: [{ slug: 'yaz-okulu', guncelleme: null, tamam: ['tr'] }],
    }
    const a = adresler(veri)
    expect(a).toContain(`${KOK}/tr/duyurular/ornek-duyuru`)
    expect(a).toContain(`${KOK}/ar/duyurular/ornek-duyuru`)
    expect(a).not.toContain(`${KOK}/en/duyurular/ornek-duyuru`)
    expect(a).toContain(`${KOK}/tr/yaz-okulu`)
    expect(a).not.toContain(`${KOK}/en/yaz-okulu`)
    expect(a.some((u) => u.includes('?'))).toBe(false)
  })

  it('her girdi aynı sayfanın uygun dillerini ve x-default (Türkçe) adresini bildirir', () => {
    const g = siteHaritasiGirdileri(KOK, { ...BOS, duyurular: [{ slug: 'd', guncelleme: null, tamam: ['tr', 'ar'] }] }).find((x) => x.url === `${KOK}/ar/duyurular/d`)!
    expect(g.alternates?.languages).toEqual({ tr: `${KOK}/tr/duyurular/d`, ar: `${KOK}/ar/duyurular/d`, 'x-default': `${KOK}/tr/duyurular/d` })
  })

  it('lastModified milisaniyesiz; verilmemişse hiç yazılmaz (now() kullanılmaz)', () => {
    const g = siteHaritasiGirdileri(KOK, { ...BOS, duyurular: [{ slug: 'd', guncelleme: '2026-10-01T10:00:00.456Z', tamam: ['tr'] }] })
    expect(g.find((x) => x.url === `${KOK}/tr/duyurular/d`)?.lastModified).toBe('2026-10-01T10:00:00Z')
    expect(g.find((x) => x.url === `${KOK}/tr/programlar`)).not.toHaveProperty('lastModified')
  })

  it('Duyurular listesinin tarihi en yeni duyurudan gelir', () => {
    const g = siteHaritasiGirdileri(KOK, {
      ...BOS,
      duyurular: [
        { slug: 'eski', guncelleme: '2026-01-01T00:00:00.000Z', tamam: ['tr'] },
        { slug: 'yeni', guncelleme: '2026-10-05T08:00:00.000Z', tamam: ['tr'] },
      ],
    })
    expect(g.find((x) => x.url === `${KOK}/tr/duyurular`)?.lastModified).toBe('2026-10-05T08:00:00Z')
  })

  it('tüm adresler benzersiz', () => {
    const a = adresler({ ...BOS, duyurular: [{ slug: 'd', guncelleme: null, tamam: [...TUM] }], sayfalar: [{ slug: 's', guncelleme: null, tamam: [...TUM] }] })
    expect(new Set(a).size).toBe(a.length)
  })
})

describe('robotsDosyasi', () => {
  it('üretim ve geliştirme: /admin ve /api/ dışlanır, site haritası bildirilir', () => {
    for (const ortam of ['production', 'development'] as const) {
      expect(robotsDosyasi(ortam, KOK)).toEqual({ rules: { userAgent: '*', allow: '/', disallow: ['/admin', '/api/'] }, sitemap: `${KOK}/sitemap.xml` })
    }
  })

  it('hazırlık ortamı her şeyi kapatır ve site haritası bildirmez', () => {
    expect(robotsDosyasi('staging', KOK)).toEqual({ rules: { userAgent: '*', disallow: '/' } })
  })
})
