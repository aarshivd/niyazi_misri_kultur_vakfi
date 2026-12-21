import type { Metadata } from 'next'
import { getTranslations, setRequestLocale } from 'next-intl/server'
import { Suspense } from 'react'
import { PageHero } from '@/components/sayfa/PageHero'
import { vapidPublicKey, visualTest } from '@/lib/config'
import type { Dil } from '@/lib/diller'
import { liveLocaleOrRedirect } from '@/lib/dil-sunucu'
import { ayarlariOku } from '@/lib/duzen-verisi'
import { guvenliOku } from '@/lib/guvenli-bolum'
import { now } from '@/lib/now'
import { toPublicAyarlar, type PublicDers, type PublicDuyuru } from '@/lib/public-dto'
import { dersler as dersleriOku, duyuruListesi } from '@/lib/queries'
import { sayfaMetadata } from '@/lib/seo-metadata'
import { taslakKipi } from '@/lib/taslak'
import { DuyurularIstemci, DuyurularVarsayilan } from '@/sections/duyurular/DuyurularIstemci'
import { duyuruKarti } from '@/sections/duyurular/duyuru-verisi'
import { yaklasanEtkinlikler } from '@/sections/duyurular/etkinlikler'
import { EN_FAZLA_DUYURU } from '@/sections/duyurular/filtre'

export const revalidate = 3600

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }): Promise<Metadata> {
  const { locale } = await params
  // Geçersiz dil kodu düzende `notFound()` olur; burada yalnızca meta veri için kullanılır. Kaydı olmayan sayfa: yayındaki her dil uygundur.
  const dil = locale as Dil
  const [t, tSayfa] = await Promise.all([getTranslations({ locale: dil, namespace: 'meta' }), getTranslations({ locale: dil, namespace: 'announcements' })])
  return sayfaMetadata({ locale, yol: '/duyurular', baslik: t('pages.announcements'), aciklama: tSayfa('lead'), tamamDiller: null })
}

export default async function DuyurularSayfasi({ params }: { params: Promise<{ locale: string }> }) {
  const { locale: istenen } = await params
  const locale = await liveLocaleOrRedirect(istenen, '/duyurular')
  setRequestLocale(locale)
  const dil: Dil = locale
  const taslak = await taslakKipi()
  const an = now()

  // Her okuma yalıtılır (docs/12 → "Dayanıklı gösterim"): biri düşerse ilgili alan boş gelir, sayfa çizilir (boş durum).
  const [t, tNav, ayarlar, duyurular, dersListesi] = await Promise.all([
    getTranslations('announcements'),
    getTranslations('nav'),
    guvenliOku('ayarlar', () => ayarlariOku(dil, taslak), toPublicAyarlar({}, dil, null)),
    guvenliOku<PublicDuyuru[]>('duyurular-liste', () => duyuruListesi({ dil, taslak }, EN_FAZLA_DUYURU), []),
    guvenliOku<PublicDers[]>('duyurular-dersler', () => dersleriOku({ dil, taslak }), []),
  ])

  // İstemciye yalnızca bu dönüştürücülerin çıktısı gider: duyuru gövdesi, özet bilgi kutusu, program ve medrese geçmez.
  const veri = {
    an: an.toISOString(),
    kartlar: duyurular.map(duyuruKarti),
    etkinlikler: yaklasanEtkinlikler(dersListesi, an),
    kanalUrl: ayarlar.whatsappChannel,
    visualTest: visualTest(),
    vapidKey: vapidPublicKey(),
  }

  return (
    <>
      <PageHero tur="patx" eyebrow={t('eyebrow')} title={t('title')} lead={t('lead')} ekmek={[{ ad: tNav('home'), href: '/' }, { ad: t('title') }]} />
      {/* Sunucu sayfası `searchParams` okumaz; süzgeçler istemcide. Yedek = aynı görünümün süzgeçsiz hâli. */}
      <Suspense fallback={<DuyurularVarsayilan {...veri} />}>
        <DuyurularIstemci {...veri} />
      </Suspense>
    </>
  )
}
