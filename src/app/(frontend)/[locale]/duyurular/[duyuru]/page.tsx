import type { Metadata } from 'next'
import { notFound, permanentRedirect } from 'next/navigation'
import { getTranslations, setRequestLocale } from 'next-intl/server'
import { cache } from 'react'
import { CeviriNotu } from '@/components/icerik/CeviriNotu'
import { RichText } from '@/components/icerik/RichText'
import { JsonLd } from '@/components/sayfa/JsonLd'
import { PageHero } from '@/components/sayfa/PageHero'
import { CategoryLabel } from '@/components/ui/CategoryLabel'
import { Eyebrow } from '@/components/ui/Eyebrow'
import { Icon } from '@/components/ui/Icon'
import { Photo } from '@/components/ui/Photo'
import { SisZemin } from '@/components/ui/SisZemin'
import { Link } from '@/i18n/navigation'
import { siteUrl } from '@/lib/config'
import { haberLd } from '@/lib/json-ld'
import type { Dil } from '@/lib/diller'
import { liveLocaleOrRedirect } from '@/lib/dil-sunucu'
import { ayarlariOku, gorunumOku } from '@/lib/duzen-verisi'
import { guvenliOku } from '@/lib/guvenli-bolum'
import { dersSaati } from '@/lib/intl'
import { okumaSuresi } from '@/lib/okuma-suresi'
import { toPublicAyarlar, toPublicGorunum, type PublicGorunum, type PublicProgram } from '@/lib/public-dto'
import { digerDuyurular, duyuru as duyuruOkuyucu, programlar as programlariOku } from '@/lib/queries'
import { ogGorseli } from '@/lib/seo'
import { sayfaMetadata } from '@/lib/seo-metadata'
import { taslakKipi } from '@/lib/taslak'
import { numaraGirildiMi, telBaglantisi, telefonGoster } from '@/lib/telefon'
import { whatsappBaglantisi } from '@/lib/whatsapp'
import { DuyuruKarti } from '@/sections/duyurular/DuyuruKarti'
import { duyuruKarti, kategoriMi, type DuyuruKartVerisi } from '@/sections/duyurular/duyuru-verisi'
import { OzetBilgi, type OzetSatiri } from '@/sections/duyurular/OzetBilgi'
import { PaylasBaglantilari } from '@/sections/duyurular/PaylasBaglantilari'
import { tamTarih } from '@/sections/duyurular/tarih-metni'
import { programKartiVerisi, dilOzellikleri } from '@/sections/home/kayit-yardimcilari'

export const revalidate = 3600

// Sayfalar ilk ziyarette üretilip önbelleğe alınır (docs/02): derlemede veritabanına bağlanılmaz.
export function generateStaticParams() {
  return []
}

// `generateMetadata` ve sayfa aynı duyuruyu okur: tek istekte tek sorgu.
const duyuruOku = cache((slug: string, dil: Dil, taslak: boolean) => duyuruOkuyucu(slug, { dil, taslak }))

type Parametreler = { params: Promise<{ locale: string; duyuru: string }> }

export async function generateMetadata({ params }: Parametreler): Promise<Metadata> {
  const { locale, duyuru: slug } = await params
  const dil = locale as Dil
  const sonuc = await duyuruOku(slug, dil, await taslakKipi()).catch(() => null)
  if (sonuc?.tur !== 'bulundu') return {}
  const d = sonuc.duyuru
  // Başlık ve açıklama: SEO alanı → duyurunun kendi başlığı ve özeti; görsel: SEO görseli → kapak (docs/04/00 → "SEO ve paylaşım").
  return sayfaMetadata({
    locale,
    yol: `/duyurular/${d.slug}`,
    baslik: d.seo.title?.text ?? d.title.text,
    aciklama: d.seo.description?.text ?? d.excerpt?.text,
    gorseller: [d.seo.image, d.coverImage],
    tamamDiller: d.ceviriTamam,
    tur: 'article',
  })
}

