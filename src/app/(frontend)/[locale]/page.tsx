import type { Metadata } from 'next'
import { getTranslations, setRequestLocale } from 'next-intl/server'
import type { ReactElement } from 'react'
import { siteUrl } from '@/lib/config'
import { organizasyonLd } from '@/lib/json-ld'
import { anaSayfaDuzeni } from '@/lib/ana-sayfa-duzeni'
import type { Bolum } from '@/lib/ana-sayfa-bolumleri'
import type { Dil } from '@/lib/diller'
import { liveLocaleOrRedirect } from '@/lib/dil-sunucu'
import { ayarlariOku, gorunumOku } from '@/lib/duzen-verisi'
import { now } from '@/lib/now'
import { sayfaMetadata } from '@/lib/seo-metadata'
import { taslakKipi } from '@/lib/taslak'
import type { HomeCtx } from '@/sections/home/baglam'
import { JsonLd } from '@/components/sayfa/JsonLd'
import { HomeFlow } from '@/sections/home/HomeFlow'
import { HomeHero } from '@/sections/home/HomeHero'
import { HomeLessons } from '@/sections/home/HomeLessons'
import { HomeMadrasas } from '@/sections/home/HomeMadrasas'
import { HomeQuotes } from '@/sections/home/HomeQuotes'
import { HomeRegistration } from '@/sections/home/HomeRegistration'
import { HomeRisale } from '@/sections/home/HomeRisale'
import { HomeServices } from '@/sections/home/HomeServices'

// Sayfa ilk ziyarette üretilip önbelleğe alınır (ISR); saate bağlı değerler istemcide yüklenince güncellenir.
export const revalidate = 3600

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }): Promise<Metadata> {
  const { locale } = await params
  // Geçersiz dil kodu düzende `notFound()` olur; burada yalnızca meta veri için kullanılır. Ana sayfanın giriş metni `homeDescription`'dır.
  const t = await getTranslations({ locale: locale as Dil, namespace: 'meta' })
  return sayfaMetadata({ locale, yol: '/', anaSayfa: true, aciklama: t('homeDescription'), tamamDiller: null })
}

// Ana gösterimden sonraki bölümler; sıra ve görünürlük Görünüm ve düzen → `homeSections`'tan (docs/12 → "Ana sayfa bölümleri").
const BOLUMLER: Record<Bolum, (ctx: HomeCtx) => Promise<ReactElement | null>> = {
  risale: HomeRisale,
  kayit: HomeRegistration,
  dersler: HomeLessons,
  hizmetler: HomeServices,
  medreseler: HomeMadrasas,
  akis: HomeFlow,
  vecize: HomeQuotes,
}

export default async function AnaSayfa({ params }: { params: Promise<{ locale: string }> }) {
  const { locale: istenen } = await params
  const locale = await liveLocaleOrRedirect(istenen, '/')
  setRequestLocale(locale)
  const dil: Dil = locale

  const taslak = await taslakKipi()
  const [gorunum, ayarlar, t, tTopStrip] = await Promise.all([
    gorunumOku(dil, taslak),
    ayarlariOku(dil, taslak),
    getTranslations({ locale, namespace: 'meta' }),
    getTranslations({ locale, namespace: 'topStrip' }),
  ])
  const duzen = anaSayfaDuzeni(gorunum.homeSections)
  const an = now()
  const ctx = { dil, taslak, an, gorunum, ayarlar }

  // `Organization` yapısal verisi: yalnızca herkese açık alanlar (ad, adres, logo, sosyal bağlantılar). Konum ve numara yazılmaz.
  const kok = siteUrl()
  const sosyal = [ayarlar.social.youtube, ayarlar.social.instagram, ayarlar.social.x, ayarlar.social.facebook, ayarlar.whatsappChannel]
  // Adres yalnızca ilçe ve şehir (docs/04/00): mahalle, açık adres ve koordinat yapısal veriye girmez. Merkez medrese yoksa adres yazılmaz.
  const jsonLd = organizasyonLd({
    ad: t('siteName'),
    url: `${kok}/${locale}`,
    logo: `${kok}${gorunum.logo.url}?v=${gorunum.logo.version}`,
    sosyal,
    ilce: ayarlar.headquarters?.districtName || null,
    sehir: tTopStrip('city'),
  })

  return (
    <>
      <HomeHero {...ctx} ilk={false} heroFade={duzen.heroFade} />
      {duzen.sira.map((bolum) => {
        const Bolum = BOLUMLER[bolum]
        return <Bolum key={bolum} {...ctx} ilk={bolum === duzen.ilk} />
      })}
      <JsonLd veri={jsonLd} />
    </>
  )
}
