'use client'

// Takvim bandının altındaki küçük "Bağlantıyı kopyala" metin bağlantısı: `https://<alan>/api/takvim/tumu.ics` adresini panoya yazar.
// Alan tıklama anında okunur (sayfa ISR; sunucu alanı bilmez). Pano reddederse sessiz kalınır (kopyalandı iletisi gösterilmez).
import { useLocale, useTranslations } from 'next-intl'
import { cn } from '@/lib/cn'
import type { Dil } from '@/lib/diller'
import { tumuTakvimYolu } from '@/sections/home/ders-verisi'
import { usePanoyaKopyala } from './usePanoyaKopyala'

export function KopyalaBaglantisi({ className }: { className?: string }) {
  const t = useTranslations('actions')
  const dil = useLocale() as Dil
  const { kopyalandi, kopyala } = usePanoyaKopyala()

  return (
    <div className={cn('flex flex-wrap items-center gap-x-4', className)}>
      {/* Dokunma hedefi ≥44 px; yalnızca metin altı çizili görünür */}
      <button
        type="button"
        onClick={() => kopyala(`https://${window.location.host}${tumuTakvimYolu(dil)}`)}
        className="inline-flex min-h-11 items-center text-[14px] font-medium text-white underline decoration-white/60 underline-offset-4 hover:decoration-white md:text-[15px]"
      >
        {t('copyLink')}
      </button>
      <span role="status" aria-live="polite" className="text-[14px] text-gold wrap-anywhere">
        {kopyalandi ? t('linkCopied') : ''}
      </span>
    </div>
  )
}
