import type { MetadataRoute } from 'next'
import { appEnv, siteUrl } from '@/lib/config'
import { siteHaritasiVerisi } from '@/lib/queries'
import { siteHaritasiGirdileri } from '@/lib/site-haritasi'

// Site haritası (docs/04-sayfalar/00 → "SEO ve paylaşım"): yayındaki diller ve çevirisi tamam olan içerik; taslak, çöp kutusu ve kapalı dil yok.
// Derlemede veritabanı olmadığı için her istekte üretilir; arama motoru çok sık istemez (Cloudflare önbelleği, docs/09).
export const dynamic = 'force-dynamic'

// Sitemap protokolü dosya başına en çok 50.000 adrese izin verir.
const EN_FAZLA_ADRES = 50_000

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  // Hazırlık ortamı indekslenmez (robots.txt de her şeyi kapatır).
  if (appEnv() === 'staging') return []
  try {
    const girdiler = siteHaritasiGirdileri(siteUrl(), await siteHaritasiVerisi())
    if (girdiler.length > EN_FAZLA_ADRES) {
      console.error(`sitemap: ${girdiler.length} adres var, ilk ${EN_FAZLA_ADRES} listelendi`)
      return girdiler.slice(0, EN_FAZLA_ADRES)
    }
    return girdiler
  } catch (hata) {
    // Günlüğe yalnızca hata türü; yeniden fırlatılır (500): boş bir 200 siteyi boşalmış gösterirdi.
    console.error('sitemap: üretilemedi', hata instanceof Error ? hata.name : 'bilinmeyen hata')
    throw hata
  }
}
