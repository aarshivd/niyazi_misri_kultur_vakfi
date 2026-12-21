'use client'

// Sayfalar · Ders listesi bloğunun kartları: oturumlar sunucuyla aynı saf fonksiyonla (`siradakiOturumlar`) hesaplanır; ilk çizim sunucunun
// anıyla yapılır, bağlanınca tarayıcının şimdisine geçilir (`useSimdi`). İstemciye yalnızca kartın çizdiği dar ders verisi gelir.
import { useLocale, useTranslations } from 'next-intl'
import { useMemo } from 'react'
import { Icon } from '@/components/ui/Icon'
import { Link } from '@/i18n/navigation'
import { siradakiOturumlar, type Donem } from '@/lib/ders-takvimi'
import type { Dil } from '@/lib/diller'
import { DersKarti } from '@/sections/home/DersKartlari'
import type { DersKartiVerisi } from '@/sections/home/ders-verisi'
import { useSimdi } from '@/sections/home/useSimdi'

type Props = {
  /** Sunucunun "şimdi"si (ISO). */
  an: string
  dersler: readonly DersKartiVerisi[]
  tur: string | null
  donem: Donem | null
  adet: number
}

export function DersListesiIstemci({ an: anIso, dersler, tur, donem, adet }: Props) {
  const t = useTranslations('home.lessons')
  const dil = useLocale() as Dil
  const an = useSimdi(anIso)
  const oturumlar = useMemo(
    () => siradakiOturumlar(dersler, an, { ...(donem ? { donem } : {}), ...(tur ? { tur } : {}), adet }),
    [dersler, an, donem, tur, adet],
  )

  if (oturumlar.length === 0) {
    // reference.css .empty
    return (
      <div className="rounded-3xl border border-dashed border-white/24 p-11 text-center text-white/80">
        <p className="wrap-anywhere">{t('empty')}</p>
        <Link
          href="/programlar"
          className="mt-3 inline-flex items-center gap-2.5 border-b border-current py-2 text-[16px] font-semibold whitespace-nowrap text-white"
        >
          {t('seeAll')}
          <Icon name="arrow" className="size-[18px]" />
        </Link>
      </div>
    )
  }

  return (
    <div aria-live="polite" className="relative grid grid-cols-1 gap-3 md:grid-cols-2 md:gap-7 lg:grid-cols-3">
      {oturumlar.map((o) => (
        <DersKarti key={`${o.ders.slug}-${o.gun}`} oturum={o} dil={dil} />
      ))}
    </div>
  )
}
