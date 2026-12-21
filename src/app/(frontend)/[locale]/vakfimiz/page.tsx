import type { Metadata } from 'next'
import { getTranslations, setRequestLocale } from 'next-intl/server'
import { PageHero } from '@/components/sayfa/PageHero'
import { SubNav } from '@/components/sayfa/SubNav'
import type { Dil } from '@/lib/diller'
import { liveLocaleOrRedirect } from '@/lib/dil-sunucu'
import { gorunumOku, vakfimizOku } from '@/lib/duzen-verisi'
import { guvenliOku } from '@/lib/guvenli-bolum'
import { toPublicVakfimiz } from '@/lib/public-dto'
import { yonetimKurulu } from '@/lib/queries'
import { sayfaMetadata } from '@/lib/seo-metadata'
import { taslakKipi } from '@/lib/taslak'
import { VakfimizAmaclar } from '@/sections/vakfimiz/VakfimizAmaclar'
import { VakfimizHizmetler } from '@/sections/vakfimiz/VakfimizHizmetler'
import { VakfimizKurul } from '@/sections/vakfimiz/VakfimizKurul'
import { VakfimizTarihce } from '@/sections/vakfimiz/VakfimizTarihce'

export const revalidate = 3600

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }): Promise<Metadata> {
  const { locale } = await params
  // Geçersiz dil kodu düzende `notFound()` olur; burada yalnızca meta veri için kullanılır.
  const dil = locale as Dil
  const [t, tSayfa, sayfa] = await Promise.all([
    getTranslations({ locale: dil, namespace: 'meta' }),
    getTranslations({ locale: dil, namespace: 'about' }),
    guvenliOku('vakfimiz-meta', async () => vakfimizOku(dil, await taslakKipi()), toPublicVakfimiz(null, dil)),
  ])
  // Sayfa başlığı: SEO alanı → arayüzdeki sayfa adı; açıklama: SEO alanı → sayfanın giriş metni (docs/04/00 → "SEO ve paylaşım").
  return sayfaMetadata({
    locale,
    yol: '/vakfimiz',
    baslik: sayfa.seo.title?.text ?? t('pages.about'),
    aciklama: sayfa.seo.description?.text ?? tSayfa('lead'),
    gorseller: [sayfa.seo.image],
    sayfaGorseli: 'aboutHero',
    tamamDiller: sayfa.ceviriTamam,
  })
}

export default async function VakfimizSayfasi({ params }: { params: Promise<{ locale: string }> }) {
  const { locale: istenen } = await params
  const locale = await liveLocaleOrRedirect(istenen, '/vakfimiz')
  setRequestLocale(locale)
  const dil: Dil = locale
  const taslak = await taslakKipi()

  const [t, tNav, gorunum, sayfa, uyeler] = await Promise.all([
    getTranslations('about'),
    getTranslations('nav'),
    gorunumOku(dil, taslak),
    // Bir verinin okunamaması sayfanın geri kalanını düşürmez: ilgili bölüm boş çizilir (docs/12 → "Dayanıklı gösterim").
    guvenliOku('vakfimiz-sayfasi', () => vakfimizOku(dil, taslak), toPublicVakfimiz(null, dil)),
    guvenliOku('yonetim-kurulu', () => yonetimKurulu({ dil, taslak }), []),
  ])

  const ogeler = [
    { id: 'tarihce', ad: t('subnav.history') },
    { id: 'amac', ad: t('subnav.aims') },
    { id: 'neler', ad: t('subnav.services') },
    { id: 'yonetim', ad: t('subnav.board') },
  ]

  return (
    <>
      <PageHero
        yuva="aboutHero"
        gorsel={gorunum.pageImages.aboutHero}
        eyebrow={t('eyebrow')}
        title={t('title')}
        lead={t('lead')}
        ekmek={[{ ad: tNav('home'), href: '/' }, { ad: t('title') }]}
      />
      <SubNav ogeler={ogeler} eylem={{ href: '/kayit-ve-iletisim#iletisim', ad: t('subnav.contact') }} />
      <VakfimizTarihce dil={dil} sayfa={sayfa} />
      <VakfimizAmaclar dil={dil} sayfa={sayfa} />
      <VakfimizHizmetler dil={dil} sayfa={sayfa} />
      <VakfimizKurul dil={dil} uyeler={uyeler} bant={gorunum.pageImages.bandImage} />
    </>
  )
}
