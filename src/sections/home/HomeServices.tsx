import { getTranslations } from 'next-intl/server'
import type { ReactNode } from 'react'
import { Icon } from '@/components/ui/Icon'
import type { IconAdi } from '@/components/ui/icon-adlari'
import { Photo } from '@/components/ui/Photo'
import { SectionHeader } from '@/components/ui/SectionHeader'
import { SisZemin } from '@/components/ui/SisZemin'
import { VideoDugmesi } from '@/components/video/VideoDialog'
import { Link } from '@/i18n/navigation'
import { cn } from '@/lib/cn'
import type { Dil } from '@/lib/diller'
import { guvenliBolum } from '@/lib/guvenli-bolum'
import type { PublicGorsel } from '@/lib/public-dto'
import { vakfimizSayfasi } from '@/lib/queries'
import { dilOznitelikleri, icAdres } from '@/lib/yerel-gosterim'
import { youtubeKimligi } from '@/lib/youtube'
import { BOLUM_SINIFI, ILK_BOLUM_SINIFI, type HomeCtx } from './baglam'

// Ana sayfa · 5. Faaliyet alanlarımız (#hizmetler, reference.css .sec.light) + Vakıf Tanıtım Filmi kartı (#film).
// docs/04-sayfalar/01-ana-sayfa.md → "5.": Vakfımız sayfasının "Neler yapıyoruz" listesinden `showOnHome` işaretli ilk beş kayıt (aynı kayıt, kısa alanlar).

const KART_SAYISI = 5
// Tasarımdaki kart simgeleri (reference.css .s1…s5); panelde hizmet için simge alanı yoktur, sıraya göre verilir.
const SIMGELER: readonly IconAdi[] = ['book', 'mushaf', 'mosque', 'grad', 'lamp']

type YerelMetin = { text: string; lang: Dil }
type Kart = {
  baslik: YerelMetin
  ozet: YerelMetin | null
  gorsel: PublicGorsel | null
  href: string | null
  etiket: YerelMetin | null
}

const kayitMi = (d: unknown): d is Record<string, unknown> => typeof d === 'object' && d !== null && !Array.isArray(d)

function yerel(d: unknown): YerelMetin | null {
  if (!kayitMi(d) || typeof d.text !== 'string' || d.text.trim() === '' || typeof d.lang !== 'string') return null
  return { text: d.text, lang: d.lang as Dil }
}

function gorsel(d: unknown): PublicGorsel | null {
  return kayitMi(d) && typeof d.url === 'string' && d.url !== '' ? (d as PublicGorsel) : null
}

function kartlar(sayfa: unknown): Kart[] {
  const ham = kayitMi(sayfa) && Array.isArray(sayfa.services) ? sayfa.services : []
  const sonuc: Kart[] = []
  for (const satir of ham) {
    if (!kayitMi(satir) || satir.showOnHome !== true) continue
    const baslik = yerel(satir.shortTitle) ?? yerel(satir.title)
    if (!baslik) continue
    sonuc.push({
      baslik,
      ozet: yerel(satir.shortDescription) ?? yerel(satir.description),
      gorsel: gorsel(satir.image),
      href: icAdres(satir.href),
      etiket: yerel(satir.linkLabel),
    })
    if (sonuc.length === KART_SAYISI) break
  }
  return sonuc
}

// Gösterilen kart sayısına göre sütun sayısı (eksik kart varsa boş yer kalmaz); tam sayıda tasarımdaki 2 / 3 / 5 sütun.
const MD_SUTUN: Record<number, string> = { 1: 'md:grid-cols-1', 2: 'md:grid-cols-2' }
const XL_SUTUN: Record<number, string> = { 1: 'xl:grid-cols-1', 2: 'xl:grid-cols-2', 3: 'xl:grid-cols-3', 4: 'xl:grid-cols-4' }

// reference.css .svc a: üstte görsel, altında örtülü içerik; kartın arkasında aynı görselin bulanık hâli (::before) ve alt örtü (::after).
const KART_SINIFI =
  'group relative isolate flex min-w-0 flex-col overflow-hidden rounded-[18px] bg-night-2 text-white shadow-[0_26px_50px_rgba(30,48,66,.18)] ' +
  'transition-transform duration-[250ms] ease-in-out motion-reduce:transition-none hover:-translate-y-1 motion-reduce:hover:translate-y-0 ' +
  'max-md:last:odd:col-span-full md:min-h-[372px] md:rounded-[22px]'

