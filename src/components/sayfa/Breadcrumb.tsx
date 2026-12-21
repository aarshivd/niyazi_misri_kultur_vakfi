import { getLocale, getTranslations } from 'next-intl/server'
import { Icon } from '@/components/ui/Icon'
import { Link } from '@/i18n/navigation'
import { siteUrl } from '@/lib/config'
import type { Dil } from '@/lib/diller'
import { ekmekLd, type EkmekOgesi } from '@/lib/json-ld'
import { JsonLd } from './JsonLd'

// `href` dil öneksiz adrestir; sonuncu (bulunulan sayfa) için verilmez.
export type { EkmekOgesi }

// reference.css .crumb: "Ana Sayfa › Sayfa". Ok RTL'de aynalanır. Aynı veriden BreadcrumbList yapısal verisi.
export async function Breadcrumb({ ogeler }: { ogeler: readonly EkmekOgesi[] }) {
  const t = await getTranslations('nav')
  const locale = await getLocale()
  return (
    <nav
      aria-label={t('breadcrumb')}
      className="mb-4 flex flex-wrap items-center gap-2 text-[13px] text-white/70 md:mb-6 md:text-[14px]"
    >
      {ogeler.map((oge, sira) => (
        <span key={`${sira}-${oge.ad}`} className="contents">
          {sira > 0 && <Icon name="right" className="size-3.5 opacity-70" />}
          {oge.href !== undefined ? (
            <Link href={oge.href} className="text-white/90 hover:text-white">
              {oge.ad}
            </Link>
          ) : (
            <span aria-current="page">{oge.ad}</span>
          )}
        </span>
      ))}
      <JsonLd veri={ekmekLd(siteUrl(), locale as Dil, ogeler)} />
    </nav>
  )
}
