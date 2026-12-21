'use client'

import { useTranslations } from 'next-intl'
import { Icon } from '@/components/ui/Icon'
import { Link } from '@/i18n/navigation'
import { cn } from '@/lib/cn'
import { ONTANIMLI_YER } from '@/lib/ilceler'
import type { PublicVakitGunu } from '@/lib/public-dto'
import { VAKIT_ADLARI, type VakitAdi } from '@/lib/vakit-hesabi'
import { usePrayerTimes } from './usePrayerTimes'
import { useVakitDurumu } from './vakit-durumu'

const VAKIT_SIMGESI = { imsak: 'sunrise', gunes: 'sun', ogle: 'sun', ikindi: 'sunlow', aksam: 'sunset', yatsi: 'moon' } as const

// reference.css .tb-pt: şehir + günün altı vakti, sıradaki altın. ≤1240 px'te İmsak ve Güneş gizli (.opt), ≤1100 px'te grubun tamamı.
// Yer, ana sayfa kartında seçilen yerdir (`usePrayerTimes`); Merkez "Malatya" (tasarım), diğer yerler kendi adıyla görünür. Vakitler yüklenirken
// veya getirilemediğinde (başka yerin saati bu yerin adıyla görünmesin diye) şerit çizilmez.
export function PrayerStrip({ gunler }: { gunler: readonly PublicVakitGunu[] }) {
  const t = useTranslations()
  const { yer, gunler: yerinGunleri } = usePrayerTimes(gunler)
  const { gun, siradaki } = useVakitDurumu(yerinGunleri)
  if (!gun) return null
  return (
    <div role="group" aria-label={t('topStrip.prayerGroup')} className="flex items-center gap-[18px] max-lg:hidden">
      <span className="flex items-center gap-[7px] border-e border-white/18 pe-[18px] font-semibold text-white">
        <Icon name="pin" className="size-4 text-gold" />
        {yer === ONTANIMLI_YER ? t('topStrip.city') : t(`places.${yer}`)}
      </span>
      <ul className="flex gap-4">
        {VAKIT_ADLARI.map((ad) => {
          const simdiki = siradaki && !siradaki.yarin && siradaki.ad === ad
          return (
            <li
              key={ad}
              className={cn('flex items-baseline gap-1.5', simdiki ? 'text-gold' : 'text-white/70', (ad === 'imsak' || ad === 'gunes') && 'max-xl:hidden')}
            >
              {t(`prayer.names.${ad}`)}{' '}
              <b className={cn('font-semibold tabular-nums', simdiki ? 'text-gold' : 'text-white')}>{gun.times[ad]}</b>
            </li>
          )
        })}
      </ul>
    </div>
  )
}

// reference.css .pchip: telefonda üst çubukta "Akşam 17:40"; ana sayfadaki vakitler bölümüne bağlanır, bölüm kapalıysa bağlantısız.
export function PrayerChip({ gunler, bolumVar }: { gunler: readonly PublicVakitGunu[]; bolumVar: boolean }) {
  const t = useTranslations()
  const { gunler: yerinGunleri } = usePrayerTimes(gunler)
  const { gun, siradaki, baglandi } = useVakitDurumu(yerinGunleri)
  if (!gun) return null

  // Bağlanmadan önce yer tutar (görünmez): sunucu çıktısı sıradaki vakti bilmez, düzen kaymasın.
  const ad: VakitAdi = siradaki?.ad ?? 'aksam'
  const saat = siradaki?.saat ?? gun.times[ad]
  const ada = t(`prayer.names.${ad}`)
  const icerik = (
    <>
      <Icon name={VAKIT_SIMGESI[ad]} className="size-[17px] text-gold" />
      {ada} <b className="font-black tabular-nums text-gold">{saat}</b>
    </>
  )
  const sinif = cn(
    'h-[38px] items-center gap-[7px] whitespace-nowrap rounded-full border border-white/18 bg-white/8 px-[13px] text-[13.5px] font-semibold text-white md:hidden inline-flex',
    !baglandi && 'invisible',
  )
  return bolumVar ? (
    <Link href="/#vakitler" aria-label={t('header.nextPrayerLabel', { name: ada, time: saat })} className={sinif}>
      {icerik}
    </Link>
  ) : (
    <span aria-label={t('header.nextPrayerLabel', { name: ada, time: saat })} role="group" className={sinif}>
      {icerik}
    </span>
  )
}
