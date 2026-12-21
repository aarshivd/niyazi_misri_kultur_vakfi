import { getTranslations } from 'next-intl/server'
import { CeviriNotu } from '@/components/icerik/CeviriNotu'
import { RichText } from '@/components/icerik/RichText'
import { Eyebrow } from '@/components/ui/Eyebrow'
import { SisZemin } from '@/components/ui/SisZemin'
import { cn } from '@/lib/cn'
import { dilOznitelikleri } from '@/lib/yerel-gosterim'
import { BOLUM, H2, type VakfimizCtx } from './baglam'

// Vakfımız · Tarihçe (#tarihce, açık zemin): solda başlık + gövde, sağda cam kutuda kilometre taşları (reference.css .two, .vtl).
export async function VakfimizTarihce({ dil, sayfa }: VakfimizCtx) {
  const t = await getTranslations({ locale: dil, namespace: 'about' })
  const taslar = sayfa.milestones

  return (
    <section id="tarihce" aria-labelledby="tarihce-baslik" className={cn(BOLUM, 'bg-mist text-ink')}>
      <SisZemin />
      <div className="wrap grid grid-cols-[minmax(0,1fr)] items-start gap-9 md:gap-[72px] lg:grid-cols-[minmax(0,1.1fr)_minmax(0,.9fr)]">
        <div className="min-w-0">
          <Eyebrow tone="light">{t('historyEyebrow')}</Eyebrow>
          <h2 id="tarihce-baslik" className={H2}>
            {t('historyTitle')}
          </h2>
          {sayfa.history && (
            <div className="mt-6">
              {sayfa.ceviriNotu && <CeviriNotu dil={dil} />}
              <RichText metin={sayfa.history} dil={dil} baslikKaydir={1} />
            </div>
          )}
        </div>

        {taslar.length > 0 && (
          <div className="glass min-w-0 px-8 pt-[30px] pb-[22px]">
            <Eyebrow tone="light">{t('milestones')}</Eyebrow>
            <ol className="relative mt-3.5 grid gap-1 ps-[34px] before:absolute before:start-[9px] before:top-3 before:bottom-3 before:w-px before:bg-[linear-gradient(180deg,var(--color-gold-ink),color-mix(in_srgb,var(--color-gold-ink)_20%,transparent))] before:content-['']">
              {taslar.map((tas, sira) => {
                const simdi = sira === taslar.length - 1
                return (
                  <li
                    key={sira}
                    className={cn(
                      "relative py-3.5 before:absolute before:start-[-30px] before:top-5 before:size-[11px] before:rounded-full before:border-2 before:border-gold-ink before:content-['']",
                      simdi
                        ? 'before:bg-gold before:shadow-[0_0_0_5px_color-mix(in_srgb,var(--color-gold)_28%,transparent)]'
                        : 'before:bg-mist',
                    )}
                  >
                    {tas.yearLabel && (
                      <b
                        {...dilOznitelikleri(tas.yearLabel, dil)}
                        className="block text-[13px] leading-[1.2] font-semibold tracking-[.16em] text-gold-ink wrap-anywhere"
                      >
                        {tas.yearLabel.text}
                      </b>
                    )}
                    <span
                      {...dilOznitelikleri(tas.text, dil)}
                      className={cn('block text-[15.5px] leading-normal text-ink wrap-anywhere md:text-[17px]', tas.yearLabel && 'mt-1.5')}
                    >
                      {tas.text.text}
                    </span>
                  </li>
                )
              })}
            </ol>
          </div>
        )}
      </div>
    </section>
  )
}
