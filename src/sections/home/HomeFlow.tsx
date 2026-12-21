import { getTranslations } from 'next-intl/server'
import { Icon } from '@/components/ui/Icon'
import { Photo } from '@/components/ui/Photo'
import { SectionHeader } from '@/components/ui/SectionHeader'
import { Link } from '@/i18n/navigation'
import { cn } from '@/lib/cn'
import type { Dil } from '@/lib/dil-kodlari'
import { guvenliBolum } from '@/lib/guvenli-bolum'
import { intlYereli, tarihParcalari } from '@/lib/intl'
import type { PublicDuyuru } from '@/lib/public-dto'
import { faaliyetAkisi } from '@/lib/queries'
import { BOLUM_SINIFI, ILK_BOLUM_SINIFI, type HomeCtx } from './baglam'

const KART_SAYISI = 4

// "EKİM 2026": ay adı büyük harf (dilin kuralıyla: Türkçede "ekim" → "EKİM"), İstanbul gününe göre.
function ayYili(tarih: string, dil: Dil): { etiket: string; iso: string } | null {
  const an = new Date(tarih)
  if (Number.isNaN(an.getTime())) return null
  const { ay, yil } = tarihParcalari(an, dil)
  if (!ay) return null
  return { etiket: `${ay.toLocaleUpperCase(intlYereli(dil))} ${yil}`.trim(), iso: tarih }
}

// Yerel metin başka dilden (Türkçe yedek) geldiyse işaretlenir; Arapça sayfada ayrıca soldan sağa yazılır.
function dilOzellikleri(metinDili: Dil, sayfaDili: Dil) {
  if (metinDili === sayfaDili) return {}
  return { lang: metinDili, ...(sayfaDili === 'ar' ? { dir: 'ltr' as const } : {}) }
}

// reference.css .flow / .tl: açık zeminde zaman çizgisi. Masaüstünde 4 sütun (≤1100 px 2 sütun), telefonda yatay kaydırma.
export async function HomeFlow(ctx: HomeCtx) {
  const kartlar = await guvenliBolum('faaliyet-akisi', () => faaliyetAkisi({ dil: ctx.dil, taslak: ctx.taslak }, KART_SAYISI))
  if (!kartlar || kartlar.length === 0) return null
  const t = await getTranslations({ locale: ctx.dil })

  return (
    <section id="akis" className={cn(BOLUM_SINIFI, ctx.ilk && ILK_BOLUM_SINIFI, 'bg-flow')}>
      <div className="wrap">
        <SectionHeader
          eyebrow={t('home.flow.eyebrow')}
          title={t('home.flow.title')}
          intro={t('home.flow.lead')}
          tone="light"
          action={
            <Link
              href="/duyurular?kategori=faaliyet"
              className="inline-flex items-center gap-2.5 border-b border-current py-2 text-base leading-[1.6] font-semibold whitespace-nowrap"
            >
              {t('home.flow.all')}
              <Icon name="arrow" className="size-[18px]" />
            </Link>
          }
        />
        <div
          className={cn(
            // telefon: yatay kaydırma (reference.css ≤700 .tl)
            'flex snap-x snap-mandatory gap-3.5 overflow-x-auto scroll-px-5 -mx-5 px-5 pb-3.5 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden',
            // ≥701: 2 sütun, satır aralığı 64; ≥1101: 4 sütun (reference.css .tl)
            'md:mx-0 md:grid md:grid-cols-2 md:gap-x-7 md:gap-y-16 md:overflow-visible md:px-0 md:pt-[50px] md:pb-0 lg:grid-cols-4 lg:gap-y-7',
            // zaman çizgisi: reference.css .tl::before (gold-ink %55 → %12); RTL'de yön tersine
            'md:before:pointer-events-none md:before:absolute md:before:inset-x-0 md:before:top-3 md:before:h-px md:before:content-[""]',
            'md:before:[background:linear-gradient(to_right,color-mix(in_srgb,var(--color-gold-ink)_55%,transparent),color-mix(in_srgb,var(--color-gold-ink)_12%,transparent))]',
            'md:rtl:before:[background:linear-gradient(to_left,color-mix(in_srgb,var(--color-gold-ink)_55%,transparent),color-mix(in_srgb,var(--color-gold-ink)_12%,transparent))]',
            'md:relative',
          )}
        >
          {kartlar.slice(0, KART_SAYISI).map((d, i) => (
            <FlowKart key={d.slug} duyuru={d} dil={ctx.dil} simdi={i === 0} />
          ))}
        </div>
      </div>
    </section>
  )
}

function FlowKart({ duyuru: d, dil, simdi }: { duyuru: PublicDuyuru; dil: Dil; simdi: boolean }) {
  const zaman = d.publishedAt ? ayYili(d.publishedAt, dil) : null
  const kapak = d.coverImage
  return (
    <article
      className={cn(
        'relative max-md:flex-[0_0_262px] max-md:snap-start',
        // nokta: reference.css .tl article::before (13 px, 2 px gold-ink çerçeve); ilk kart altın dolgu + hale
        'md:before:absolute md:before:-top-[46px] md:before:start-0 md:before:size-[13px] md:before:rounded-full md:before:border-2 md:before:border-gold-ink md:before:bg-flow md:before:content-[""]',
        simdi &&
          'md:before:border-gold-ink md:before:bg-gold md:before:shadow-[0_0_0_6px_color-mix(in_srgb,var(--color-gold)_28%,transparent)]',
      )}
    >
      {zaman && (
        <time
          dateTime={zaman.iso}
          className="mb-2.5 block text-[13px] leading-5 font-bold tracking-[.14em] text-gold-ink md:absolute md:-top-[52px] md:start-5 md:mb-0 md:bg-flow md:px-3"
        >
          {zaman.etiket}
        </time>
      )}
      <Link href={`/duyurular/${d.slug}`} className="group block rounded-[18px]">
        <Photo
          src={kapak?.url}
          alt={kapak?.alt ?? ''}
          focalX={kapak?.focalX} blur={kapak?.blurDataURL}
          focalY={kapak?.focalY}
          sizes="(min-width: 1101px) 25vw, (min-width: 701px) 50vw, 262px"
          // reference.css .tp: 166 px (telefonda 160), köşe 18, gölge
          className="h-40 rounded-[18px] shadow-[0_18px_36px_rgba(38,58,76,.14)] md:h-[166px]"
        />
        <h3
          {...dilOzellikleri(d.title.lang, dil)}
          className="mt-5 line-clamp-2 font-sans text-[19px] leading-[1.35] font-semibold text-balance wrap-anywhere group-hover:underline"
        >
          {d.title.text}
        </h3>
        {d.excerpt && (
          <p
            {...dilOzellikleri(d.excerpt.lang, dil)}
            className="mt-2 line-clamp-3 text-[15.5px] text-pretty text-ink-2 wrap-anywhere"
          >
            {d.excerpt.text}
          </p>
        )}
      </Link>
    </article>
  )
}
