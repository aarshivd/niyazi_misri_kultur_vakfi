'use client'

import { useTranslations } from 'next-intl'
import { useEffect } from 'react'
import { Desen } from '@/components/ui/Desen'
import { Button } from '@/components/ui/Button'

// Dil düzeninde hata sayfası (docs/04-sayfalar/08). Hata ayrıntısı ziyaretçiye gösterilmez: sunucudaki ayrıntı Next tarafından günlüğe yazılır,
// burada yalnızca eşleştirme için `digest` kaydedilir. `retry()` sunucudan yeniden getirir (Next 16; `reset()` yalnızca durumu temizler).
// Görünüm `PageHero tur="patx"` ile aynıdır; PageHero sunucu bileşeni (ekmek) olduğundan istemci hata sınırında aynı sınıflar yinelenir.
export default function DilHatasi({ error, retry }: { error: Error & { digest?: string }; retry: () => void }) {
  const t = useTranslations('common')
  const tNav = useTranslations('nav')
  const tEylem = useTranslations('actions')

  useEffect(() => {
    console.error('[hata sayfası]', error.digest ?? '')
  }, [error])

  return (
    <section className="relative isolate z-[2] flex flex-col justify-end bg-night-2 pt-24 text-white [--fade:var(--color-night)] max-md:-mt-[60px] md:pt-[150px] lg:min-h-[500px] lg:pt-[148px]">
      <div
        aria-hidden="true"
        className="absolute inset-0 -z-20 bg-[radial-gradient(48%_90%_at_88%_10%,color-mix(in_srgb,var(--color-gold)_15%,transparent),transparent_62%)] rtl:bg-[radial-gradient(48%_90%_at_12%_10%,color-mix(in_srgb,var(--color-gold)_15%,transparent),transparent_62%)]"
      />
      <div aria-hidden="true" className="absolute inset-0 -z-[15]">
        <Desen acik />
      </div>
      <div aria-hidden="true" className="phero-ort-duz phero-ort-patx absolute inset-0 -z-10" />
      <div className="wrap pb-9 md:pb-[72px]">
        <h1 className="mt-3.5 font-serif text-[44px] leading-[1.04] font-semibold tracking-[-.012em] wrap-anywhere md:mt-[18px] md:text-[64px] lg:text-[80px]">
          {t('errorTitle')}
        </h1>
        <p className="mt-3.5 max-w-[660px] wrap-anywhere text-[16.5px] leading-[1.6] text-white/86 md:mt-[22px] md:text-[19.5px]">{t('errorText')}</p>
        <div className="mt-[22px] flex flex-wrap gap-4 md:mt-[34px] [&>*]:max-md:h-[54px] [&>*]:max-md:flex-[1_1_100%]">
          <Button onClick={() => retry()}>{tEylem('retry')}</Button>
          <Button href="/" variant="ghost">
            {tNav('home')}
          </Button>
        </div>
      </div>
    </section>
  )
}
