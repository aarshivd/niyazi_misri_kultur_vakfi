import { describe, expect, it } from 'vitest'
import type { PublicGorsel } from '@/lib/public-dto'
import { OG_DILLERI, ogGorseli, robotsKurali, seoCiktisi, type SeoBaglam } from '@/lib/seo'
import { dilAdresi, dilAlternatifleri, uygunDiller } from '@/lib/seo-dilleri'

const KOK = 'https://niyazimisri.org.tr'
const TUM_DILLER = ['tr', 'en', 'ar', 'ku', 'zza'] as const
const BAGLAM: SeoBaglam = {
  kok: KOK,
  yayindaDiller: TUM_DILLER,
  siteAdi: 'Niyazi Mısri Kültür Vakfı',
  baslikSablonu: (sayfa) => `${sayfa} · Niyazi Mısri Kültür Vakfı`,
}

const gorsel = (ek: Partial<PublicGorsel> = {}): PublicGorsel => ({ url: '/api/media/file/a.webp', alt: 'Alt', width: 2000, height: 1000, focalX: 50, focalY: 50, ...ek })

describe('uygunDiller', () => {
  it('kaydı olmayan sayfada yayındaki her dil uygundur', () => {
    expect(uygunDiller(['tr', 'en', 'ar'], null)).toEqual(['tr', 'en', 'ar'])
  })

  it('yalnızca çevirisi tamam olan yayındaki diller; Türkçe her zaman', () => {
    expect(uygunDiller(TUM_DILLER, ['en'])).toEqual(['tr', 'en'])
    expect(uygunDiller(TUM_DILLER, [])).toEqual(['tr'])
  })

  it('kapalı (yayında olmayan) dil çevirisi tamam olsa da girmez', () => {
    expect(uygunDiller(['tr', 'en'], ['en', 'ar', 'ku'])).toEqual(['tr', 'en'])
  })
})

describe('dilAdresi ve dilAlternatifleri', () => {
  it('ana sayfa eğik çizgisiz, iç sayfa yolu ile', () => {
    expect(dilAdresi(KOK, 'tr', '/')).toBe(`${KOK}/tr`)
    expect(dilAdresi(KOK, 'zza', '/duyurular/ornek')).toBe(`${KOK}/zza/duyurular/ornek`)
  })

  it('x-default Türkçe adrese gider', () => {
    expect(dilAlternatifleri(KOK, '/vakfimiz', ['tr', 'ar'])).toEqual({
      tr: `${KOK}/tr/vakfimiz`,
      ar: `${KOK}/ar/vakfimiz`,
      'x-default': `${KOK}/tr/vakfimiz`,
    })
  })
})

describe('ogGorseli', () => {
  it('og boyutu olan ilk adayı mutlak adresle verir; olmayanı atlar', () => {
    const sonuc = ogGorseli([null, gorsel({ alt: 'ilk' }), gorsel({ alt: 'ikinci', ogUrl: '/api/media/file/b-1200x630.jpg' })], KOK, 'Site')
    expect(sonuc).toEqual({ url: `${KOK}/api/media/file/b-1200x630.jpg`, width: 1200, height: 630, alt: 'ikinci' })
  })

  it('R2 gibi mutlak adres olduğu gibi kalır', () => {
    const sonuc = ogGorseli([gorsel({ ogUrl: 'https://medya.example.org/b-1200x630.jpg' })], KOK, 'Site')
    expect(sonuc.url).toBe('https://medya.example.org/b-1200x630.jpg')
  })

  it('og boyutu yoksa (SVG, küçük kaynak) paket paylaşım görseline düşer', () => {
    expect(ogGorseli([gorsel()], KOK, 'Site')).toEqual({ url: `${KOK}/varsayilan/paylasim-1200x630.png`, width: 1200, height: 630, alt: 'Site' })
    expect(ogGorseli([], KOK, 'Site').url).toBe(`${KOK}/varsayilan/paylasim-1200x630.png`)
  })

  it('alt boşsa yedek alt kullanılır', () => {
    expect(ogGorseli([gorsel({ alt: '', ogUrl: '/x.jpg' })], KOK, 'Site').alt).toBe('Site')
  })
})

