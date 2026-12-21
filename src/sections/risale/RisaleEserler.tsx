import { getTranslations } from 'next-intl/server'
import { WorkCover } from '@/components/icerik/WorkCover'
import { Icon } from '@/components/ui/Icon'
import { SectionHeader } from '@/components/ui/SectionHeader'
import { cn } from '@/lib/cn'
import { dilOznitelikleri } from '@/lib/yerel-gosterim'
import { BOLUM, type EserCtx } from './baglam'

// Risale-i Nur · Eserler (#eserler, koyu zemin): cilt görünümlü eser kartları (reference.css .works, .work). Telefonda yatay kaydırılır, altta ipucu.
// Eser kartında satın alma, indirme veya okuma bağlantısı yoktur (docs/04/03).
export async function RisaleEserler({ dil, eserler }: EserCtx) {
  const t = await getTranslations({ locale: dil, namespace: 'risale' })

  return (
    <section id="eserler" aria-labelledby="eserler-baslik" className={cn(BOLUM, 'bg-night text-white')}>
      <div className="wrap">
        <SectionHeader eyebrow={t('worksEyebrow')} title={t('worksTitle')} intro={t('worksLead')} tone="dark" titleId="eserler-baslik" />
        {eserler.length > 0 && (
          <>
            <div
              role="group"
              tabIndex={0}
              aria-labelledby="eserler-baslik"
              className="-mx-5 flex snap-x snap-mandatory scroll-px-5 gap-3 overflow-x-auto px-5 pt-0.5 pb-1.5 [scrollbar-width:none] md:mx-0 md:grid md:snap-none md:grid-cols-2 md:gap-[22px] md:overflow-visible md:p-0 lg:grid-cols-3 [&::-webkit-scrollbar]:hidden"
            >
              {eserler.map((eser, sira) => (
                <article
                  key={sira}
                  className="glass-dark flex min-w-0 items-start gap-5 p-4 max-md:flex-[0_0_84%] max-md:snap-start md:items-center md:py-5 md:ps-5 md:pe-[22px]"
                >
                  <WorkCover ad={eser.name.text} renk={eser.coverColor} boyut="kart" />
                  <div className="min-w-0">
                    <h3
                      {...dilOznitelikleri(eser.name, dil)}
                      className="font-serif text-[19px] leading-[1.2] font-semibold text-white wrap-anywhere md:text-[22px]"
                    >
                      {eser.name.text}
                    </h3>
                    {eser.description && (
                      <p
                        {...dilOznitelikleri(eser.description, dil)}
                        className="mt-1.5 text-[15px] leading-[1.5] text-white/76 wrap-anywhere"
                      >
                        {eser.description.text}
                      </p>
                    )}
                  </div>
                </article>
              ))}
            </div>
            <p className="mt-3.5 flex items-center gap-2 text-[13.5px] text-white/62 md:hidden">
              <Icon name="arrow" className="size-4 text-gold" />
              {t('worksSwipe')}
            </p>
          </>
        )}
      </div>
    </section>
  )
}