export default async function DuyuruSayfasi({ params }: Parametreler) {
  const { locale: istenen, duyuru: slug } = await params
  const locale = await liveLocaleOrRedirect(istenen, `/duyurular/${slug}`)
  setRequestLocale(locale)
  const dil: Dil = locale
  const taslak = await taslakKipi()

  // Okuma hatası 404 olarak önbelleğe alınmasın diye `guvenliOku` kullanılmaz: hata fırlar, sayfa üretilmez (yeniden denenir).
  const sonuc = await duyuruOku(slug, dil, taslak)
  if (!sonuc) notFound()
  // Kısa adı değişen duyurunun eski adresi yenisine gider.
  if (sonuc.tur === 'yonlendir') permanentRedirect(`/${locale}/duyurular/${sonuc.slug}`)
  const d = sonuc.duyuru

  const [t, tNav, tKategori, tWa, tBolge, gorunum, ayarlar, programlar, diger] = await Promise.all([
    getTranslations('announcements'),
    getTranslations('nav'),
    getTranslations('categories'),
    getTranslations('whatsapp'),
    getTranslations('regions'),
    guvenliOku<PublicGorunum>('gorunum', () => gorunumOku(dil, taslak), toPublicGorunum(null, dil)),
    guvenliOku('ayarlar', () => ayarlariOku(dil, taslak), toPublicAyarlar({}, dil, null)),
    d.programKey ? guvenliOku<PublicProgram[]>('duyuru-programlar', () => programlariOku({ dil, taslak }), []) : Promise.resolve<PublicProgram[]>([]),
    guvenliOku<DuyuruKartVerisi[]>('diger-duyurular', async () => (await digerDuyurular(d.slug, { dil, taslak }, 3)).map(duyuruKarti), []),
  ])

  const kok = siteUrl()
  const adres = `${kok}/${locale}/duyurular/${d.slug}`
  const kategori = kategoriMi(d.category) ? d.category : null
  const gun = duyuruKarti(d).gun
  const dakika = okumaSuresi(d.content?.text)

  // WhatsApp: kayıt programının varsayılan iletişim noktası, yoksa genel hat. Geçersiz/yer tutucu numara bağlantısız ama görünür.
  const program = d.programKey ? programlar.find((p) => p.key === d.programKey) : undefined
  const genelHat = { phone: ayarlar.contact.phone, whatsapp: ayarlar.contact.whatsapp }
  const wa = program
    ? programKartiVerisi(program, genelHat, tWa('register', { program: program.tabLabel.text, bolge: tBolge('merkezShort') }))
    : {
        waHref: whatsappBaglantisi(genelHat.whatsapp, tWa('general')),
        waVar: numaraGirildiMi(genelHat.whatsapp),
      }

  const telefon = d.summary.phone?.trim() ?? ''
  const satirlar: OzetSatiri[] = [
    ...(d.summary.deadline
      ? [{ simge: 'cal' as const, etiket: t('summaryDeadline'), deger: ozetSonBasvuru(d.summary.deadline, dil) }]
      : []),
    ...(d.summary.term?.text.trim()
      ? [{ simge: 'clock' as const, etiket: t('summaryTerm'), deger: d.summary.term.text, oznitelik: dilOzellikleri(d.summary.term, dil) }]
      : []),
    ...(d.summary.place?.text.trim()
      ? [{ simge: 'pin' as const, etiket: t('summaryPlace'), deger: d.summary.place.text, oznitelik: dilOzellikleri(d.summary.place, dil) }]
      : []),
    ...(telefon !== ''
      ? [{ simge: 'phone' as const, etiket: t('summaryInfo'), deger: telefonGoster(telefon) ?? telefon, href: telBaglantisi(telefon), ltr: true }]
      : []),
  ]

  // NewsArticle: yalnızca sayfada zaten görünen alanlar (başlık, tarih, kapak, yayıncı). Konum ve numara yazılmaz. Görsel, `og:image` ile aynı
  // zincirden gelir (SEO görseli → kapak → Görünüm ve düzen paylaşım görseli → paket görseli).
  const siteAdi = (await getTranslations('meta'))('siteName')
  const yayinci = { ad: siteAdi, url: `${kok}/${locale}`, logo: `${kok}${gorunum.logo.url}?v=${gorunum.logo.version}` }
  const jsonLd = haberLd({
    baslik: d.title.text,
    dil: d.title.lang,
    yayin: gun || null,
    guncelleme: d.updatedAt,
    gorsel: ogGorseli([d.seo.image, d.coverImage, gorunum.shareImage], kok, siteAdi).url,
    adres,
    yayinci,
  })

  return (
    <>
      <PageHero
        tur="patx"
        makale
        title={d.title.text}
        titleOznitelik={dilOzellikleri(d.title, dil)}
        ekmek={[
          { ad: tNav('home'), href: '/' },
          { ad: t('title'), href: '/duyurular' },
          ...(kategori ? [{ ad: tKategori(kategori) }] : []),
        ]}
        meta={
          <>
            {kategori && <CategoryLabel variant="meta">{tKategori(kategori)}</CategoryLabel>}
            {gun && <span>{tamTarih(gun, dil)}</span>}
            {gun && (
              <span aria-hidden="true">·</span>
            )}
            <span>{t('readingTime', { minutes: dakika })}</span>
          </>
        }
      />

      <section className="relative bg-mist pt-12 pb-16 text-ink md:pb-20">
        <SisZemin />
        {/* .art: ≥1101 px iki sütun (makale · özet kutusu). Telefonda makale `display:contents` olur ve sıra kapak → özet kutusu → metin → paylaşım. */}
        <div className="wrap grid grid-cols-1 items-start gap-7 lg:grid-cols-[minmax(0,1fr)_320px] lg:gap-14">
          <article className="min-w-0 max-md:contents">
            {d.coverImage && (
              <Photo
                src={d.coverImage.url}
                alt={d.coverImage.alt}
                focalX={d.coverImage.focalX} blur={d.coverImage.blurDataURL}
                focalY={d.coverImage.focalY}
                priority
                sizes="(min-width: 1241px) 944px, 100vw"
                className="h-[220px] rounded-[18px] shadow-[0_30px_60px_rgba(38,58,76,.18)] max-md:order-1 md:mb-9 md:h-[420px] md:rounded-3xl"
              />
            )}
            <div className="min-w-0 max-md:order-3">
              {d.ceviriNotu && <CeviriNotu dil={dil} />}
              <RichText metin={d.content} dil={dil} tur="makale" />
            </div>
            <PaylasBaglantilari url={adres} baslik={d.title.text} className="max-md:order-4" />
          </article>

          <OzetBilgi
            baslik={t('summary')}
            satirlar={satirlar}
            wa={wa.waVar ? { etiket: t('writeWhatsapp'), href: wa.waHref } : null}
            kayit={{
              etiket: tNav('registration'),
              href: kategori === 'kayit' && d.programKey ? `/kayit-ve-iletisim?program=${d.programKey}` : '/kayit-ve-iletisim',
            }}
          />
        </div>

        {diger.length > 0 && (
          <div className="wrap mt-16">
            {/* .sec-hd: eyebrow + "Tüm duyurular →" (alta hizalı) */}
            <div className="mb-6 flex flex-col items-start gap-[18px] md:flex-row md:items-end md:justify-between md:gap-6">
              {/* reference.css `.sec-hd p{margin-top:16px}`: telefonda başlık bloğu 16 px aşağıdan başlar */}
              <h2 className="max-md:mt-4">
                <Eyebrow tone="light" className="text-[16px]! md:text-[19px]!">
                  {t('others')}
                </Eyebrow>
              </h2>
              <Link href="/duyurular" className="inline-flex min-h-11 flex-none items-center gap-2.5 border-b border-current py-2 text-base font-semibold whitespace-nowrap">
                {t('all')}
                <Icon name="arrow" className="size-[18px]" />
              </Link>
            </div>
            <div className="grid grid-cols-1 gap-3 md:grid-cols-2 md:gap-[22px] lg:grid-cols-3">
              {diger.map((k) => (
                <DuyuruKarti key={k.slug} kart={k} />
              ))}
            </div>
          </div>
        )}
      </section>

      {/* `<` kaçırılır: veri içindeki "</script>" etiketi kapatamasın */}
      <JsonLd veri={jsonLd} />
    </>
  )
}

/** "15 Kasım 2026, 23.59" */
function ozetSonBasvuru(deger: string, dil: Dil): string {
  const an = new Date(deger)
  if (Number.isNaN(an.getTime())) return deger
  const gun = new Intl.DateTimeFormat('en-CA', { timeZone: 'Europe/Istanbul', year: 'numeric', month: '2-digit', day: '2-digit' }).format(an)
  return `${tamTarih(gun, dil)}, ${dersSaati(an)}`
}
