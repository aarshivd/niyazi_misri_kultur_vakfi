// Yapısal veri (schema.org JSON-LD; docs/04-sayfalar/00 → "SEO ve paylaşım"): ana sayfada `Organization`, duyuruda `NewsArticle`, iç sayfalarda
// `BreadcrumbList`, SSS'de `FAQPage`. Saf modül: tek yardımcıdan üretilir, `components/sayfa/JsonLd.tsx` çizer.
// KONUM GİZLİLİĞİ: yapısal veride koordinat, mahalle, sokak ve numara yoktur; adres yalnızca şehir/ilçedir (docs/00 → karar 13).
import type { Dil } from './dil-kodlari'
import { dilAdresi } from './seo-dilleri'
import { tarihSade } from './site-haritasi'

type JsonNesnesi = Record<string, unknown>

const BAGLAM = 'https://schema.org'

// Kaçış dizisi (ters eğik çizgi, u ve dört onaltılık hane) kodla kurulur: kaynağa doğrudan yazılırsa bazı araçlar onu gerçek karaktere çevirir.
const GERI = String.fromCharCode(92)
const kacis = (kod: number) => GERI + 'u' + kod.toString(16).padStart(4, '0')

// `<` kaçırılır: veri içindeki "</script>" etiketi betiği kapatamasın. U+2028 ve U+2029 eski JavaScript ayrıştırıcılarında satır sonu sayılır.
export function jsonLdMetni(veri: unknown): string {
  return JSON.stringify(veri)
    .replaceAll('<', kacis(0x3c))
    .replaceAll(String.fromCharCode(0x2028), kacis(0x2028))
    .replaceAll(String.fromCharCode(0x2029), kacis(0x2029))
}

export function organizasyonLd(g: { ad: string; url: string; logo: string; sosyal: readonly string[]; ilce: string | null; sehir: string }): JsonNesnesi {
  const sosyal = g.sosyal.filter((u) => /^https:\/\//.test(u))
  return {
    '@context': BAGLAM,
    '@type': 'Organization',
    name: g.ad,
    url: g.url,
    logo: g.logo,
    ...(sosyal.length > 0 ? { sameAs: sosyal } : {}),
    ...(g.ilce ? { address: { '@type': 'PostalAddress', addressLocality: g.ilce, addressRegion: g.sehir, addressCountry: 'TR' } } : {}),
  }
}

export type Yayinci = { ad: string; url: string; logo: string | null }

export function haberLd(g: {
  baslik: string
  dil: string
  /** İstanbul günü (`YYYY-MM-DD`). */
  yayin: string | null
  /** ISO tarih; milisaniye atılır. */
  guncelleme: string | null
  /** Mutlak adres. */
  gorsel: string | null
  adres: string
  yayinci: Yayinci
}): JsonNesnesi {
  const guncelleme = tarihSade(g.guncelleme)
  const kurum = { '@type': 'Organization', name: g.yayinci.ad, url: g.yayinci.url }
  return {
    '@context': BAGLAM,
    '@type': 'NewsArticle',
    headline: g.baslik,
    inLanguage: g.dil,
    ...(g.yayin ? { datePublished: g.yayin } : {}),
    ...(guncelleme ? { dateModified: guncelleme } : {}),
    ...(g.gorsel ? { image: [g.gorsel] } : {}),
    mainEntityOfPage: g.adres,
    author: kurum,
    publisher: { ...kurum, ...(g.yayinci.logo ? { logo: { '@type': 'ImageObject', url: g.yayinci.logo } } : {}) },
  }
}

export type EkmekOgesi = { ad: string; href?: string }

// Son öğe (bulunulan sayfa) adres taşımaz; ana sayfa `/<dil>` (sondaki eğik çizgi yok).
export function ekmekLd(kok: string, dil: Dil, ogeler: readonly EkmekOgesi[]): JsonNesnesi {
  return {
    '@context': BAGLAM,
    '@type': 'BreadcrumbList',
    itemListElement: ogeler.map((oge, sira) => ({
      '@type': 'ListItem',
      position: sira + 1,
      name: oge.ad,
      ...(oge.href !== undefined ? { item: dilAdresi(kok, dil, oge.href) } : {}),
    })),
  }
}

// Soru yoksa null (boş `FAQPage` geçersizdir). Yer tutucu içeren soruları çağıran eler.
export function sssLd(sorular: readonly { soru: string; cevap: string }[]): JsonNesnesi | null {
  if (sorular.length === 0) return null
  return {
    '@context': BAGLAM,
    '@type': 'FAQPage',
    mainEntity: sorular.map((s) => ({ '@type': 'Question', name: s.soru, acceptedAnswer: { '@type': 'Answer', text: s.cevap } })),
  }
}
