import type { Metadata } from 'next'
import { getTranslations, setRequestLocale } from 'next-intl/server'
import { Suspense } from 'react'
import { PageHero } from '@/components/sayfa/PageHero'
import { TakvimBandi } from '@/components/sayfa/TakvimBandi'
import { Button } from '@/components/ui/Button'
import { haftaAraligi } from '@/lib/ders-takvimi'
import type { Dil } from '@/lib/diller'
import { liveLocaleOrRedirect } from '@/lib/dil-sunucu'
import { ayarlariOku, gorunumOku } from '@/lib/duzen-verisi'
import { guvenliOku } from '@/lib/guvenli-bolum'
import { now } from '@/lib/now'
import { toPublicAyarlar, type PublicDers, type PublicMedrese, type PublicTakvimNotu } from '@/lib/public-dto'
import { dersler as dersleriOku, medreseler as medreseleriOku, takvimNotlari } from '@/lib/queries'
import { gunEkle } from '@/lib/tarih'
import { sayfaMetadata } from '@/lib/seo-metadata'
import { taslakKipi } from '@/lib/taslak'
import { TakvimeAboneOl } from '@/sections/home/DersKartlari'
import { DersPaneli } from '@/sections/programlar/DersPaneli'
import { ProgramlarIstemci, ProgramlarVarsayilan } from '@/sections/programlar/ProgramlarIstemci'
import { programDersi, programNotu, type MedreseEkBilgisi } from '@/sections/programlar/program-verisi'

export const revalidate = 3600

// Takvim notları: bu haftanın pazartesisinden başlayarak 8 hafta (docs/04-sayfalar/04-programlar.md → "Oturum hesabı").
const NOT_PENCERESI_HAFTA = 8

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }): Promise<Metadata> {
  const { locale } = await params
  // Geçersiz dil kodu düzende `notFound()` olur; burada yalnızca meta veri için kullanılır. Kaydı olmayan sayfa: yayındaki her dil uygundur.
  const dil = locale as Dil
  const [t, tSayfa] = await Promise.all([getTranslations({ locale: dil, namespace: 'meta' }), getTranslations({ locale: dil, namespace: 'programs' })])
  return sayfaMetadata({ locale, yol: '/programlar', baslik: t('pages.programs'), aciklama: tSayfa('lead'), sayfaGorseli: 'programsHero', tamamDiller: null })
}

export default async function ProgramlarSayfasi({ params }: { params: Promise<{ locale: string }> }) {
  const { locale: istenen } = await params
  const locale = await liveLocaleOrRedirect(istenen, '/programlar')
  setRequestLocale(locale)
  const dil: Dil = locale
  const taslak = await taslakKipi()
  const an = now()
  const hafta = haftaAraligi(an)
  const aralik = { baslangic: hafta.baslangic, bitis: gunEkle(hafta.baslangic, NOT_PENCERESI_HAFTA * 7 - 1) }

  // Her okuma yalıtılır (docs/12 → "Dayanıklı gösterim"): biri düşerse ilgili alan boş gelir, sayfa çizilir (boş durum).
  const [t, tNav, tEylem, gorunum, ayarlar, dersListesi, medreseListesi, notListesi] = await Promise.all([
    getTranslations('programs'),
    getTranslations('nav'),
    getTranslations('actions'),
    gorunumOku(dil, taslak),
    guvenliOku('ayarlar', () => ayarlariOku(dil, taslak), toPublicAyarlar({}, dil, null)),
    guvenliOku<PublicDers[]>('programlar-dersler', () => dersleriOku({ dil, taslak }), []),
    guvenliOku<PublicMedrese[]>('programlar-medreseler', () => medreseleriOku({ dil, taslak }), []),
    guvenliOku<PublicTakvimNotu[]>('programlar-notlar', () => takvimNotlari({ dil, taslak }, aralik), []),
  ])

  // İstemciye yalnızca bu dönüştürücülerin çıktısı gider: ham ders/medrese belgesi, koordinat ve açık adres geçmez.
  const medreseHaritasi = new Map<string, MedreseEkBilgisi>(medreseListesi.map((m) => [m.slug, { slug: m.slug, hasLocation: m.hasLocation, whatsapp: m.whatsapp }]))
  const dersler = dersListesi.map((d) => programDersi(d, medreseHaritasi, ayarlar))
  const notlar = notListesi.map(programNotu)
  const veri = { an: an.toISOString(), dersler, notlar, egitimDonemi: ayarlar.educationTerm }

  const bant = (
    <TakvimBandi baslik={t('bandTitle')} metin={t('bandText')} gorsel={gorunum.pageImages.bandImage} simge="calplus">
      <TakvimeAboneOl variant="gold">{tEylem('subscribeCalendar')}</TakvimeAboneOl>
      <Button href="/kayit-ve-iletisim#kayit" variant="ghost" className="max-md:h-[52px] max-md:w-full">
        {t('apply')}
      </Button>
    </TakvimBandi>
  )

  return (
    <>
      <PageHero yuva="programsHero" gorsel={gorunum.pageImages.programsHero} eyebrow={t('eyebrow')} title={t('title')} lead={t('lead')} ekmek={[{ ad: tNav('home'), href: '/' }, { ad: t('title') }]} />
      {/* Sunucu sayfası `searchParams` okumaz; filtreler istemcide. Yedek = aynı görünümün varsayılan filtreli hâli. */}
      <Suspense fallback={<ProgramlarVarsayilan {...veri}>{bant}</ProgramlarVarsayilan>}>
        <ProgramlarIstemci {...veri}>{bant}</ProgramlarIstemci>
      </Suspense>
      <Suspense fallback={null}>
        <DersPaneli dersler={dersler} an={veri.an} />
      </Suspense>
    </>
  )
}
