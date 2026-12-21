// Site haritası ve robots (docs/04-sayfalar/00 → "SEO ve paylaşım"; docs/07 → "Arama motorları"). Saf modül: veri `siteHaritasiVerisi()`'nden gelir.
// Tek dosyada her adres kendi dilinde listelenir ve aynı sayfanın dil karşılıklarını `alternates` ile bildirir (docs/07'deki ikinci seçenek).
// Dil kuralı hreflang ile AYNIDIR (`seo-dilleri.ts`): yayındaki ve çevirisi `tamam` olan diller; Türkçe her zaman.
import type { MetadataRoute } from 'next'
import { SABIT_SAYFALAR } from './adresler'
import type { AppOrtami } from './config'
import type { Dil } from './dil-kodlari'
import { dilAdresi, dilAlternatifleri, uygunDiller } from './seo-dilleri'

export type HaritaKaydi = { slug: string; guncelleme: string | null; tamam: readonly Dil[] }
// Tekil kayıt (Vakfımız, Risale-i Nur, Diller ve yasal metinler). Yayımlanmamışsa `tamam` boştur: yalnızca Türkçe.
export type HaritaTekili = { guncelleme: string | null; tamam: readonly Dil[] }

export type SiteHaritasiVerisi = {
  yayindaDiller: readonly Dil[]
  duyurular: readonly HaritaKaydi[]
  sayfalar: readonly HaritaKaydi[]
  vakfimiz: HaritaTekili
  risale: HaritaTekili
  /** `admin-settings`: KVKK, çerez politikası ve künye bu kaydın çeviri durumunu izler. */
  yasal: HaritaTekili
}

// Bir günden küçük ayrıntı gereksiz; milisaniye ayrıca koordinat taramasında (`denetle:konum`) yanlış alarm verebilirdi (`:38.426Z`).
export function tarihSade(deger: string | null | undefined): string | null {
  if (!deger) return null
  const t = new Date(deger)
  return Number.isNaN(t.getTime()) ? null : t.toISOString().replace(/\.\d{3}Z$/, 'Z')
}

type Sayfa = { yol: string; tamam: readonly Dil[] | null; guncelleme: string | null }

function sabitSayfalar(veri: SiteHaritasiVerisi): Sayfa[] {
  const enYeniDuyuru = veri.duyurular.map((d) => tarihSade(d.guncelleme)).filter((t): t is string => t !== null).sort().at(-1) ?? null
  const kayitli: Record<string, { tamam: readonly Dil[]; guncelleme: string | null }> = {
    '/vakfimiz': { tamam: veri.vakfimiz.tamam, guncelleme: tarihSade(veri.vakfimiz.guncelleme) },
    '/risale-i-nur': { tamam: veri.risale.tamam, guncelleme: tarihSade(veri.risale.guncelleme) },
    '/kvkk': { tamam: veri.yasal.tamam, guncelleme: tarihSade(veri.yasal.guncelleme) },
    '/cerez-politikasi': { tamam: veri.yasal.tamam, guncelleme: tarihSade(veri.yasal.guncelleme) },
    '/kunye': { tamam: veri.yasal.tamam, guncelleme: tarihSade(veri.yasal.guncelleme) },
  }
  return SABIT_SAYFALAR.map((yol) => {
    const k = kayitli[yol]
    // Kaydı olmayan sayfalar (ana sayfa, listeler): yayındaki her dil uygundur; tarih yalnızca bilinen yerde yazılır.
    return { yol, tamam: k?.tamam ?? null, guncelleme: k?.guncelleme ?? (yol === '/duyurular' ? enYeniDuyuru : null) }
  })
}

export function siteHaritasiGirdileri(kok: string, veri: SiteHaritasiVerisi): MetadataRoute.Sitemap {
  const sayfalar: Sayfa[] = [
    ...sabitSayfalar(veri),
    ...veri.duyurular.map((d) => ({ yol: `/duyurular/${d.slug}`, tamam: d.tamam, guncelleme: tarihSade(d.guncelleme) })),
    ...veri.sayfalar.map((s) => ({ yol: `/${s.slug}`, tamam: s.tamam, guncelleme: tarihSade(s.guncelleme) })),
  ]
  return sayfalar.flatMap(({ yol, tamam, guncelleme }) => {
    const diller = uygunDiller(veri.yayindaDiller, tamam)
    const alternatifler = dilAlternatifleri(kok, yol, diller)
    return diller.map((dil) => ({
      url: dilAdresi(kok, dil, yol),
      ...(guncelleme ? { lastModified: guncelleme } : {}),
      alternates: { languages: alternatifler },
    }))
  })
}

// Hazırlık ortamı (`staging`) her şeyi kapatır ve site haritası bildirmez (docs/09). Geliştirme ve üretim indekslenebilir.
export function robotsDosyasi(ortam: AppOrtami, kok: string): MetadataRoute.Robots {
  if (ortam === 'staging') return { rules: { userAgent: '*', disallow: '/' } }
  return { rules: { userAgent: '*', allow: '/', disallow: ['/admin', '/api/'] }, sitemap: `${kok}/sitemap.xml` }
}
