import { getTranslations } from 'next-intl/server'
import { Desen } from '@/components/ui/Desen'
import { Icon } from '@/components/ui/Icon'
import { SectionHeader } from '@/components/ui/SectionHeader'
import { cn } from '@/lib/cn'
import { dilOznitelikleri } from '@/lib/yerel-gosterim'
import { BOLUM, type VakfimizCtx } from './baglam'

// Vakfımız · Amacımız (#amac, koyu zemin): dört ilke kartı (reference.css .pillars, .pillar, .pi). Telefonda simge ve başlık yan yana, metin altta.
export async function VakfimizAmaclar({ dil, sayfa }: VakfimizCtx) {
  const t = await getTranslations({ locale: dil, namespace: 'about' })

  return (
    <section id="amac" aria-labelledby="amac-baslik" className={cn(BOLUM, 'bg-night text-white')}>
      <Desen />
      <div className="wrap">
        <SectionHeader eyebrow={t('aimsEyebrow')} title={t('aimsTitle')} intro={t('aimsLead')} tone="dark" titleId="amac-baslik" />
        {sayfa.principles.length > 0 && (
          <div className="grid grid-cols-[minmax(0,1fr)] gap-3 md:grid-cols-2 md:gap-[22px] lg:grid-cols-4">
            {sayfa.principles.map((ilke, sira) => (
              <article
                key={sira}
                className="glass-dark flex min-w-0 flex-row flex-wrap items-center gap-x-3.5 gap-y-3 p-5 md:flex-col md:items-stretch md:gap-3 md:px-7 md:pt-[30px] md:pb-7"
              >
                <span className="grid size-[46px] flex-none place-items-center rounded-full border border-white/15 bg-white/7 text-gold md:size-14">
                  <Icon name={ilke.icon} className="size-[22px] stroke-[1.5] md:size-[26px]" />
                </span>
                <h3
                  {...dilOznitelikleri(ilke.title, dil)}
                  className="min-w-0 font-serif text-[21px] leading-[1.2] font-semibold wrap-anywhere md:mt-1.5 md:text-[24px]"
                >
                  {ilke.title.text}
                </h3>
                {ilke.text && (
                  <p
                    {...dilOznitelikleri(ilke.text, dil)}
                    className="basis-full text-[16px] text-pretty text-white/80 wrap-anywhere md:basis-auto"
                  >
                    {ilke.text.text}
                  </p>
                )}
              </article>
            ))}
          </div>
        )}
      </div>
    </section>
  )
}
