import { getTranslations } from 'next-intl/server'
import { CeviriNotu } from '@/components/icerik/CeviriNotu'
import { RichText } from '@/components/icerik/RichText'
import { Eyebrow } from '@/components/ui/Eyebrow'
import { Icon } from '@/components/ui/Icon'
import { SisZemin } from '@/components/ui/SisZemin'
import { cn } from '@/lib/cn'
import { dilOznitelikleri } from '@/lib/yerel-gosterim'
import { BOLUM, H2, type RisaleCtx } from './baglam'

// Risale-i Nur · Nedir? (#nedir, açık zemin): solda başlık + gövde, sağda dört bilgi kutusu (reference.css .two, .facts, .fact).
// Telefonda bilgi kutuları 2 sütun, simge üstte.
export async function RisaleNedir({ dil, sayfa }: RisaleCtx) {
  const t = await getTranslations({ locale: dil, namespace: 'risale' })

  return (
    <section id="nedir" aria-labelledby="nedir-baslik" className={cn(BOLUM, 'bg-mist text-ink')}>
      <SisZemin />
      <div className="wrap grid grid-cols-[minmax(0,1fr)] items-start gap-7 md:gap-[72px] lg:grid-cols-[minmax(0,1.1fr)_minmax(0,.9fr)]">
        <div className="min-w-0">
          <Eyebrow tone="light">{t('whatIsEyebrow')}</Eyebrow>
          <h2 id="nedir-baslik" className={H2}>
            {t('whatIsTitle')}
          </h2>
          <div className="mt-6">
            {sayfa.ceviriNotu && <CeviriNotu dil={dil} />}
            <RichText metin={sayfa.whatIs} dil={dil} baslikKaydir={1} />
          </div>
        </div>

        {sayfa.facts.length > 0 && (
          <dl className="grid min-w-0 grid-cols-[repeat(2,minmax(0,1fr))] gap-2.5 md:grid-cols-[minmax(0,1fr)] md:gap-3">
            {sayfa.facts.map((bilgi, sira) => (
              // dt/dd, dl'nin (veya tek bir kapsayıcı div'in) doğrudan çocuğu olmalı (axe dlitem/definition-list): simge, dt ve dd tek ızgarada.
              <div
                key={sira}
                className="glass grid min-w-0 grid-cols-1 content-start justify-items-start p-4 md:grid-cols-[22px_minmax(0,1fr)] md:gap-x-3.5 md:px-5 md:py-[18px]"
              >
                <Icon name={bilgi.icon} className="mb-2.5 size-[22px] flex-none text-gold-ink md:col-start-1 md:row-span-2 md:mb-0 md:mt-0.5" />
                <dt
                  {...dilOznitelikleri(bilgi.label, dil)}
                  className="min-w-0 text-[11.5px] font-bold tracking-[.12em] text-gold-ink uppercase wrap-anywhere md:col-start-2 md:text-[13px] md:tracking-[.14em]"
                >
                  {bilgi.label.text}
                </dt>
                <dd
                  {...dilOznitelikleri(bilgi.value, dil)}
                  className="mt-1 min-w-0 text-[15px] leading-[1.45] text-ink wrap-anywhere md:col-start-2 md:text-[16.5px] md:leading-[1.6]"
                >
                  {bilgi.value.text}
                </dd>
              </div>
            ))}
          </dl>
        )}
      </div>
    </section>
  )
}
