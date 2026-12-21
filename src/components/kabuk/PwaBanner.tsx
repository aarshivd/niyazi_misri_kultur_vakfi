'use client'

import { useTranslations } from 'next-intl'
import { Icon } from '@/components/ui/Icon'
import { usePwaKurulum } from './pwa'

// reference.css .pwa: telefonda alt bilgide "Ana ekrana ekleyin · Ekle". Yüklenemiyorsa veya zaten yüklüyse çizilmez (VISUAL_TEST=1 hariç).
// iPhone/iPad'de yükleme penceresi yoktur: "Ekle" yerine kısa yönerge ("Paylaş → Ana Ekrana Ekle") yazılır.
export function PwaBanner({ visualTest }: { visualTest: boolean }) {
  const t = useTranslations('pwa')
  const pwa = usePwaKurulum(visualTest)
  if (!pwa.gorunur) return null
  const sinif =
    'mt-3 flex w-full items-center gap-3.5 rounded-2xl border border-gold/30 bg-[linear-gradient(120deg,color-mix(in_srgb,var(--color-gold)_16%,transparent),rgba(255,255,255,.03))] px-4 py-3.5 text-start text-white md:hidden'
  const icerik = (
    <>
      <Icon name="addhome" className="size-[26px] flex-none text-gold" />
      <span>
        <b className="block text-[15px]">{t('title')}</b>
        <small className="block text-[13px] text-white/72">{pwa.ios ? t('iosSteps') : t('text')}</small>
      </span>
      {!pwa.ios && <em className="ms-auto whitespace-nowrap rounded-full bg-gold px-3 py-[7px] text-[13px] font-bold not-italic text-on-gold">{t('add')}</em>}
    </>
  )
  if (pwa.ios) return <div className={sinif}>{icerik}</div>
  return (
    <button type="button" onClick={() => void pwa.kur()} className={sinif}>
      {icerik}
    </button>
  )
}
