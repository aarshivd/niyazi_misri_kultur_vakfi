'use client'

import { useLocale, useTranslations } from 'next-intl'
import { Icon } from '@/components/ui/Icon'
import { Link, usePathname } from '@/i18n/navigation'
import { cn } from '@/lib/cn'
import { yon, type Dil } from '@/lib/diller'
import { useDilDegistir } from './dil-degistir'

// reference.css .ft-lang (+ `.ft-bot nav` aralığı 10 / 24 px, özgüllüğü yüksek olduğundan geçerli olan): alt bilgide beş dil, kendi adlarıyla. Gerçek bağlantılardır (sunucu çıktısında da gezilebilir); tıklamada sorgu korunur.
export function FooterLanguages({ diller }: { diller: readonly Dil[] }) {
  const t = useTranslations('language')
  const locale = useLocale() as Dil
  const pathname = usePathname()
  const degistir = useDilDegistir()
  const gorunen = diller.includes(locale) ? diller : [locale, ...diller]
  return (
    <nav aria-label={t('menu')} className="flex flex-wrap items-center gap-x-6 gap-y-2.5">
      <Icon name="globe" className="size-4 text-gold" />
      {gorunen.map((dil) => (
        <Link
          key={dil}
          href={pathname}
          locale={dil}
          lang={dil}
          dir={yon(dil) === 'rtl' ? 'rtl' : undefined}
          aria-current={dil === locale ? 'true' : undefined}
          onClick={(olay) => {
            if (olay.metaKey || olay.ctrlKey || olay.shiftKey || olay.altKey || olay.button !== 0) return
            olay.preventDefault()
            degistir(dil)
          }}
          className={cn(dil === locale ? 'font-semibold text-white' : 'text-white/70 hover:text-white')}
        >
          {t(`names.${dil}`)}
        </Link>
      ))}
    </nav>
  )
}
