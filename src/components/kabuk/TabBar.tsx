'use client'

import { useTranslations } from 'next-intl'
import { Icon } from '@/components/ui/Icon'
import { Link, usePathname } from '@/i18n/navigation'
import { cn } from '@/lib/cn'
import { useMenu } from './MenuProvider'
import { KAYIT_ADRESI, etkinMi } from './ogeler'

const OGE = 'flex min-h-[54px] flex-col items-center justify-center gap-1 text-[11.5px] font-semibold'

// reference.css .tabbar: yalnızca telefon. Ana Sayfa · Program · Kayıt (ortada altın daire) · Medreseler · Menü.
// Menü açıkken yalnızca "Menü" etkin görünür (tasarım: Menu.html).
export function TabBar() {
  const t = useTranslations('menu')
  const pathname = usePathname()
  const { acik, ac, kapat } = useMenu()

  const sekme = (href: string, simge: 'home' | 'cal' | 'mosque', ad: string) => {
    const etkin = !acik && etkinMi(pathname, href)
    return (
      <Link href={href} aria-current={etkin ? 'page' : undefined} className={cn(OGE, etkin ? 'text-gold' : 'text-white/72')}>
        <Icon name={simge} className="size-[23px]" />
        {ad}
      </Link>
    )
  }

  return (
    <nav
      data-kabuk="sekme-cubugu"
      aria-label={t('quickNav')}
      className="fixed inset-x-0 bottom-0 z-50 grid grid-cols-5 border-t border-white/10 bg-[rgb(var(--tabbar-rgb)/.9)] px-1.5 pb-[max(8px,env(safe-area-inset-bottom))] pt-1.5 backdrop-blur-[18px] backdrop-saturate-[1.4] md:hidden"
    >
      {sekme('/', 'home', t('tabHome'))}
      {sekme('/programlar', 'cal', t('tabPrograms'))}
      <Link href={KAYIT_ADRESI} className={cn(OGE, 'text-white')}>
        <i className="-mt-6 grid size-[52px] place-items-center rounded-full bg-gold text-on-gold shadow-[0_10px_24px_color-mix(in_srgb,var(--color-gold)_40%,transparent),0_0_0_5px_rgb(var(--tabbar-rgb)/.95)]">
          <Icon name="edit" className="size-[23px]" />
        </i>
        {t('tabRegister')}
      </Link>
      {sekme('/medreseler', 'mosque', t('tabMadrasas'))}
      <button
        type="button"
        aria-expanded={acik}
        aria-haspopup="dialog"
        onClick={() => (acik ? kapat() : ac())}
        className={cn(OGE, acik ? 'text-gold' : 'text-white/72')}
      >
        <Icon name="grid" className="size-[23px]" />
        {t('tabMenu')}
      </button>
    </nav>
  )
}
