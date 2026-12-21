import { getTranslations } from 'next-intl/server'
import { WorkCover } from '@/components/icerik/WorkCover'
import { Button } from '@/components/ui/Button'
import { Desen } from '@/components/ui/Desen'
import { Eyebrow } from '@/components/ui/Eyebrow'
import { Icon } from '@/components/ui/Icon'
import { Photo } from '@/components/ui/Photo'
import { Link } from '@/i18n/navigation'
import { cn } from '@/lib/cn'
import type { Dil } from '@/lib/diller'
import { guvenliBolum } from '@/lib/guvenli-bolum'
import { eserler } from '@/lib/queries'
import { BOLUM_SINIFI, ILK_BOLUM_SINIFI, type HomeCtx } from './baglam'
import './Risale.css'

// Ana sayfa · 2. Risale-i Nur tanıtımı (#risale, reference.css .sec.dark.rn). docs/04-sayfalar/01-ana-sayfa.md → "2."
// Beş cilt: Eser tanıtımları'ndan `showOnHome` işaretli ilk 5 (sıraya göre), cilt rengi eserin `coverColor` alanından, eser adı metin olarak.

const CILT_SAYISI = 5

// Türkçeye düşen metin `lang="tr"` ile işaretlenir (Arapça sayfada ayrıca `dir="ltr"`); docs/07.
function dilOznitelikleri(metin: { lang: Dil }, dil: Dil) {
  if (metin.lang === dil) return {}
  return { lang: metin.lang, ...(dil === 'ar' ? { dir: 'ltr' as const } : {}) }
}

export async function HomeRisale(ctx: HomeCtx) {
  const liste = await guvenliBolum('ana-sayfa-risale', () => eserler({ dil: ctx.dil, taslak: ctx.taslak }))
  if (!liste) return null
  const ciltler = liste.filter((e) => e.showOnHome).slice(0, CILT_SAYISI)

  const t = await getTranslations({ locale: ctx.dil, namespace: 'home.risale' })
  const gorsel = ctx.gorunum.pageImages.risaleImage

  return (
    <section
      id="risale"
      aria-labelledby="risale-baslik"
      className={cn(BOLUM_SINIFI, ctx.ilk && ILK_BOLUM_SINIFI, 'bg-night-2 text-white')}
    >
      <Desen />

      <div className="wrap">
        <div className="relative grid grid-cols-[minmax(0,1fr)] items-center gap-10 md:gap-20 lg:grid-cols-[minmax(0,.95fr)_minmax(0,1.05fr)]">
          <div className="min-w-0">
            <Eyebrow>{t('eyebrow')}</Eyebrow>
            <h2 id="risale-baslik" className="mt-5 font-serif text-[36px] leading-[1.1] font-semibold text-balance wrap-anywhere md:text-[54px]">
              {t('title')}
            </h2>
            <p className="mt-[22px] text-[16.5px] text-pretty text-white/82 wrap-anywhere md:text-[19px]">{t('lead')}</p>
            <ul className="mt-7 grid gap-3.5">
              {(['bullet1', 'bullet2', 'bullet3'] as const).map((anahtar) => (
                <li key={anahtar} className="flex items-start gap-3.5 text-[17px] text-white/88">
                  <Icon name="check" className="mt-[3px] text-gold" />
                  <span className="min-w-0 wrap-anywhere">{t(anahtar)}</span>
                </li>
              ))}
            </ul>
            <div className="mt-[38px] flex flex-wrap gap-4">
              <Button href="/risale-i-nur" variant="gold" iconEnd="arrow" className="h-[58px] max-md:flex-[1_1_100%]">
                {t('discover')}
              </Button>
              <Button href="/programlar" variant="ghost" className="h-[58px] max-md:flex-[1_1_100%]">
                {t('joinLesson')}
              </Button>
            </div>
          </div>

          <div className="relative min-w-0 pb-1.5">
            {/* reference.css .arch: kemer köşeli kutu, görsel konumu 84% center */}
            <div className="rn-kemer relative mx-auto h-[300px] w-full overflow-hidden rounded-[300px_300px_26px_26px] shadow-[0_40px_80px_rgba(0,0,0,.45)] md:h-[430px] md:w-4/5">
              <Photo
                src={gorsel.image.url}
                alt={gorsel.image.alt}
                focalX={gorsel.image.focalX} blur={gorsel.image.blurDataURL}
                focalY={gorsel.image.focalY}
                tasarimKonumu={gorsel.position === 'tasarim' ? { masaustu: '84% center', telefon: '84% center' } : undefined}
                sizes="(min-width: 1101px) 40vw, (min-width: 701px) 80vw, 100vw"
                className="size-full"
              />
            </div>

            {ciltler.length > 0 && (
              <div className="relative -mx-5 -mt-16 flex snap-x snap-mandatory gap-3 overflow-x-auto px-5 pb-1.5 [scroll-padding-inline:20px] [scrollbar-width:none] [&::-webkit-scrollbar]:hidden md:mx-0 md:mt-[-104px] md:grid md:snap-none md:grid-cols-[repeat(5,minmax(0,1fr))] md:gap-[18px] md:overflow-visible md:p-0">
                {ciltler.map((eser, sira) => {
                  return (
                    <Link
                      key={`${sira}-${eser.name.text}`}
                      href="/risale-i-nur"
                      className="rn-kitap flex flex-col items-center gap-3 max-md:flex-none max-md:basis-[108px] max-md:snap-start md:min-w-0"
                    >
                      <WorkCover ad={eser.name.text} renk={eser.coverColor} />
                      <span
                        {...dilOznitelikleri(eser.name, ctx.dil)}
                        className="line-clamp-2 max-w-full text-center text-[12.5px] text-white/78 wrap-anywhere md:text-[14px]"
                      >
                        {eser.name.text}
                      </span>
                    </Link>
                  )
                })}
              </div>
            )}
          </div>
        </div>
      </div>
    </section>
  )
}
