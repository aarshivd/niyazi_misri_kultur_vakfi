import { describe, expect, it } from 'vitest'
import { ekmekLd, haberLd, jsonLdMetni, organizasyonLd, sssLd } from '@/lib/json-ld'

const KOK = 'https://niyazimisri.org.tr'

// Koordinat, mahalle, telefon ve konum anahtarı yapısal veride hiçbir yerde bulunmamalı (docs/00 → karar 13).
function konumYok(veri: unknown) {
  const metin = JSON.stringify(veri)
  expect(metin).not.toMatch(/"(location|lat|lng|latitude|longitude|geo|neighborhood|streetAddress|telephone|phone)"/i)
  expect(metin).not.toMatch(/\b3[6-9]\.\d{3,}/)
}

// U+2028 ve U+2029 görünmez karakterlerdir; kaynakta kodla üretilir.
const LS = String.fromCharCode(0x2028)
const PS = String.fromCharCode(0x2029)

describe('jsonLdMetni', () => {
  it('"<" ve satır ayırıcıları kaçırır: "</script>" etiketi kapatamaz', () => {
    const veri = { ad: '</script><script>alert(1)</script>', not: 'a' + LS + 'b' + PS + 'c' }
    const metin = jsonLdMetni(veri)
    expect(metin).not.toContain('<')
    expect(metin).not.toContain(LS)
    expect(metin).not.toContain(PS)
    expect(JSON.parse(metin)).toEqual(veri)
  })
})

describe('organizasyonLd', () => {
  const girdi = { ad: 'Niyazi Mısri Kültür Vakfı', url: `${KOK}/tr`, logo: `${KOK}/simge/logo?v=1`, sosyal: [] as string[], ilce: null as string | null, sehir: 'Malatya' }

  it('ad, adres, logo; sosyal bağlantı yoksa sameAs yok', () => {
    const v = organizasyonLd(girdi)
    expect(v).toMatchObject({ '@context': 'https://schema.org', '@type': 'Organization', name: girdi.ad, url: girdi.url, logo: girdi.logo })
    expect(v).not.toHaveProperty('sameAs')
  })

  it('sameAs yalnızca https bağlantılar', () => {
    const v = organizasyonLd({ ...girdi, sosyal: ['https://youtube.com/@a', 'http://x.com/a', '[Bağlantı]', ''] })
    expect(v.sameAs).toEqual(['https://youtube.com/@a'])
  })

  it('adres yalnızca şehir/ilçe; merkez yoksa adres yazılmaz', () => {
    expect(organizasyonLd(girdi)).not.toHaveProperty('address')
    const v = organizasyonLd({ ...girdi, ilce: 'Battalgazi' })
    expect(v.address).toEqual({ '@type': 'PostalAddress', addressLocality: 'Battalgazi', addressRegion: 'Malatya', addressCountry: 'TR' })
    konumYok(v)
  })
})

describe('haberLd', () => {
  const yayinci = { ad: 'Niyazi Mısri Kültür Vakfı', url: `${KOK}/tr`, logo: `${KOK}/simge/logo?v=1` as string | null }
  const girdi = {
    baslik: 'Kayıtlar başladı',
    dil: 'tr',
    yayin: '2026-10-20' as string | null,
    guncelleme: '2026-10-21T08:30:10.456Z' as string | null,
    gorsel: `${KOK}/api/media/file/k-1200x630.jpg` as string | null,
    adres: `${KOK}/tr/duyurular/kayitlar-basladi`,
    yayinci,
  }

  it('zorunlu alanlar: başlık, tarih, görsel, yayıncı, yazar, sayfa adresi', () => {
    const v = haberLd(girdi)
    expect(v).toMatchObject({
      '@context': 'https://schema.org',
      '@type': 'NewsArticle',
      headline: 'Kayıtlar başladı',
      inLanguage: 'tr',
      datePublished: '2026-10-20',
      dateModified: '2026-10-21T08:30:10Z',
      image: [girdi.gorsel],
      mainEntityOfPage: girdi.adres,
      author: { '@type': 'Organization', name: yayinci.ad },
      publisher: { '@type': 'Organization', name: yayinci.ad, logo: { '@type': 'ImageObject', url: yayinci.logo } },
    })
    konumYok(v)
  })

  it('tarih ve görsel yoksa o alanlar hiç yazılmaz', () => {
    const v = haberLd({ ...girdi, yayin: null, guncelleme: null, gorsel: null })
    for (const anahtar of ['datePublished', 'dateModified', 'image']) expect(v).not.toHaveProperty(anahtar)
  })

  it('yayıncı logosu yoksa yalnızca ad ve adres', () => {
    const v = haberLd({ ...girdi, yayinci: { ...yayinci, logo: null } }) as { publisher: Record<string, unknown> }
    expect(v.publisher).not.toHaveProperty('logo')
  })
})

describe('ekmekLd', () => {
  it('son öğe dışında her öğe adres taşır; ana sayfa eğik çizgisiz', () => {
    const v = ekmekLd(KOK, 'tr', [{ ad: 'Ana Sayfa', href: '/' }, { ad: 'Vakfımız', href: '/vakfimiz' }, { ad: 'Tarihçe' }])
    expect(v.itemListElement).toEqual([
      { '@type': 'ListItem', position: 1, name: 'Ana Sayfa', item: `${KOK}/tr` },
      { '@type': 'ListItem', position: 2, name: 'Vakfımız', item: `${KOK}/tr/vakfimiz` },
      { '@type': 'ListItem', position: 3, name: 'Tarihçe' },
    ])
  })

  it('tür BreadcrumbList', () => {
    expect(ekmekLd(KOK, 'ar', [{ ad: 'A' }])).toMatchObject({ '@context': 'https://schema.org', '@type': 'BreadcrumbList' })
  })
})

describe('sssLd', () => {
  it('soru ve cevaplar Question/Answer olarak; soru yoksa null', () => {
    expect(sssLd([{ soru: 'Form var mı?', cevap: 'Hayır.' }])).toEqual({
      '@context': 'https://schema.org',
      '@type': 'FAQPage',
      mainEntity: [{ '@type': 'Question', name: 'Form var mı?', acceptedAnswer: { '@type': 'Answer', text: 'Hayır.' } }],
    })
    expect(sssLd([])).toBeNull()
  })
})
