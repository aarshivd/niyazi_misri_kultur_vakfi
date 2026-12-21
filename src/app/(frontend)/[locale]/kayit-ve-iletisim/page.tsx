import type { Metadata } from 'next'
import { getTranslations, setRequestLocale } from 'next-intl/server'
import { Suspense } from 'react'
import { AdimListesi } from '@/components/sayfa/AdimListesi'
import { PageHero } from '@/components/sayfa/PageHero'
import { SubNav } from '@/components/sayfa/SubNav'
import { Button } from '@/components/ui/Button'
import { SectionHeader } from '@/components/ui/SectionHeader'
import { SisZemin } from '@/components/ui/SisZemin'
import type { Dil } from '@/lib/diller'
import { liveLocaleOrRedirect } from '@/lib/dil-sunucu'
import { ayarlariOku, gorunumOku } from '@/lib/duzen-verisi'
import { guvenliOku } from '@/lib/guvenli-bolum'
import { now } from '@/lib/now'
import { numaraGirildiMi } from '@/lib/telefon'
import { whatsappBaglantisi } from '@/lib/whatsapp'
import {
  toPublicAyarlar,
  toPublicGorunum,
  type PublicGorunum,
  type PublicIletisim,
  type PublicProgram,
} from '@/lib/public-dto'
import { iletisimNoktalari, programlar as programlariOku } from '@/lib/queries'
import { sayfaMetadata } from '@/lib/seo-metadata'
import { taslakKipi } from '@/lib/taslak'
import { GenelIletisim } from '@/sections/kayit/GenelIletisim'
import { kayitProgramiVerisi, kayitSorumlusuVerisi } from '@/sections/kayit/kayit-verisi'
import { KayitSecici, KayitSeciciVarsayilan } from '@/sections/kayit/KayitSecici'
import { SikSorulanlar } from '@/sections/kayit/SikSorulanlar'

export const revalidate = 3600

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }): Promise<Metadata> {
  const { locale } = await params
  // Geçersiz dil kodu düzende `notFound()` olur; burada yalnızca meta veri için kullanılır. Kaydı olmayan sayfa: yayındaki her dil uygundur.
  const dil = locale as Dil
  const [t, tSayfa] = await Promise.all([getTranslations({ locale: dil, namespace: 'meta' }), getTranslations({ locale: dil, namespace: 'registration' })])
  return sayfaMetadata({ locale, yol: '/kayit-ve-iletisim', baslik: t('pages.registration'), aciklama: tSayfa('lead'), sayfaGorseli: 'registrationHero', tamamDiller: null })
}

export default async function KayitVeIletisimSayfasi({
  params,
}: {
  params: Promise<{ locale: string }>
}) {
  const { locale: istenen } = await params
  const locale = await liveLocaleOrRedirect(istenen, '/kayit-ve-iletisim')
  setRequestLocale(locale)
  const dil: Dil = locale
  const taslak = await taslakKipi()
  const an = now()
  const secenek = { dil, taslak }

  // Her okuma yalıtılır (docs/12 → "Dayanıklı gösterim"): biri düşerse ilgili alan boş gelir, sayfa çizilir.
  const [t, tNav, tWa, gorunum, ayarlar, programListesi, iletisimListesi] = await Promise.all([
    getTranslations('registration'),
    getTranslations('nav'),
    getTranslations('whatsapp'),
    guvenliOku<PublicGorunum>('gorunum', () => gorunumOku(dil, taslak), toPublicGorunum(null, dil)),
    guvenliOku('ayarlar', () => ayarlariOku(dil, taslak), toPublicAyarlar({}, dil, null)),
    guvenliOku<PublicProgram[]>('kayit-programlari', () => programlariOku(secenek), []),
    guvenliOku<PublicIletisim[]>('iletisim-noktalari', () => iletisimNoktalari(secenek), []),
  ])

  // İstemciye yalnızca bu dönüştürücülerin çıktısı gider (yayın onayı DTO'da uygulanmıştır).
  const veri = {
    programlar: programListesi.map(kayitProgramiVerisi),
    sorumlular: iletisimListesi.map(kayitSorumlusuVerisi),
    genelHat: { phone: ayarlar.contact.phone, whatsapp: ayarlar.contact.whatsapp },
    anISO: an.toISOString(),
  }

  // Kayıt programı yoksa (okunamadı ya da yayında yok) "Kayıt" bölümü çizilmez: gezinme ve düğme de çıkmaz (hedefsiz bağlantı olmasın).
  const programVar = veri.programlar.length > 0
  const ogeler = [
    ...(programVar ? [{ id: 'kayit', ad: t('subnav.register') }] : []),
    { id: 'iletisim', ad: t('subnav.general') },
    ...(ayarlar.faq.length > 0 ? [{ id: 'sss', ad: t('subnav.faq') }] : []),
  ]

  // Sağdaki "WhatsApp Hattı": genel hat; numara yer tutucuysa bağlantısız ama görünür, boşsa çizilmez.
  const genelWa = numaraGirildiMi(ayarlar.contact.whatsapp)
    ? {
        href: whatsappBaglantisi(ayarlar.contact.whatsapp, tWa('general')),
        ad: t('subnav.whatsappLine'),
        simge: 'wa' as const,
        yeniSekme: true,
      }
    : undefined

  return (
    <>
      <PageHero
        yuva="registrationHero"
        gorsel={gorunum.pageImages.registrationHero}
        eyebrow={t('eyebrow')}
        title={t('title')}
        lead={t('lead')}
        ekmek={[{ ad: tNav('home'), href: '/' }, { ad: t('title') }]}
      >
        {programVar && (
          <Button href="#kayit" iconEnd="arrow">
            {t('registerCta')}
          </Button>
        )}
        <Button href="#iletisim" variant="ghost">
          {t('generalCta')}
        </Button>
      </PageHero>
      <SubNav ogeler={ogeler} eylem={genelWa} />

      {programVar && (
        <section
          id="kayit"
          aria-labelledby="kayit-baslik"
          className="relative scroll-mt-[117px] bg-mist py-16 text-ink md:scroll-mt-[65px] md:py-20"
        >
          <SisZemin />
          <div className="wrap relative">
            <SectionHeader
              eyebrow={t('stepsEyebrow')}
              title={t('stepsTitle')}
              intro={t('stepsLead')}
              tone="light"
              titleId="kayit-baslik"
            />
            {/* .ksteps */}
            <AdimListesi
              className="mb-6 md:mb-[34px]"
              adimlar={(['step1', 'step2', 'step3'] as const).map((a) => ({ baslik: t(`${a}Title`), metin: t(`${a}Text`) }))}
            />
            {/* Sunucu sayfası `searchParams` okumaz; seçim istemcide. Yedek = aynı görünümün varsayılan seçimli hâli. */}
            <Suspense fallback={<KayitSeciciVarsayilan {...veri} />}>
              <KayitSecici {...veri} />
            </Suspense>
          </div>
        </section>
      )}

      <GenelIletisim dil={dil} ayarlar={ayarlar} />
      <SikSorulanlar dil={dil} faq={ayarlar.faq} gorsel={gorunum.pageImages.registrationCtaImage} />
    </>
  )
}
