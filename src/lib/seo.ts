// Sayfa meta verisi (docs/04-sayfalar/00 → "SEO ve paylaşım"; docs/07 → "Arama motorları"): başlık, açıklama, canonical, hreflang, Open Graph.
// Saf modül: `seoCiktisi` yalnızca verilen değerlerden `Metadata` kurar (birim testli); okumalar `seo-metadata.ts`'te.
import type { Metadata } from 'next'
import type { AppOrtami } from './config'
import type { Dil } from './dil-kodlari'
import type { PublicGorsel } from './public-dto'
import { dilAdresi, dilAlternatifleri, uygunDiller } from './seo-dilleri'
import { varsayilanGorselYolu } from './varsayilanlar'

// `og:locale` (docs/07).
export const OG_DILLERI: Record<Dil, string> = { tr: 'tr_TR', en: 'en_GB', ar: 'ar_AR', ku: 'ku_TR', zza: 'zza_TR' }

// Paylaşım görselinin ölçüsü: medyadaki `og` boyutu (1200 × 630 JPEG; WhatsApp önizlemesi 600 KB altı ister).
export const OG_GENISLIK = 1200
export const OG_YUKSEKLIK = 630

// Hiçbir görsel yoksa paket görseli (`public/varsayilan`).
const PAKET_PAYLASIM_GORSELI = 'paylasim-1200x630.png'

export function mutlakAdres(adres: string, kok: string): string {
  return adres.startsWith('/') ? `${kok}${adres}` : adres
}

export type OgGorseli = { url: string; width: number; height: number; alt: string }

// Adaylar öncelik sırasıyla verilir (kayıt SEO görseli → sayfa başlık görseli → Görünüm ve düzen paylaşım görseli). `og` boyutu olmayan aday
// (SVG, 1200 px'ten küçük kaynak, paket görseli) atlanır: özgün dosya paylaşımda ağır ve yanlış oranlı olurdu. Hepsi yoksa paket görseli.
export function ogGorseli(adaylar: readonly (PublicGorsel | null | undefined)[], kok: string, yedekAlt: string): OgGorseli {
  const aday = adaylar.find((g): g is PublicGorsel & { ogUrl: string } => typeof g?.ogUrl === 'string' && g.ogUrl !== '')
  if (aday) return { url: mutlakAdres(aday.ogUrl, kok), width: OG_GENISLIK, height: OG_YUKSEKLIK, alt: aday.alt || yedekAlt }
  return { url: mutlakAdres(varsayilanGorselYolu(PAKET_PAYLASIM_GORSELI), kok), width: OG_GENISLIK, height: OG_YUKSEKLIK, alt: yedekAlt }
}

export type SeoBaglam = {
  /** Sitenin kök adresi (`siteUrl()`), sonda eğik çizgi yok. */
  kok: string
  yayindaDiller: readonly Dil[]
  siteAdi: string
  /** `meta.titleTemplate`: "{page} · Niyazi Mısri Kültür Vakfı". */
  baslikSablonu: (sayfa: string) => string
}

export type SeoGirdi = {
  dil: Dil
  /** Dil öneksiz adres (`/duyurular/ornek`); ana sayfa `/`. */
  yol: string
  /** Yalın sayfa adı (`og:title` ve şablonun içi). Ana sayfada `mutlakBaslik` verilir. */
  baslik: string
  /** Şablonsuz başlık (ana sayfa). */
  mutlakBaslik?: string
  aciklama?: string | null
  /** Paylaşım görseli adayları, öncelik sırasıyla. */
  gorseller?: readonly (PublicGorsel | null | undefined)[]
  /** İçeriği `tamam` olan diller; kaydı olmayan sayfada null (yayındaki her dil uygundur). */
  tamamDiller: readonly Dil[] | null
  tur?: 'website' | 'article'
}

export function seoCiktisi(girdi: SeoGirdi, baglam: SeoBaglam): Metadata {
  const { dil, yol } = girdi
  const { kok } = baglam
  const diller = uygunDiller(baglam.yayindaDiller, girdi.tamamDiller)
  const adres = dilAdresi(kok, dil, yol)
  const aciklama = girdi.aciklama?.trim() ? girdi.aciklama : undefined
  const gorsel = ogGorseli(girdi.gorseller ?? [], kok, baglam.siteAdi)
  const basliklar = girdi.mutlakBaslik ? { absolute: girdi.mutlakBaslik } : baglam.baslikSablonu(girdi.baslik)
  return {
    title: basliklar,
    ...(aciklama ? { description: aciklama } : {}),
    // Canonical sayfanın kendi adresidir: çevirisi `tamam` olmayan dil yalnızca hreflang ve haritadan çıkar (indekslenebilir Türkçe yedek içerik).
    alternates: { canonical: adres, languages: dilAlternatifleri(kok, yol, diller) },
    openGraph: {
      type: girdi.tur ?? 'website',
      title: girdi.baslik,
      ...(aciklama ? { description: aciklama } : {}),
      url: adres,
      siteName: baglam.siteAdi,
      locale: OG_DILLERI[dil],
      alternateLocale: diller.filter((d) => d !== dil).map((d) => OG_DILLERI[d]),
      images: [gorsel],
    },
    twitter: { card: 'summary_large_image', title: girdi.baslik, ...(aciklama ? { description: aciklama } : {}), images: [gorsel.url] },
  }
}

// Hazırlık ortamı (`staging`) ve taslak önizleme indekslenmez; geliştirme ve üretim indekslenebilir (Lighthouse SEO yerelde ölçülebilsin; docs/09).
export function robotsKurali(ortam: AppOrtami, taslak: boolean): Metadata['robots'] | undefined {
  return ortam === 'staging' || taslak ? { index: false, follow: false } : undefined
}
