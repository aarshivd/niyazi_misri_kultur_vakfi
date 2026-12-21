import type { Metadata } from 'next'
import { getTranslations, setRequestLocale } from 'next-intl/server'
import { CeviriNotu } from '@/components/icerik/CeviriNotu'
import { RichText } from '@/components/icerik/RichText'
import { PageHero } from '@/components/sayfa/PageHero'
import { SisZemin } from '@/components/ui/SisZemin'
import type { Dil } from '@/lib/diller'
import { liveLocaleOrRedirect } from '@/lib/dil-sunucu'
import { yasalOku } from '@/lib/duzen-verisi'
import { sayfaMetadata } from '@/lib/seo-metadata'
import { taslakKipi } from '@/lib/taslak'
import { tamTarih } from '@/sections/duyurular/tarih-metni'

export type YasalAnahtar = 'kvkk' | 'cookies' | 'imprint'

// Adres → `admin-settings.legal` alanı ve sayfa adı anahtarı (`meta.pages.*`).
const YOLLAR: Record<YasalAnahtar, string> = { kvkk: '/kvkk', cookies: '/cerez-politikasi', imprint: '/kunye' }

export async function yasalMetadata(locale: string, anahtar: YasalAnahtar): Promise<Metadata> {
  const dil = locale as Dil
  const t = await getTranslations({ locale: dil, namespace: 'meta' })
  // Çeviri durumu (hreflang) için okunur; okunamazsa yalnızca Türkçe bildirilir (meta veri sayfayı düşürmez).
  const yasal = await yasalOku(dil, await taslakKipi()).catch(() => null)
  return sayfaMetadata({ locale, yol: YOLLAR[anahtar], baslik: t(`pages.${anahtar}`), tamamDiller: yasal?.ceviriTamam ?? ['tr'] })
}

// docs/04-sayfalar/08: duyuru ayrıntısının parçalarıyla kurulan yasal sayfa gövdesi (desenli başlık + açık zeminde tek sütun metin).
// Metin yayında yoksa (ya da alan boşsa) başlık kalır, gövde çizilmez. Okuma HATASI ise yutulmaz (duyuru ayrıntısı gibi `guvenliOku` yok): hata verirse
// sayfa üretilmez ve son iyi önbellek korunur; yutulsaydı boş gövdeli sayfa başarılı çizim olarak bir saat önbelleğe girerdi.
export async function YasalSayfa({ locale: istenen, anahtar }: { locale: string; anahtar: YasalAnahtar }) {
  const locale = await liveLocaleOrRedirect(istenen, YOLLAR[anahtar])
  setRequestLocale(locale)
  const dil: Dil = locale
  const taslak = await taslakKipi()

  const [t, tNav, tMeta, yasal] = await Promise.all([
    getTranslations('common'),
    getTranslations('nav'),
    getTranslations('meta'),
    yasalOku(dil, taslak),
  ])

  const baslik = tMeta(`pages.${anahtar}`)
  const metin = yasal[anahtar]

  return (
    <>
      <PageHero
        tur="patx"
        makale
        solma="acik"
        title={baslik}
        ekmek={[{ ad: tNav('home'), href: '/' }, { ad: baslik }]}
        meta={yasal.updatedAt ? <span>{t('lastUpdated', { date: tamTarih(yasal.updatedAt, dil) })}</span> : undefined}
      />

      <section className="relative bg-mist pt-12 pb-16 text-ink md:pb-20">
        <SisZemin />
        <div className="wrap">
          <div className="max-w-[760px] min-w-0">
            {metin && (
              <>
                {yasal.ceviriNotu && <CeviriNotu dil={dil} />}
                {/* Türkçeye düşen metin `RichText` içinde `lang="tr"` ile işaretlenir (Arapçada ayrıca `dir="ltr"`) */}
                <RichText metin={metin} dil={dil} tur="makale" />
              </>
            )}
          </div>
        </div>
      </section>
    </>
  )
}
