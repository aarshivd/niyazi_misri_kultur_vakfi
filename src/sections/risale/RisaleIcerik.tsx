import { getTranslations } from 'next-intl/server'
import { Icon } from '@/components/ui/Icon'
import { SectionHeader } from '@/components/ui/SectionHeader'
import { SisZemin } from '@/components/ui/SisZemin'
import { cn } from '@/lib/cn'
import { dilOznitelikleri } from '@/lib/yerel-gosterim'
import { BOLUM, type RisaleCtx } from './baglam'

// Risale-i Nur · Ne içerir? (#icerik, açık zemin, üst boşluk yok: Nedir? ile aynı sis zemini sürer): konu kartları (reference.css .topics, .topic).
// Telefonda üç sütun, ortalı; açıklama gizli (yalnızca simge ve başlık).
export async function RisaleIcerik({ dil, sayfa }: RisaleCtx) {
  const t = await getTranslations({ locale: dil, namespace: 'risale' })

  return (
    <section id="icerik" aria-labelledby="icerik-baslik" className={cn(BOLUM, 'bg-mist pt-0! text-ink')}>
      <SisZemin />
      <div className="wrap">
        <SectionHeader
          eyebrow={t('topicsEyebrow')}
          title={t('topicsTitle')}
          intro={sayfa.topicsLead?.text}
          introOznitelik={sayfa.topicsLead ? dilOznitelikleri(sayfa.topicsLead, dil) : undefined}
          tone="light"
          titleId="icerik-baslik"
        />
        {sayfa.topics.length > 0 && (
          <div className="grid grid-cols-[repeat(3,minmax(0,1fr))] gap-2 md:grid-cols-2 md:gap-[22px] lg:grid-cols-3">
            {sayfa.topics.map((konu, sira) => (
              <article
                key={sira}
                className="glass flex min-w-0 flex-col items-center gap-2 px-1.5 pt-3.5 pb-4 text-center md:items-start md:gap-2.5 md:p-7 md:pb-[26px] md:text-start"
              >
                <span className="grid size-10 flex-none place-items-center rounded-xl bg-[#F3E6CF] text-[#6A4B14] md:size-[52px] md:rounded-2xl">
                  <Icon name={konu.icon} className="size-5 md:size-[25px]" />
                </span>
                <h3
                  {...dilOznitelikleri(konu.title, dil)}
                  className="mt-0.5 font-serif text-[15px] leading-[1.25] font-semibold wrap-anywhere md:mt-1.5 md:text-[22px]"
                >
                  {konu.title.text}
                </h3>
                {konu.text && (
                  <p {...dilOznitelikleri(konu.text, dil)} className="text-[16px] text-pretty text-ink-2 wrap-anywhere max-md:hidden">
                    {konu.text.text}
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