// reference.css .svc a::after (telefon 98 px / 0.62 – 0.74; masaüstü 158 px / 0.6 – 0.72)
const ORTU_SINIFI =
  'absolute inset-0 -z-10 bg-[linear-gradient(180deg,rgba(17,30,44,0)_0,rgba(17,30,44,0)_98px,rgba(17,30,44,.62)_98px,rgba(17,30,44,.74)_100%)] ' +
  'md:bg-[linear-gradient(180deg,rgba(17,30,44,0)_0,rgba(17,30,44,0)_158px,rgba(17,30,44,.6)_158px,rgba(17,30,44,.72)_100%)]'

function HizmetKarti({ kart, sira, dil, varsayilanEtiket }: { kart: Kart; sira: number; dil: Dil; varsayilanEtiket: string }) {
  const icerik: ReactNode = (
    <>
      {kart.gorsel && (
        <div aria-hidden="true" className="absolute -inset-10 -z-20 [filter:blur(24px)_saturate(1.2)]">
          <Photo
            src={kart.gorsel.url}
            alt=""
            tasarimKonumu={{ masaustu: 'center bottom', telefon: 'center bottom' }}
            sizes="25vw"
            className="size-full"
          />
        </div>
      )}
      <div aria-hidden="true" className={ORTU_SINIFI} />
      <Photo
        src={kart.gorsel?.url}
        alt={kart.gorsel?.alt ?? ''}
        focalX={kart.gorsel?.focalX} blur={kart.gorsel?.blurDataURL}
        focalY={kart.gorsel?.focalY}
        sizes="(min-width: 1241px) 20vw, (min-width: 701px) 33vw, 50vw"
        className="h-[98px] flex-none md:h-[158px]"
      />
      <div className="flex flex-1 flex-col gap-1 border-t border-white/22 px-3.5 pt-3 pb-3.5 md:gap-2.5 md:p-[22px]">
        <span
          aria-hidden="true"
          className="-mt-0.5 size-[46px] place-items-center rounded-full border border-white/30 bg-white/14 max-md:hidden md:grid"
        >
          <Icon name={SIMGELER[sira] ?? 'book'} className="size-[22px]" />
        </span>
        <h3
          {...dilOznitelikleri(kart.baslik, dil)}
          className="line-clamp-2 font-sans text-[15.5px] leading-[1.25] font-semibold wrap-anywhere md:mt-1.5 md:text-xl"
        >
          {kart.baslik.text}
        </h3>
        {kart.ozet && (
          <p
            {...dilOznitelikleri(kart.ozet, dil)}
            className="text-[15px] leading-normal text-pretty text-white/88 wrap-anywhere max-md:hidden md:line-clamp-2"
          >
            {kart.ozet.text}
          </p>
        )}
        {kart.href && (
          <span className="mt-auto items-center gap-2 pt-2 text-[15px] font-semibold max-md:hidden md:inline-flex">
            <span {...(kart.etiket ? dilOznitelikleri(kart.etiket, dil) : {})} className="min-w-0 wrap-anywhere">
              {kart.etiket?.text ?? varsayilanEtiket}
            </span>
            <Icon name="arrow" className="size-[17px]" />
          </span>
        )}
      </div>
    </>
  )

  return kart.href ? (
    <Link href={kart.href} className={KART_SINIFI}>
      {icerik}
    </Link>
  ) : (
    <div className={KART_SINIFI}>{icerik}</div>
  )
}

const dolu = (m: string) => m.trim() !== ''

