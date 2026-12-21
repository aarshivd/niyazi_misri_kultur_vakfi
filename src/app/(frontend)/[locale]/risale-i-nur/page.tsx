import type { Metadata } from 'next'
import { getTranslations, setRequestLocale } from 'next-intl/server'
import { PageHero } from '@/components/sayfa/PageHero'
import { SubNav } from '@/components/sayfa/SubNav'
import { Button } from '@/components/ui/Button'
import type { Dil } from '@/lib/diller'
import { liveLocaleOrRedirect } from '@/lib/dil-sunucu'
import { gorunumOku, risaleOku } from '@/lib/duzen-verisi'
import { guvenliOku } from '@/lib/guvenli-bolum'
import { toPublicRisale } from '@/lib/public-dto'
import { eserler as eserleriOku } from '@/lib/queries'
import { sayfaMetadata } from '@/lib/seo-metadata'
import { taslakKipi } from '@/lib/taslak'
import { dilOznitelikleri } from '@/lib/yerel-gosterim'
import { RisaleBaslangic } from '@/sections/risale/RisaleBaslangic'
import { RisaleBediuzzaman } from '@/sections/risale/RisaleBediuzzaman'
import { RisaleDersler } from '@/sections/risale/RisaleDersler'
import { RisaleEserler } from '@/sections/risale/RisaleEserler'
import { RisaleIcerik } from '@/sections/risale/RisaleIcerik'
import { RisaleKemer } from '@/sections/risale/RisaleKemer'
import { RisaleNedir } from '@/sections/risale/RisaleNedir'
import { RisaleTarihce } from '@/sections/risale/RisaleTarihce'

export const revalidate = 3600

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }): Promise<Metadata> {
  const { locale } = await params
  // Geçersiz dil kodu düzende `notFound()` olur; burada yalnızca meta veri için kullanılır.
  const dil = locale as Dil
  const [t, sayfa] = await Promise.all([
    getTranslations({ locale: dil, namespace: 'meta' }),
    guvenliOku('risale-meta', async () => risaleOku(dil, await taslakKipi()), toPublicRisale(null, dil)),
  ])
  // Sayfa başlığı: SEO alanı → arayüzdeki sayfa adı; açıklama: SEO alanı → sayfanın giriş metni (docs/04/00 → "SEO ve paylaşım").
  return sayfaMetadata({
    locale,
    yol: '/risale-i-nur',
    baslik: sayfa.seo.title?.text ?? t('pages.risale'),
    aciklama: sayfa.seo.description?.text ?? sayfa.heroLead?.text,
    gorseller: [sayfa.seo.image],
    tamamDiller: sayfa.ceviriTamam,
  })
}

export default async function RisaleSayfasi({ params }: { params: Promise<{ locale: string }> }) {
  const { locale: istenen } = await params
  const locale = await liveLocaleOrRedirect(istenen, '/risale-i-nur')
  setRequestLocale(locale)
  const dil: Dil = locale
  const taslak = await taslakKipi()

  const [t, tNav, gorunum, sayfa, tumEserler] = await Promise.all([
    getTranslations('risale'),
    getTranslations('nav'),
    gorunumOku(dil, taslak),
    // Bir verinin okunamaması sayfanın geri kalanını düşürmez: ilgili bölüm boş çizilir (docs/12 → "Dayanıklı gösterim").
    guvenliOku('risale-sayfasi', () => risaleOku(dil, taslak), toPublicRisale(null, dil)),
    guvenliOku('eserler', () => eserleriOku({ dil, taslak }), []),
  ])

  const eserler = tumEserler.filter((e) => e.kind === 'eser')
  const baslangiclar = tumEserler.filter((e) => e.kind === 'baslangic')

  const ogeler = [
    { id: 'nedir', ad: t('subnav.whatIs') },
    { id: 'bediuzzaman', ad: t('subnav.author') },
    { id: 'tarihce', ad: t('subnav.history') },
    { id: 'eserler', ad: t('subnav.works') },
    { id: 'baslangic', ad: t('subnav.start') },
    { id: 'dersler', ad: t('subnav.lessons') },
  ]

  return (
    <>
      <PageHero
        tur="split"
        sag={<RisaleKemer gorsel={gorunum.pageImages.risaleImage} />}
        eyebrow={t('eyebrow')}
        title={t('title')}
        lead={sayfa.heroLead?.text}
        leadOznitelik={sayfa.heroLead ? dilOznitelikleri(sayfa.heroLead, dil) : undefined}
        ekmek={[{ ad: tNav('home'), href: '/' }, { ad: t('title') }]}
      >
        <Button href="#baslangic" variant="gold" iconEnd="arrow" className="max-md:h-[50px]!">
          {t('whereToStart')}
        </Button>
        <Button href="/programlar" variant="ghost" className="max-md:h-[50px]!">
          {t('joinLesson')}
        </Button>
      </PageHero>
      <SubNav ogeler={ogeler} eylem={{ href: '/programlar', ad: t('joinLesson') }} />
      <RisaleNedir dil={dil} sayfa={sayfa} />
      <RisaleIcerik dil={dil} sayfa={sayfa} />
      <RisaleBediuzzaman dil={dil} sayfa={sayfa} />
      <RisaleTarihce dil={dil} sayfa={sayfa} />
      <RisaleEserler dil={dil} eserler={eserler} />
      <RisaleBaslangic dil={dil} sayfa={sayfa} eserler={baslangiclar} />
      <RisaleDersler dil={dil} sayfa={sayfa} />
    </>
  )
}
