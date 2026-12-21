import type { Metadata } from 'next'
import { getTranslations, setRequestLocale } from 'next-intl/server'
import { Suspense } from 'react'
import { PageHero } from '@/components/sayfa/PageHero'
import type { Dil } from '@/lib/diller'
import { liveLocaleOrRedirect } from '@/lib/dil-sunucu'
import { ayarlariOku, gorunumOku } from '@/lib/duzen-verisi'
import { guvenliOku } from '@/lib/guvenli-bolum'
import { now } from '@/lib/now'
import { toPublicAyarlar, type PublicDers, type PublicMedrese } from '@/lib/public-dto'
import { dersler as dersleriOku, medreseler as medreseleriOku } from '@/lib/queries'
import { sayfaMetadata } from '@/lib/seo-metadata'
import { taslakKipi } from '@/lib/taslak'
import { genelWaNumarasi } from '@/sections/home/medrese-verisi'
import { MedresePaneli } from '@/sections/medreseler/MedresePaneli'
import { MedreselerIstemci, MedreselerVarsayilan } from '@/sections/medreseler/MedreselerIstemci'
import { medreseKarti } from '@/sections/medreseler/medrese-verisi'
import { programDersi, type MedreseEkBilgisi } from '@/sections/programlar/program-verisi'

export const revalidate = 3600

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }): Promise<Metadata> {
  const { locale } = await params
  // Geçersiz dil kodu düzende `notFound()` olur; burada yalnızca meta veri için kullanılır. Kaydı olmayan sayfa: yayındaki her dil uygundur.
  const dil = locale as Dil
  const [t, tSayfa] = await Promise.all([getTranslations({ locale: dil, namespace: 'meta' }), getTranslations({ locale: dil, namespace: 'madrasas' })])
  return sayfaMetadata({ locale, yol: '/medreseler', baslik: t('pages.madrasas'), aciklama: tSayfa('lead'), sayfaGorseli: 'madrasasHero', tamamDiller: null })
}

export default async function MedreselerSayfasi({ params }: { params: Promise<{ locale: string }> }) {
  const { locale: istenen } = await params
  const locale = await liveLocaleOrRedirect(istenen, '/medreseler')
  setRequestLocale(locale)
  const dil: Dil = locale
  const taslak = await taslakKipi()
  const an = now()

  // Her okuma yalıtılır (docs/12 → "Dayanıklı gösterim"): biri düşerse ilgili alan boş gelir, sayfa çizilir (boş durum).
  const [t, tNav, tWa, gorunum, ayarlar, medreseListesi, dersListesi] = await Promise.all([
    getTranslations('madrasas'),
    getTranslations('nav'),
    getTranslations('whatsapp'),
    gorunumOku(dil, taslak),
    guvenliOku('ayarlar', () => ayarlariOku(dil, taslak), toPublicAyarlar({}, dil, null)),
    guvenliOku<PublicMedrese[]>('medreseler-medreseler', () => medreseleriOku({ dil, taslak }), []),
    guvenliOku<PublicDers[]>('medreseler-dersler', () => dersleriOku({ dil, taslak }), []),
  ])

  // İstemciye yalnızca bu dönüştürücülerin çıktısı gider: ham medrese/ders belgesi, koordinat ve açık adres geçmez.
  const kartlar = medreseListesi.map((m) => medreseKarti(m, ayarlar, (ad) => tWa('madrasa', { madrasa: ad })))
  const medreseHaritasi = new Map<string, MedreseEkBilgisi>(medreseListesi.map((m) => [m.slug, { slug: m.slug, hasLocation: m.hasLocation, whatsapp: m.whatsapp }]))
  const dersler = dersListesi.map((d) => programDersi(d, medreseHaritasi, ayarlar))
  const veri = { an: an.toISOString(), kartlar, dersler, genelWa: genelWaNumarasi(ayarlar) }

  return (
    <>
      <PageHero
        yuva="madrasasHero"
        gorsel={gorunum.pageImages.madrasasHero}
        eyebrow={t('eyebrow')}
        title={t('title')}
        lead={t('lead')}
        ekmek={[{ ad: tNav('home'), href: '/' }, { ad: t('title') }]}
      />
      {/* Sunucu sayfası `searchParams` okumaz; durum istemcide. Yedek = aynı görünümün süzgeçsiz hâli. */}
      <Suspense fallback={<MedreselerVarsayilan {...veri} />}>
        <MedreselerIstemci {...veri} />
      </Suspense>
      <Suspense fallback={null}>
        <MedresePaneli kartlar={kartlar} dersler={dersler} an={veri.an} />
      </Suspense>
    </>
  )
}