export async function HomeServices(ctx: HomeCtx) {
  const sayfa = await guvenliBolum('ana-sayfa-hizmetler', () => vakfimizSayfasi({ dil: ctx.dil, taslak: ctx.taslak }))
  if (!sayfa) return null
  const liste = kartlar(sayfa)

  const t = await getTranslations({ locale: ctx.dil, namespace: 'home.services' })
  const tEylem = await getTranslations({ locale: ctx.dil, namespace: 'actions' })
  const tAna = await getTranslations({ locale: ctx.dil, namespace: 'home.hero' })

  const film = ctx.gorunum.pageImages.filmImage
  // Düğme yalnızca geçerli bir YouTube adresi varsa çizilir; yoksa başlık, metin ve vecize kalır.
  const videoVar = youtubeKimligi(ctx.ayarlar.promoVideo) !== null
  const satir1 = t('filmQuoteLine1')
  const satir2 = t('filmQuoteLine2')
  const kaynak = t('filmQuoteSource')

  return (
    <section
      id="hizmetler"
      aria-labelledby="hizmetler-baslik"
      className={cn(BOLUM_SINIFI, ctx.ilk && ILK_BOLUM_SINIFI, 'bg-mist text-ink')}
    >
      <SisZemin />
      <div className="wrap">
        <SectionHeader
          eyebrow={t('eyebrow')}
          title={t('title')}
          intro={t('lead')}
          tone="light"
          titleId="hizmetler-baslik"
          action={
            <Link
              href="/vakfimiz#neler"
              className="inline-flex items-center gap-2.5 border-b border-current py-2 text-base leading-[1.6] font-semibold whitespace-nowrap text-ink"
            >
              {t('all')}
              <Icon name="arrow" className="size-[18px]" />
            </Link>
          }
        />

        {liste.length > 0 && (
          <div
            className={cn(
              'relative grid grid-cols-[repeat(2,minmax(0,1fr))] gap-3 md:gap-[22px]',
              MD_SUTUN[liste.length] ?? 'md:grid-cols-3',
              XL_SUTUN[liste.length] ?? 'xl:grid-cols-5',
            )}
          >
            {liste.map((kart, sira) => (
              <HizmetKarti key={`${sira}-${kart.baslik.text}`} kart={kart} sira={sira} dil={ctx.dil} varsayilanEtiket={tEylem('detailedInfo')} />
            ))}
          </div>
        )}

        {/* reference.css .film: görsel + 4 duraklı örtü; masaüstünde üç sütun, ≤1100 px'te vecize tam satır */}
        <div
          id="film"
          className="relative mt-5 flex min-h-[244px] items-center overflow-hidden rounded-[26px] text-white shadow-[0_30px_60px_rgba(30,48,66,.2)] md:mt-7"
        >
          <div aria-hidden="true" className="absolute inset-0">
            <Photo
              src={film.image.url}
              alt=""
              focalX={film.image.focalX} blur={film.image.blurDataURL}
              focalY={film.image.focalY}
              tasarimKonumu={film.position === 'tasarim' ? { masaustu: 'center', telefon: 'center' } : undefined}
              sizes="(min-width: 1441px) 1320px, 100vw"
              className="size-full"
            />
          </div>
          {/* reference.css .film::before (Arapçada karanlık taraf da başlangıç kenarına geçer) */}
          <div
            aria-hidden="true"
            className="absolute inset-0 bg-[linear-gradient(90deg,rgba(8,15,24,.8)_0%,rgba(8,15,24,.42)_42%,rgba(8,15,24,.1)_62%,rgba(8,15,24,.5)_100%)] rtl:bg-[linear-gradient(270deg,rgba(8,15,24,.8)_0%,rgba(8,15,24,.42)_42%,rgba(8,15,24,.1)_62%,rgba(8,15,24,.5)_100%)]"
          />
          <div
            className={cn(
              'relative grid w-full items-center gap-x-4 gap-y-3.5 px-5 py-[22px] md:gap-[34px] md:px-[52px] md:py-[34px]',
              videoVar
                ? 'grid-cols-[auto_minmax(0,1fr)] lg:grid-cols-[auto_minmax(0,1fr)_minmax(0,1fr)]'
                : 'grid-cols-[minmax(0,1fr)] lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]',
            )}
          >
            {videoVar && (
              <VideoDugmesi
                url={ctx.ayarlar.promoVideo}
                ariaLabel={tAna('filmLabel')}
                className="grid size-[62px] flex-none place-items-center rounded-full border-[1.5px] border-gold/85 bg-white/8 text-white shadow-[0_0_0_6px_color-mix(in_srgb,var(--color-gold)_14%,transparent)] backdrop-blur-[8px] md:size-24 md:shadow-[0_0_0_10px_color-mix(in_srgb,var(--color-gold)_14%,transparent)]"
              >
                <Icon name="play" fill className="size-[22px] translate-x-[3px] md:size-7" />
              </VideoDugmesi>
            )}
            <div className="min-w-0">
              <h3 className="font-serif text-[22px] leading-[1.15] font-semibold text-balance wrap-anywhere md:text-[33px]">{t('filmTitle')}</h3>
              {dolu(t('filmText')) && (
                <p className="mt-2.5 max-w-[430px] text-[14.5px] text-pretty text-white/86 wrap-anywhere md:text-[16.5px]">{t('filmText')}</p>
              )}
            </div>
            {(dolu(satir1) || dolu(satir2)) && (
              <blockquote className="col-span-full min-w-0 justify-self-start text-start lg:col-auto lg:justify-self-end lg:text-end">
                {/* reference.css `.film p` üst boşluğu (10 px) söz paragrafında da geçerlidir */}
                <p className="mt-2.5 font-serif text-2xl leading-[1.18] font-medium text-pretty text-white italic wrap-anywhere md:text-[42px] rtl:not-italic">
                  {'“'}
                  {dolu(satir1) && satir1}
                  {dolu(satir1) && dolu(satir2) && <br />}
                  {dolu(satir2) && satir2}
                  {'”'}
                </p>
                {dolu(kaynak) && <cite className="mt-3.5 block text-[15px] text-white/88 not-italic wrap-anywhere">— {kaynak}</cite>}
              </blockquote>
            )}
          </div>
        </div>
      </div>
    </section>
  )
}
