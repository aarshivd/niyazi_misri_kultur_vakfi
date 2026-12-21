import { describe, expect, it, vi } from 'vitest'
import { DILLER, dilMi, yon } from '@/lib/diller'
import { liveLocaleOrRedirect, yayindakiDiller } from '@/lib/dil-sunucu'

// Veritabanı okuması ve taslak kipi taklit edilir; gerçek okuma bütünleşik, taslak kipi panel testlerindedir.
const durum = vi.hoisted(() => ({ taslak: false, diller: ['tr', 'en', 'ar', 'ku', 'zza'] as string[] }))
vi.mock('@/lib/queries', () => ({ yayindakiDillerOku: async () => durum.diller }))
vi.mock('@/lib/taslak', () => ({ taslakKipi: async () => durum.taslak }))

describe('diller', () => {
  it('beş dil, Türkçe önce', async () => {
    expect(DILLER).toEqual(['tr', 'en', 'ar', 'ku', 'zza'])
    expect(DILLER).toEqual(['tr', 'en', 'ar', 'ku', 'zza'])
  })

  it('yalnızca Arapça sağdan sola', () => {
    expect(yon('ar')).toBe('rtl')
    for (const dil of DILLER.filter((d) => d !== 'ar')) expect(yon(dil)).toBe('ltr')
  })

  it('dilMi geçersiz kodları reddeder', () => {
    expect(dilMi('zza')).toBe(true)
    expect(dilMi('de')).toBe(false)
    expect(dilMi('')).toBe(false)
    expect(dilMi(undefined)).toBe(false)
  })

  it('liveLocaleOrRedirect geçerli ve yayındaki dili döndürür', async () => {
    expect(await liveLocaleOrRedirect('ar', '/programlar')).toBe('ar')
    expect(await yayindakiDiller()).toEqual(DILLER)
  })

  it('geçersiz dil kodu notFound fırlatır', async () => {
    await expect(liveLocaleOrRedirect('xx', '/')).rejects.toThrow()
  })

  it('yayında olmayan dil Türkçeye yönlenir; taslak kipinde açılır ama dil listesine girmez', async () => {
    durum.diller = ['tr', 'en']
    try {
      durum.taslak = false
      await expect(liveLocaleOrRedirect('zza', '/programlar')).rejects.toThrow(/NEXT_REDIRECT/)
      durum.taslak = true
      // Çeviri, dil açılmadan önce önizlemede görülebilsin (docs/12).
      expect(await liveLocaleOrRedirect('zza', '/programlar')).toBe('zza')
      // Geçersiz kod taslak kipinde de 404.
      await expect(liveLocaleOrRedirect('xx', '/')).rejects.toThrow()
      // Dil menüsü ve hreflang kapalı dili yine listelemez.
      expect(await yayindakiDiller()).toEqual(['tr', 'en'])
    } finally {
      durum.diller = ['tr', 'en', 'ar', 'ku', 'zza']
      durum.taslak = false
    }
  })
})
