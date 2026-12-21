import { getTranslations } from 'next-intl/server'
import { AcKapaDugme, AcKapaKap } from '@/components/ui/AcKapa'
import { Icon } from '@/components/ui/Icon'
import { SectionHeader } from '@/components/ui/SectionHeader'
import { SisZemin } from '@/components/ui/SisZemin'
import { cn } from '@/lib/cn'
import { dilOznitelikleri } from '@/lib/yerel-gosterim'
import { BOLUM, type RisaleCtx } from './baglam'
import './Risale.css'

// Telefonda ilk üç durak görünür (reference.css .htl .xtra); kalanlar "Tüm tarihçeyi göster" ile açılır.
const TELEFONDA_GORUNEN = 3

// Risale-i Nur · Tarihçe (#tarihce, açık zemin): masaüstünde ortada çizgi, kartlar iki yana dağılır; telefonda tek sütun (reference.css .htl, .hi).
export async function RisaleTarihce({ dil, sayfa }: RisaleCtx) {
  const t = await getTranslations({ locale: dil, namespace: 'risale' })
  const duraklar = sayfa.history

  return (
    <section id="tarihce" aria-labelledby="tarihce-baslik" className={cn(BOLUM, 'bg-mist text-ink')}>
      <SisZemin />
      <div className="wrap">
        <SectionHeader
          eyebrow={t('historyEyebrow')}
          title={t('historyTitle')}
          intro={sayfa.historyLead?.text}
          introOznitelik={sayfa.historyLead ? dilOznitelikleri(sayfa.historyLead, dil) : undefined}
          tone="light"
          titleId="tarihce-baslik"
        />
        {duraklar.length > 0 && (
          <AcKapaKap hedefId="tarihce-duraklari">
            <ol id="tarihce-duraklari" className="risale-htl">
              {duraklar.map((durak, sira) => (
                <li
                  key={sira}
                  className={cn(
                    'risale-hi glass min-w-0 px-[18px] pt-4 pb-[18px] md:px-7 md:pt-6 md:pb-[26px]',
                    sira >= TELEFONDA_GORUNEN && 'risale-ek',
                  )}
                >
                  <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-2.5">
                    {durak.years && (
                      <span className="font-serif text-[24px] leading-none font-semibold text-gold-ink [font-variant-numeric:lining-nums] md:text-[32px]">
                        <bdi dir="ltr">{durak.years}</bdi>
                      </span>
                    )}
                    {durak.place && (
                      <span
                        {...dilOznitelikleri(durak.place, dil)}
                        className="inline-flex min-w-0 items-center gap-1.5 rounded-full bg-[#F3E6CF] px-2.5 py-[5px] text-[12px] font-bold tracking-[.03em] text-[#6A4B14] md:px-3 md:py-1.5 md:text-[13px]"
                      >
                        <Icon name={durak.icon} className="size-3.5 flex-none" />
                        <span className="min-w-0 wrap-anywhere">{durak.place.text}</span>
                      </span>
                    )}
                  </div>
                  <h3
                    {...dilOznitelikleri(durak.title, dil)}
                    className="mt-2.5 font-serif text-[19px] leading-[1.25] font-semibold wrap-anywhere md:mt-3.5 md:text-[22px]"
                  >
                    {durak.title.text}
                  </h3>
                  {durak.text && (
                    <p
                      {...dilOznitelikleri(durak.text, dil)}
                      className="mt-1.5 text-[15px] leading-[1.55] text-ink-2 wrap-anywhere md:mt-2 md:text-[16px] md:leading-[1.6]"
                    >
                      {durak.text.text}
                    </p>
                  )}
                </li>
              ))}
            </ol>
            {duraklar.length > TELEFONDA_GORUNEN && (
              <AcKapaDugme
                kapaliEtiket={t('historyMore')}
                acikEtiket={t('historyLess')}
                className="mt-3.5 h-[50px] w-full items-center justify-center gap-2 rounded-full border border-[rgba(16,25,23,.18)] bg-white/62 text-[15px] font-semibold text-ink md:hidden!"
                ikonClassName="size-[18px]"
              />
            )}
          </AcKapaKap>
        )}
        {sayfa.sourcesNote && (
          <p
            {...dilOznitelikleri(sayfa.sourcesNote, dil)}
            className="mt-4 flex items-start gap-2.5 text-[13px] leading-normal text-ink-3 md:mt-1.5 md:text-[14px]"
          >
            <Icon name="info" className="mt-px size-[17px] flex-none text-gold-ink" />
            <span className="min-w-0 wrap-anywhere">{sayfa.sourcesNote.text}</span>
          </p>
        )}
      </div>
    </section>
  )
}
