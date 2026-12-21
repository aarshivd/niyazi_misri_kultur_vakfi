'use client'

import { useLocale, useTranslations } from 'next-intl'
import { useEffect, useSyncExternalStore } from 'react'
import { Button } from '@/components/ui/Button'
import { cn } from '@/lib/cn'
import { SUNUCU_DURUMU, DUGME_DURUMLARI, bildirimAc, bildirimBaslat, bildirimKapat, depoAbone, depoAnlik, type BildirimDurumu } from './bildirim-deposu'

// "Bildirimleri Aç" (alt bilgideki kutu ve Duyurular yan kutusu, docs/04-sayfalar/00 → "Duyurulardan ilk siz haberdar olun"). Durum ortak depodan gelir.

export function useBildirim(vapidAnahtari: string) {
  const dil = useLocale()
  const durum = useSyncExternalStore(depoAbone, depoAnlik, () => SUNUCU_DURUMU)
  useEffect(() => {
    bildirimBaslat(vapidAnahtari, dil)
  }, [vapidAnahtari, dil])
  return {
    durum,
    ac: () => void bildirimAc(dil),
    kapat: () => void bildirimKapat(),
  }
}

/** Düğme çizilir mi? `VISUAL_TEST=1` iken destek aranmaz (tasarımdaki hâl); değilken yalnızca kullanılabilir durumlarda. */
export function bildirimDugmesiGorunur(visualTest: boolean, durum: BildirimDurumu): boolean {
  return visualTest || DUGME_DURUMLARI.has(durum)
}

type DugmeProps = {
  durum: BildirimDurumu
  ac: () => void
  visualTest: boolean
  variant: 'ghost' | 'line'
  size?: 'md' | 'sm'
  className?: string
}

export function BildirimDugmesi({ durum, ac, visualTest, variant, size, className }: DugmeProps) {
  const t = useTranslations('subscribe')
  if (!bildirimDugmesiGorunur(visualTest, durum)) return null
  const acik = durum === 'acik'
  const isleniyor = durum === 'isleniyor'
  return (
    <Button
      variant={variant}
      size={size}
      icon={acik ? 'check' : 'bell'}
      onClick={ac}
      disabled={acik || isleniyor}
      aria-busy={isleniyor || undefined}
      // `acik` durumunda düğme etkin görünür (soluk değil); yalnızca tıklanmaz.
      className={cn(acik && 'disabled:opacity-100!', className)}
    >
      {acik ? t('enabled') : t('enable')}
    </Button>
  )
}

type NotProps = { durum: BildirimDurumu; kapat: () => void; className?: string }

// Düğmenin altındaki durum notu: izin reddi, hata ve (açıkken) "Bildirimleri kapat" seçeneği.
export function BildirimNotu({ durum, kapat, className }: NotProps) {
  const t = useTranslations('subscribe')
  if (durum === 'reddedildi') {
    return (
      <p role="status" className={className}>
        {t('denied')}
      </p>
    )
  }
  if (durum === 'hata') {
    return (
      <p role="alert" className={className}>
        {t('failed')}
      </p>
    )
  }
  if (durum === 'acik') {
    return (
      <button type="button" onClick={kapat} className={cn('min-h-11 text-start underline underline-offset-4 hover:no-underline', className)}>
        {t('disable')}
      </button>
    )
  }
  return null
}
