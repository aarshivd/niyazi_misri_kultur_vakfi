import { getTranslations } from 'next-intl/server'
import { WorkCover } from '@/components/icerik/WorkCover'
import { Button } from '@/components/ui/Button'
import { Icon } from '@/components/ui/Icon'
import type { IconAdi } from '@/components/ui/icon-adlari'
import { SectionHeader } from '@/components/ui/SectionHeader'
import { SisZemin } from '@/components/ui/SisZemin'
import { cn } from '@/lib/cn'
import { dilOznitelikleri } from '@/lib/yerel-gosterim'
import { BOLUM, type EserCtx, type RisaleCtx } from './baglam'

// Kitle çipi simgesi panelde seçilmemişse sıraya göre (tasarımdaki sıra): kandil · kep · yıldız · kişi · kişiler.
const ONTANIMLI_KITLE_SIMGELERI: readonly IconAdi[] = ['lamp', 'grad', 'star', 'user', 'users']

// "Önerimiz: ..." gibi kısa bir ön ek ":" ile bitiyorsa kalın yazılır (reference.css .st-tip p b).
function onekAyir(metin: string): { onek: string; kalan: string } | null {
  const i = metin.indexOf(':')
  return i > 0 && i <= 32 ? { onek: metin.slice(0, i + 1), kalan: metin.slice(i + 1) } : null
}

// Risale-i Nur · Nereden başlamalı? (#baslangic, açık zemin): öne çıkan büyük kart + dört kart + öneri kutusu (reference.css .starters, .st, .st-tip).
// Öne çıkan (`highlight`) ilk başlangıç kartı en başa alınır; geri kalan sıra korunur.
export async function RisaleBaslangic({ dil, sayfa, eserler }: RisaleCtx & EserCtx) {
  const t = await getTranslations({ locale: dil, namespace: 'risale' })
  const oner = eserler.find((e) => e.highlight)
  const kartlar = oner ? [oner, ...eserler.filter((e) => e !== oner)] : eserler
  const ipucu = sayfa.startersTip ? onekAyir(sayfa.startersTip.text) : null

  return (
    <section id="baslangic" aria-labelledby="baslangic-baslik" className={cn(BOLUM, 'bg-mist text-ink')}>
      <SisZemin />
      <div className="wrap">
        <SectionHeader eyebrow={t('startEyebrow')} title={t('startTitle')} intro={t('startLead')} tone="light" titleId="baslangic-baslik" />

        {kartlar.length > 0 && (
          <div className="grid grid-cols-[minmax(0,1fr)] gap-3 md:grid-cols-2 md:gap-[22px] lg:grid-cols-[minmax(0,1.12fr)_minmax(0,1fr)_minmax(0,1fr)]">
            {kartlar.map((eser, sira) => {
              const buyuk = eser === oner
              const simge = eser.audienceIcon ?? ONTANIMLI_KITLE_SIMGELERI[sira % ONTANIMLI_KITLE_SIMGELERI.length]!
              return (
                <article
                  key={sira}
                  className={cn(
                    'glass flex min-w-0 flex-col items-start gap-2.5',
                    // Telefon: başlık solda, kitle çipi sağda (öne çıkan kartta sol sütunda küçük cilt).
                    'max-md:grid',
                    buyuk
                      ? 'max-md:grid-cols-[84px_minmax(0,1fr)] max-md:items-start max-md:justify-items-start max-md:gap-x-2.5 max-md:gap-y-1.5 max-md:p-5 md:col-span-full md:px-[34px] md:pt-[34px] md:pb-8 lg:col-span-1 lg:row-span-2'
                      : 'max-md:grid-cols-[minmax(0,1fr)_auto] max-md:items-center max-md:gap-x-2.5 max-md:gap-y-1.5 max-md:px-[18px] max-md:py-4 md:p-[26px]',
                  )}
                >
                  {buyuk && <WorkCover ad={eser.name.text} renk={eser.coverColor} boyut="buyuk" className="max-md:col-start-1 max-md:row-span-3 max-md:row-start-1 md:mb-4" />}
                  {eser.audience && (
                    <span
                      {...dilOznitelikleri(eser.audience, dil)}
                      className={cn(
                        'inline-flex min-w-0 items-center gap-[7px] rounded-full bg-[#F3E6CF] px-2.5 py-[5px] text-[12px] font-bold tracking-[.03em] text-[#6A4B14] md:px-3 md:py-1.5 md:text-[13px]',
                        buyuk ? 'max-md:col-start-2 max-md:row-start-1 max-md:justify-self-start' : 'max-md:col-start-2 max-md:row-start-1 max-md:justify-self-end',
                      )}
                    >
                      <Icon name={simge} className={cn('size-[15px] flex-none', !buyuk && 'max-md:hidden')} />
                      <span className="min-w-0 wrap-anywhere">{eser.audience.text}</span>
                    </span>
                  )}
                  <h3
                    {...dilOznitelikleri(eser.name, dil)}
                    className={cn(
                      'font-serif font-semibold wrap-anywhere',
                      buyuk
                        ? 'text-[26px] leading-[1.2] max-md:col-start-2 max-md:row-start-2 md:mt-1 md:text-[40px] md:leading-[1.1]'
                        : 'text-[20px] leading-[1.2] max-md:col-start-1 max-md:row-start-1 md:mt-1 md:text-[26px]',
                    )}
                  >
                    {eser.name.text}
                  </h3>
                  {eser.placeInCollection && (
                    <span
                      {...dilOznitelikleri(eser.placeInCollection, dil)}
                      className={cn(
                        'flex items-center gap-2 text-[13.5px] font-semibold text-gold-ink md:text-[14.5px]',
                        buyuk ? 'max-md:col-start-2 max-md:row-start-3' : 'max-md:col-span-full',
                      )}
                    >
                      <Icon name="book" className="size-4 flex-none" />
                      <span className="min-w-0 wrap-anywhere">{eser.placeInCollection.text}</span>
                    </span>
                  )}
                  {eser.description && (
                    <p
                      {...dilOznitelikleri(eser.description, dil)}
                      className={cn(
                        'text-ink-2 wrap-anywhere',
                        buyuk
                          ? 'text-[15.5px] leading-[1.55] max-md:col-span-full max-md:row-start-4 max-md:mt-1 md:mt-1 md:text-[18px] md:leading-[1.65]'
                          : 'text-[15px] leading-[1.55] max-md:col-span-full md:text-[16px] md:leading-[1.6]',
                      )}
                    >
                      {eser.description.text}
                    </p>
                  )}
                </article>
              )
            })}
          </div>
        )}

        {sayfa.startersTip && (
          <div className="glass mt-[22px] flex flex-wrap items-center gap-3.5 p-[18px] md:flex-nowrap md:gap-[18px] md:py-5 md:ps-[26px] md:pe-[22px]">
            <Icon name="info" className="size-[26px] flex-none text-gold-ink max-md:hidden" />
            <p
              {...dilOznitelikleri(sayfa.startersTip, dil)}
              className="min-w-0 flex-[1_1_100%] text-[15px] text-ink-2 wrap-anywhere md:flex-1 md:text-[16.5px]"
            >
              {ipucu ? (
                <>
                  <b className="font-bold text-ink">{ipucu.onek}</b>
                  {ipucu.kalan}
                </>
              ) : (
                sayfa.startersTip.text
              )}
            </p>
            <Button href="/medreseler" variant="ink" iconEnd="arrow" className="max-md:h-[50px] max-md:flex-[1_1_100%] md:flex-none">
              {t('startNearest')}
            </Button>
          </div>
        )}
      </div>
    </section>
  )
}
