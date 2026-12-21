'use client'

import { useTranslations } from 'next-intl'
import { Link, usePathname } from '@/i18n/navigation'
import { cn } from '@/lib/cn'
import { MENU_OGELERI, etkinMi } from './ogeler'

// reference.css .nav: ≥1101 px'te görünür; Duyurular ≤1240 px'te gizli. Etkin sayfa aria-current + 28×2 altın çizgi.
export function NavLinks() {
  const t = useTranslations()
  const pathname = usePathname()
  return (
    <nav aria-label={t('nav.mainMenu')} className="ms-auto flex items-center gap-6 max-lg:hidden xl:gap-8">
      {MENU_OGELERI.map((oge) => {
        const etkin = etkinMi(pathname, oge.href)
        return (
          <Link
            key={oge.href}
            href={oge.href}
            aria-current={etkin ? 'page' : undefined}
            className={cn(
              'relative whitespace-nowrap py-2.5 text-[16px] font-medium hover:text-white',
              etkin
                ? "text-white after:absolute after:bottom-px after:start-1/2 after:-ms-3.5 after:h-0.5 after:w-7 after:rounded-sm after:bg-gold after:content-['']"
                : 'text-white/86',
              oge.anahtar === 'announcements' && 'max-xl:hidden',
            )}
          >
            {t(`nav.${oge.anahtar}`)}
          </Link>
        )
      })}
    </nav>
  )
}
