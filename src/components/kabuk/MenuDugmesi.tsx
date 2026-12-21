'use client'

import { useTranslations } from 'next-intl'
import { IconButton } from '@/components/ui/IconButton'
import { useMenu } from './MenuProvider'

// reference.css .menu-btn: yalnızca 701–1100 px (≥1101'de menü görünür, telefonda sekme çubuğundaki "Menü" açar).
export function MenuDugmesi() {
  const t = useTranslations('header')
  const { acik, ac, kapat } = useMenu()
  return (
    <span className="max-md:hidden lg:hidden">
      <IconButton
        icon="menu"
        label={acik ? t('closeMenu') : t('openMenu')}
        aria-expanded={acik}
        aria-haspopup="dialog"
        onClick={() => (acik ? kapat() : ac())}
      />
    </span>
  )
}
