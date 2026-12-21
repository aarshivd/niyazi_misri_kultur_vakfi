import { getTranslations } from 'next-intl/server'
import { SssKutusu } from '@/components/sayfa/SssKutusu'
import { Button } from '@/components/ui/Button'
import { Desen } from '@/components/ui/Desen'
import { Photo } from '@/components/ui/Photo'
import { SisZemin } from '@/components/ui/SisZemin'
import type { Dil } from '@/lib/diller'
import type { PublicAyarlar, PublicGorunum } from '@/lib/public-dto'

type Props = {
  dil: Dil
  faq: PublicAyarlar['faq']
  gorsel: PublicGorunum['pageImages']['registrationCtaImage']
}

// Kayıt ve İletişim · Sık sorulanlar (#sss, açık zemin): solda `<details>` listesi (reference.css .faq), sağda "Size en yakın medreseyi bulun" kutusu
// (.cta-x.alt: soldan koyu örtü, sağda medrese fotoğrafı; telefonda üstte fotoğraf, altta koyu). SSS panelden düzenlenir (Site ayarları → `faq`);
// boşsa kutu ve `FAQPage` yapısal verisi çizilmez.
export async function SikSorulanlar({ dil, faq, gorsel }: Props) {
  const t = await getTranslations({ locale: dil, namespace: 'registration' })

  return (
    <section
      id="sss"
      aria-labelledby={faq.length > 0 ? 'sss-baslik' : undefined}
      className="relative scroll-mt-[117px] bg-mist py-16 text-ink md:scroll-mt-[65px] md:py-20"
    >
      <SisZemin />
      <div className="wrap relative grid grid-cols-1 items-start gap-7 lg:grid-cols-[minmax(0,1.15fr)_minmax(0,1fr)]">
        <SssKutusu dil={dil} sorular={faq} baslik={t('faqTitle')} baslikId="sss-baslik" />

        {/* .cta-x.alt */}
        <div className="relative isolate flex flex-col overflow-hidden rounded-[26px] bg-night-2 text-white shadow-[0_30px_70px_rgba(0,0,0,.3)] md:min-h-[300px] md:flex-row md:items-center">
          <div
            aria-hidden="true"
            className="absolute inset-x-0 top-0 -z-20 h-[62%] md:inset-y-0 md:start-auto md:end-0 md:h-auto md:w-[60%]"
          >
            <Photo
              src={gorsel.image.url}
              alt=""
              focalX={gorsel.image.focalX} blur={gorsel.image.blurDataURL}
              focalY={gorsel.image.focalY}
              tasarimKonumu={
                gorsel.position === 'tasarim'
                  ? { masaustu: '50% 38%', telefon: '50% 0%' }
                  : undefined
              }
              sizes="(min-width: 1101px) 480px, 100vw"
              className="size-full"
            />
          </div>
          <div
            aria-hidden="true"
            className="absolute inset-0 -z-10 bg-[linear-gradient(180deg,color-mix(in_srgb,var(--color-night-2)_20%,transparent)_0%,color-mix(in_srgb,var(--color-night-2)_85%,transparent)_42%,var(--color-night-2)_62%)] md:bg-[linear-gradient(90deg,var(--color-night-2)_36%,color-mix(in_srgb,var(--color-night-2)_72%,transparent)_54%,color-mix(in_srgb,var(--color-night-2)_10%,transparent)_82%)] md:rtl:bg-[linear-gradient(270deg,var(--color-night-2)_36%,color-mix(in_srgb,var(--color-night-2)_72%,transparent)_54%,color-mix(in_srgb,var(--color-night-2)_10%,transparent)_82%)]"
          />
          <div
            aria-hidden="true"
            className="absolute inset-0 -z-[5] [mask-image:linear-gradient(90deg,#000_30%,transparent_58%)] rtl:[mask-image:linear-gradient(270deg,#000_30%,transparent_58%)]"
          >
            <Desen />
          </div>
          <div className="relative max-w-[720px] px-5 pt-[120px] pb-[26px] md:px-12 md:py-10">
            <h3 className="font-serif text-[26px] leading-[1.15] font-semibold text-balance wrap-anywhere md:text-[36px]">
              {t('findTitle')}
            </h3>
            <p className="mt-2.5 text-[17px] text-pretty text-white/84 wrap-anywhere">
              {t('findText')}
            </p>
            <div className="mt-6 flex flex-wrap gap-3.5">
              <Button
                href="/medreseler"
                iconEnd="arrow"
                className="max-md:h-[52px] max-md:flex-[1_1_100%]"
              >
                {t('findAction')}
              </Button>
            </div>
          </div>
        </div>
      </div>
    </section>
  )
}
