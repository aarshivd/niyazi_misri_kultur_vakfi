import { getTranslations } from 'next-intl/server'
import { Etiket, Kaynak, Meal, SOZ_KARTI, SOZ_KARTI_YATAY, Suslu } from '@/components/icerik/SozParcalari'
import { Icon } from '@/components/ui/Icon'
import { cn } from '@/lib/cn'
import { gununSozleri as gununSozleriSec } from '@/lib/gunun-sozleri'
import { guvenliBolum } from '@/lib/guvenli-bolum'
import { bugunVeYarin } from '@/lib/namaz-vakitleri'
import type { PublicSoz } from '@/lib/public-dto'
import { gununSozleri } from '@/lib/queries'
import { istanbulGunu } from '@/lib/tarih'
import { BOLUM_SINIFI, ILK_BOLUM_SINIFI, type HomeCtx } from './baglam'
import { NamazVakitleriKarti } from './NamazVakitleriKarti'

// Arapça metin: Amiri, sağdan sola. Renk reference.css .arb (#F1DDB3).
function Arapca({ soz, sinif }: { soz: PublicSoz; sinif: string }) {
  if (!soz.arabicText) return null
  return (
    <p lang="ar" dir="rtl" className={cn('relative font-arabic-display leading-[1.7] text-[#F1DDB3] wrap-anywhere', sinif)}>
      {soz.arabicText}
    </p>
  )
}

// reference.css .gd (.ahv figure): cam kart; telefonda yatay kaydırmada kartın %88'i.
const KART = SOZ_KARTI + ' ' + SOZ_KARTI_YATAY

// reference.css .vz: günün ayeti, hadisi, vecizesi (sol; telefonda yatay kaydırma) + namaz vakitleri (sağ).
export async function HomeQuotes(ctx: HomeCtx) {
  const [sozler, vakitler] = await Promise.all([
    guvenliBolum('gunun-sozleri', () => gununSozleri({ dil: ctx.dil, taslak: ctx.taslak })),
    bugunVeYarin(),
  ])
  const secili = sozler ? gununSozleriSec(sozler, istanbulGunu(ctx.an), ctx.dil) : null
  const ayet = secili?.ayet ?? null
  const hadis = secili?.hadis ?? null
  const risale = secili?.risale ?? null
  const kartVar = ayet !== null || hadis !== null || risale !== null
  // Vakit kartı her zaman çizilir: tohum vakitler yoksa kart `/api/vakitler`'i dener, o da olmazsa kendi "yüklenemedi" iletisini gösterir.

  const t = await getTranslations({ locale: ctx.dil })
  // Arapça sayfada Arapça metin zaten asıldır: meal satırı yalnızca Arapça metin yoksa gösterilir.
  const mealGoster = (soz: PublicSoz) => !(ctx.dil === 'ar' && soz.arabicText)

  return (
    <section
      id="vecize"
      className={cn(
        BOLUM_SINIFI,
        ctx.ilk && ILK_BOLUM_SINIFI,
        // reference.css .vz: iki altın ışıma + night
        'bg-night text-white [background-image:radial-gradient(50%_70%_at_10%_15%,color-mix(in_srgb,var(--color-gold)_9%,transparent),transparent_62%),radial-gradient(40%_60%_at_92%_92%,color-mix(in_srgb,var(--color-gold)_6%,transparent),transparent_60%)]',
      )}
    >
      <h2 className="sr-only">{t('home.quotes.title')}</h2>
      <div className="wrap">
        <div
          className={cn(
            'relative grid items-stretch gap-6',
            kartVar ? 'lg:grid-cols-[minmax(0,1.8fr)_minmax(0,1fr)]' : 'lg:max-w-[520px]',
          )}
        >
          {kartVar && (
            <div className="min-w-0">
              <p className="-mt-0.5 mb-4 flex items-center gap-2 text-[13px] text-white/60 md:hidden">
                <Icon name="swipe" className="size-5" />
                {t('home.quotes.swipe')}
              </p>
              <div role="group" tabIndex={0} aria-label={t('home.quotes.swipe')} className="-mx-5 flex snap-x snap-mandatory scroll-px-5 gap-3 overflow-x-auto px-5 pb-3 [scrollbar-width:none] md:mx-0 md:grid md:grid-cols-2 md:gap-6 md:overflow-visible md:px-0 md:pb-0 [&::-webkit-scrollbar]:hidden">
                {ayet && (
                  <figure className={cn(KART, 'items-center px-5 pt-6 pb-5 text-center md:col-span-full md:px-12 md:pt-[34px] md:pb-[30px]')}>
                    <Suslu ayet />
                    <Etiket simge="mushaf">{t('home.quotes.ayet')}</Etiket>
                    <Arapca soz={ayet} sinif="mt-3 text-[34px] md:text-[46px]" />
                    {mealGoster(ayet) && <Meal metin={ayet.text} dil={ctx.dil} sinif="mt-1.5 text-[23px] leading-[1.3] md:text-[30px]" />}
                    <div aria-hidden="true" className="relative mt-3.5 flex items-center gap-3 text-gold/70">
                      <i className="h-px w-[52px] bg-current" />
                      <Icon name="star" className="size-3.5" />
                      <i className="h-px w-[52px] bg-current" />
                    </div>
                    <Kaynak kaynak={ayet.source} dil={ctx.dil} ayirac="," sinif="mt-4" />
                  </figure>
                )}
                {hadis && (
                  <figure className={cn(KART, 'px-5 pt-6 pb-5 md:px-8 md:pt-[30px] md:pb-[26px]')}>
                    <Etiket simge="book">{t('home.quotes.hadis')}</Etiket>
                    <Arapca soz={hadis} sinif="mt-3 text-start text-2xl md:text-[29px]" />
                    {mealGoster(hadis) && <Meal metin={hadis.text} dil={ctx.dil} sinif="mt-3 text-lg leading-[1.42] md:text-[21px]" />}
                    <Kaynak kaynak={hadis.source} dil={ctx.dil} ayirac="," sinif="mt-auto pt-4" />
                  </figure>
                )}
                {risale && (
                  <figure className={cn(KART, 'px-5 pt-6 pb-5 md:px-8 md:pt-[30px] md:pb-[26px]')}>
                    <Suslu />
                    <Etiket simge="lamp">{t('home.quotes.vecize')}</Etiket>
                    <Meal metin={risale.text} dil={ctx.dil} sinif="mt-4 text-lg leading-[1.42] md:text-[21px]" />
                    <Kaynak kaynak={risale.source} dil={ctx.dil} ayirac="·" sinif="mt-auto pt-4" />
                  </figure>
                )}
              </div>
            </div>
          )}
          <NamazVakitleriKarti gunler={vakitler} dil={ctx.dil} an={ctx.an.toISOString()} />
        </div>
      </div>
    </section>
  )
}
