import { getTranslations } from 'next-intl/server'
import { Button } from '@/components/ui/Button'
import { Icon } from '@/components/ui/Icon'
import { SectionHeader } from '@/components/ui/SectionHeader'
import { Link } from '@/i18n/navigation'
import { cn } from '@/lib/cn'
import { dilOznitelikleri } from '@/lib/yerel-gosterim'
import { BOLUM, type RisaleCtx } from './baglam'

// Risale-i Nur · Bir derse katılın (#dersler, koyu zemin): üç adım + iki düğme (reference.css .steps3, .step3, .dacts).
// Sağ üstteki "Ders programı" bağlantısı telefonda gizlidir (alttaki düğme aynı yere gider).
export async function RisaleDersler({ dil, sayfa }: RisaleCtx) {
  const t = await getTranslations({ locale: dil, namespace: 'risale' })

  return (
    <section id="dersler" aria-labelledby="dersler-baslik" className={cn(BOLUM, 'bg-night text-white')}>
      <div className="wrap">
        <SectionHeader
          eyebrow={t('joinEyebrow')}
          title={t('joinTitle')}
          intro={t('joinLead')}
          tone="dark"
          titleId="dersler-baslik"
          actionClassName="max-md:hidden"
          action={
            <Link
              href="/programlar"
              className="inline-flex items-center gap-2.5 border-b border-current py-2 text-base leading-[1.6] font-semibold whitespace-nowrap"
            >
              {t('joinSchedule')}
              <Icon name="arrow" className="size-[18px]" />
            </Link>
          }
        />
        {sayfa.joinSteps.length > 0 && (
          <ol className="grid grid-cols-[minmax(0,1fr)] gap-3 md:grid-cols-3 md:gap-[22px]">
            {sayfa.joinSteps.map((adim, sira) => (
              <li key={sira} className="glass-dark flex min-w-0 items-start gap-4 px-[18px] py-4 md:block md:px-[30px] md:pt-8 md:pb-7">
                <span
                  aria-hidden="true"
                  className="block w-[46px] flex-none font-serif text-[34px] leading-none font-semibold text-gold/70 md:w-auto md:text-[64px]"
                >
                  {String(sira + 1).padStart(2, '0')}
                </span>
                <div className="min-w-0">
                  <h3
                    {...dilOznitelikleri(adim.title, dil)}
                    className="font-serif text-[20px] leading-[1.2] font-semibold wrap-anywhere md:mt-3.5 md:text-[24px]"
                  >
                    {adim.title.text}
                  </h3>
                  {adim.text && (
                    <p
                      {...dilOznitelikleri(adim.text, dil)}
                      className="mt-1.5 text-[15px] text-white/80 wrap-anywhere md:mt-2.5 md:text-[16px]"
                    >
                      {adim.text.text}
                    </p>
                  )}
                </div>
              </li>
            ))}
          </ol>
        )}
        <div className="mt-7 flex flex-wrap gap-3.5 md:mt-10">
          <Button href="/programlar" variant="gold" iconEnd="arrow" className="max-md:h-[52px] max-md:min-w-0 max-md:flex-[1_1_0] max-md:px-3 max-md:text-center max-md:whitespace-normal">
            {t('joinPrograms')}
          </Button>
          <Button href="/medreseler" variant="ghost" className="max-md:h-[52px] max-md:min-w-0 max-md:flex-[1_1_0] max-md:px-3 max-md:text-center max-md:whitespace-normal">
            {t('joinMadrasas')}
          </Button>
        </div>
      </div>
    </section>
  )
}
