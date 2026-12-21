'use client'

import { useTranslations } from 'next-intl'
import { usePrayerTimes } from '@/components/kabuk/usePrayerTimes'
import { useVakitDurumu } from '@/components/kabuk/vakit-durumu'
import { Icon } from '@/components/ui/Icon'
import type { IconAdi } from '@/components/ui/icon-adlari'
import { cn } from '@/lib/cn'
import type { Dil } from '@/lib/dil-kodlari'
import { VAKIT_YERLERI } from '@/lib/ilceler'
import { formatDate } from '@/lib/intl'
import type { PublicVakitGunu } from '@/lib/public-dto'
import { VAKIT_ADLARI, type VakitAdi } from '@/lib/vakit-hesabi'
import { useSimdi } from './useSimdi'
import { gunOgleni, kalanSure } from './vakit-karti'

const VAKIT_SIMGESI: Record<VakitAdi, IconAdi> = { imsak: 'moon', gunes: 'sunrise', ogle: 'sun', ikindi: 'sunlow', aksam: 'sunset', yatsi: 'moon' }

type Props = {
  /** Malatya · Merkez'in bugün ve yarın vakitleri (sunucu okur; yoksa boş dizi). Diğer yerler seçilince `/api/vakitler`'den gelir. */
  gunler: readonly PublicVakitGunu[]
  dil: Dil
  /** Sunucunun şimdisi (ISO): ilk çizim bununla yapılır. */
  an: string
}

// reference.css .gd.pt: tarih, yer seçimi, altı vakit (sıradaki altın), kalan süre ve kaynak. Sıradaki vakit istemcide bağlandıktan sonra
// bilinir (`useVakitDurumu`). Yer seçimi tarayıcıda hatırlanır ve üst şerit/çip ile paylaşılır (`usePrayerTimes`).
export function NamazVakitleriKarti({ gunler, dil, an }: Props) {
  const t = useTranslations()
  const { yer, setYer, gunler: yerinGunleri, durum } = usePrayerTimes(gunler)
  const { gun, siradaki, baglandi } = useVakitDurumu(yerinGunleri)
  const simdi = useSimdi(an)
  const yukleniyor = !gun && durum === 'yukleniyor'

  const tarih = gun ? formatDate(gunOgleni(gun.date), dil, 'uzun') : formatDate(simdi, dil, 'uzun')
  const kalan = baglandi && siradaki ? kalanSure(siradaki, simdi) : null
  const kalanMetni = kalan
    ? t.rich(`prayer.${kalan.anahtar}`, {
        name: t(`prayer.names.${kalan.vakit}`),
        hours: kalan.hours,
        minutes: kalan.minutes,
        b: (parcalar) => <b className="font-bold text-gold">{parcalar}</b>,
      })
    : null

  return (
    <article
      id="vakitler"
      className="glass-dark flex flex-col px-[18px] pt-[22px] pb-[18px] max-md:scroll-mt-[76px] md:px-[30px] md:pt-7 md:pb-6"
    >
      <div className="flex items-start justify-between gap-4">
        <div className="min-w-0">
          <h3 className="font-serif text-[23px] leading-[1.2] font-semibold text-balance wrap-anywhere md:text-[27px]">{t('prayer.title')}</h3>
          <p className="mt-1.5 text-[15px] text-white/74">{tarih}</p>
        </div>
        <span className="grid size-[52px] flex-none place-items-center rounded-full border border-white/15 bg-white/7 text-gold">
          <Icon name="mosque" className="size-6 [stroke-width:1.5]" />
        </span>
      </div>

      <label className="relative mt-4 block h-11 rounded-xl border border-white/14 bg-white/6 has-[select:focus-visible]:outline-2 has-[select:focus-visible]:outline-offset-3 has-[select:focus-visible]:outline-gold">
        <Icon name="pin" className="pointer-events-none absolute start-3.5 top-1/2 size-[17px] -translate-y-1/2 text-gold" />
        <select
          aria-label={t('prayer.placeSelect')}
          value={yer}
          onChange={(e) => setYer(e.target.value)}
          className="h-full w-full min-w-0 cursor-pointer appearance-none border-0 bg-transparent ps-[41px] pe-9 text-[15px] font-semibold text-white outline-none [&_option]:text-[#111]" /* reference.css .psel select option */
        >
          {VAKIT_YERLERI.map((kod) => (
            <option key={kod} value={kod}>
              {t(`places.${kod}`)}
            </option>
          ))}
        </select>
        <Icon name="down" className="pointer-events-none absolute end-1.5 top-1/2 size-[17px] -translate-y-1/2 text-gold" />
      </label>

      {gun || yukleniyor ? (
        <>
          <ul className="mt-3.5 grid gap-1.5" aria-busy={yukleniyor || undefined}>
            {VAKIT_ADLARI.map((ad) => {
              const siradakiMi = baglandi && siradaki !== null && !siradaki.yarin && siradaki.ad === ad
              return (
                <li
                  key={ad}
                  className={cn(
                    'flex h-[46px] items-center gap-3.5 rounded-[13px] px-4',
                    siradakiMi ? 'bg-gold text-on-gold' : 'bg-white/3 text-white/88',
                  )}
                >
                  <Icon name={VAKIT_SIMGESI[ad]} className={cn('size-5', siradakiMi ? 'text-on-gold' : 'text-gold')} />
                  <span className="min-w-0 wrap-anywhere">{t(`prayer.names.${ad}`)}</span>
                  {siradakiMi && (
                    <em className="rounded-full bg-on-gold/12 px-[9px] py-[3px] text-[12.5px] font-bold tracking-[.06em] whitespace-nowrap not-italic">
                      {t('prayer.next')}
                    </em>
                  )}
                  <b
                    dir="ltr"
                    className={cn('ms-auto text-lg leading-none font-semibold tabular-nums', siradakiMi ? 'text-on-gold' : 'text-white')}
                  >
                    {gun ? gun.times[ad] : '--:--'}
                  </b>
                </li>
              )
            })}
          </ul>
          {/* Sıradaki vakit bağlanınca bilinir; satır yer tutar, düzen kaymaz. */}
          <p className="mt-3.5 min-h-[23px] text-[14.5px] text-white/80">{kalanMetni}</p>
        </>
      ) : (
        <p className="mt-3.5 mb-3.5 rounded-[13px] bg-white/3 px-4 py-3 text-[14.5px] text-white/80">{t('prayer.unavailable')}</p>
      )}

      <p className="mt-auto flex justify-between gap-3 pt-3.5 text-[13.5px] text-white/66">
        <span>{gun?.source === 'aladhan' ? t('prayer.sourceFallback') : t('prayer.source')}</span>
      </p>
    </article>
  )
}