describe('seoCiktisi', () => {
  const temel = { dil: 'tr' as const, yol: '/vakfimiz', baslik: 'Vakfımız', tamamDiller: null }

  it('başlık şablonu ve ana sayfa istisnası (şablonsuz)', () => {
    expect(seoCiktisi(temel, BAGLAM).title).toBe('Vakfımız · Niyazi Mısri Kültür Vakfı')
    const ana = seoCiktisi({ ...temel, yol: '/', baslik: 'Niyazi Mısri Kültür Vakfı', mutlakBaslik: 'Niyazi Mısri Kültür Vakfı · İlim, Ahlak ve Hizmet' }, BAGLAM)
    expect(ana.title).toEqual({ absolute: 'Niyazi Mısri Kültür Vakfı · İlim, Ahlak ve Hizmet' })
    expect(ana.alternates?.canonical).toBe(`${KOK}/tr`)
  })

  it('açıklama verilmişse yazılır, boşsa hiç yazılmaz', () => {
    expect(seoCiktisi({ ...temel, aciklama: 'Kısa açıklama' }, BAGLAM).description).toBe('Kısa açıklama')
    expect(seoCiktisi({ ...temel, aciklama: '  ' }, BAGLAM)).not.toHaveProperty('description')
    expect(seoCiktisi({ ...temel, aciklama: null }, BAGLAM)).not.toHaveProperty('description')
  })

  it('canonical sayfanın kendi adresi; hreflang yalnızca uygun diller + x-default', () => {
    const m = seoCiktisi({ ...temel, dil: 'en', tamamDiller: ['en', 'ar'] }, { ...BAGLAM, yayindaDiller: ['tr', 'en', 'ku'] })
    expect(m.alternates?.canonical).toBe(`${KOK}/en/vakfimiz`)
    expect(m.alternates?.languages).toEqual({ tr: `${KOK}/tr/vakfimiz`, en: `${KOK}/en/vakfimiz`, 'x-default': `${KOK}/tr/vakfimiz` })
  })

  it('çevirisi tamam olmayan dilde canonical yine kendi adresi, o dil hreflang dışında', () => {
    const m = seoCiktisi({ ...temel, dil: 'ku', tamamDiller: ['en'] }, BAGLAM)
    expect(m.alternates?.canonical).toBe(`${KOK}/ku/vakfimiz`)
    expect(Object.keys(m.alternates?.languages ?? {})).toEqual(['tr', 'en', 'x-default'])
  })

  it('og:locale beş dilde doğru; alternateLocale diğer uygun diller', () => {
    expect(OG_DILLERI).toEqual({ tr: 'tr_TR', en: 'en_GB', ar: 'ar_AR', ku: 'ku_TR', zza: 'zza_TR' })
    for (const dil of TUM_DILLER) {
      const og = seoCiktisi({ ...temel, dil }, BAGLAM).openGraph as { locale: string; alternateLocale: string[] }
      expect(og.locale).toBe(OG_DILLERI[dil])
      expect(og.alternateLocale).not.toContain(OG_DILLERI[dil])
      expect(og.alternateLocale).toHaveLength(4)
    }
  })

  it('og:title yalın sayfa adı, og:url canonical, görsel 1200×630 mutlak', () => {
    const m = seoCiktisi({ ...temel, tur: 'article', gorseller: [gorsel({ ogUrl: '/api/media/file/k-1200x630.jpg' })] }, BAGLAM)
    const og = m.openGraph as { type: string; title: string; url: string; images: { url: string; width: number; height: number }[] }
    expect(og).toMatchObject({ type: 'article', title: 'Vakfımız', url: `${KOK}/tr/vakfimiz` })
    expect(og.images).toEqual([{ url: `${KOK}/api/media/file/k-1200x630.jpg`, width: 1200, height: 630, alt: 'Alt' }])
    expect(m.twitter).toMatchObject({ card: 'summary_large_image', images: [`${KOK}/api/media/file/k-1200x630.jpg`] })
  })
})

describe('robotsKurali', () => {
  it('hazırlık ortamı ve taslak önizleme indekslenmez; geliştirme ve üretim indekslenebilir', () => {
    expect(robotsKurali('staging', false)).toEqual({ index: false, follow: false })
    expect(robotsKurali('production', true)).toEqual({ index: false, follow: false })
    expect(robotsKurali('production', false)).toBeUndefined()
    expect(robotsKurali('development', false)).toBeUndefined()
  })
})
