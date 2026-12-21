'use client'

import { useLocale, useTranslations } from 'next-intl'
import { Dialog } from '@/components/ui/Dialog'
import { Icon } from '@/components/ui/Icon'
import { IconButton } from '@/components/ui/IconButton'
import { Link, usePathname } from '@/i18n/navigation'
import { cn } from '@/lib/cn'
import type { Dil } from '@/lib/diller'
import { EylemOgesi } from './EylemOgesi'
import { useMenu } from './MenuProvider'
import { useDilDegistir } from './dil-degistir'
import type { Eylem } from './eylemler'
import { MENU_OGELERI, etkinMi } from './ogeler'
import { usePwaKurulum } from './pwa'

type Props = {
  diller: readonly Dil[]
  eylemler: readonly Eylem[]
  visualTest: boolean
}

// reference.css .sheet: alttan açılan menü (telefonda sekme çubuğundaki "Menü", ≤1100 px'te üst çubuktaki menü düğmesi açar).
// Tutamaç, başlık + ×, 7 sayfalık ızgara, dil çipleri, hızlı eylemler ve "ana ekrana ekleyin" kutusu.
export function MobileMenu({ diller, eylemler, visualTest }: Props) {
  const t = useTranslations()
  const locale = useLocale() as Dil
  const pathname = usePathname()
  const { acik, kapat, odakGeriVer } = useMenu()
  const degistir = useDilDegistir()
  const gorunen = diller.includes(locale) ? diller : [locale, ...diller]

  return (
    <Dialog
      acik={acik}
      onKapat={() => kapat()}
      odakGeriVer={odakGeriVer}
      aria-label={t('menu.title')}
      data-kabuk="menu"
      data-scrim="menu"
      className="inset-x-0 bottom-0 top-auto mx-auto max-h-[88vh] w-full max-w-[640px] overflow-y-auto rounded-t-sheet border-t border-white/12 bg-sheet px-5 pb-[max(22px,env(safe-area-inset-bottom))] pt-2 text-white shadow-[0_-24px_60px_rgba(0,0,0,.5)]"
    >
      <span aria-hidden="true" className="mx-auto mb-3.5 mt-1.5 block h-[5px] w-11 rounded-[5px] bg-white/26" />
      <div className="mb-3.5 flex items-center justify-between">
        <b className="font-serif text-2xl font-semibold leading-[1.2]">{t('menu.title')}</b>
        <IconButton icon="close" label={t('header.closeMenu')} onClick={() => kapat()} />
      </div>

      <nav aria-label={t('menu.sections')} className="grid grid-cols-2 gap-2.5">
        {MENU_OGELERI.map((oge) => {
          const etkin = etkinMi(pathname, oge.href)
          return (
            <Link
              key={oge.href}
              href={oge.href}
              aria-current={etkin ? 'page' : undefined}
              // Gezinme başlarken menü kapanır; odak yeni sayfanın akışına bırakılır (açan düğmeye dönmez).
              onClick={() => kapat({ odakGeriVer: false })}
              className={cn(
                'flex min-h-[58px] items-center gap-3 rounded-2xl border bg-white/5 px-3.5 text-[15px] font-semibold',
                etkin ? 'border-gold/60 text-gold' : 'border-white/10',
                oge.anahtar === 'registration' && 'col-span-full',
              )}
            >
              <Icon name={oge.simge} className="text-gold" />
              {t(`menu.items.${oge.anahtar}`)}
            </Link>
          )
        })}
      </nav>

      <div role="group" aria-label={t('language.menu')} className="mt-3.5 rounded-2xl border border-white/10 bg-white/4 p-3.5">
        <span className="flex items-center gap-2 text-[12.5px] font-bold uppercase tracking-[.14em] text-gold">
          <Icon name="globe" className="size-4" />
          {t('language.title')}
        </span>
        <div className="mt-2.5 flex flex-wrap gap-2">
          {gorunen.map((dil) => (
            <button
              key={dil}
              type="button"
              lang={dil}
              aria-pressed={dil === locale}
              onClick={() => {
                kapat({ odakGeriVer: false })
                if (dil !== locale) degistir(dil)
              }}
              className={cn(
                'h-[38px] rounded-full border px-3.5 text-[14.5px] font-semibold',
                dil === locale ? 'border-gold bg-gold text-on-gold' : 'border-white/18 text-white/90',
              )}
            >
              {t(`language.names.${dil}`)}
            </button>
          ))}
        </div>
      </div>

      {eylemler.length > 0 && (
        <div className="mt-3.5 grid grid-cols-3 gap-2.5">
          {eylemler.map((eylem) => (
            <EylemOgesi
              key={eylem.anahtar}
              eylem={eylem}
              simgeSinifi="size-[22px]"
              className={cn(
                'flex min-h-[72px] flex-col items-center justify-center gap-1.5 rounded-2xl border text-[13.5px] font-semibold',
                eylem.anahtar === 'call' ? 'border-gold bg-gold text-on-gold' : 'border-white/16',
              )}
            />
          ))}
        </div>
      )}

      <MenuPwaKutusu visualTest={visualTest} />
    </Dialog>
  )
}

// "Siteyi ana ekrana ekleyin" kutusu. iPhone/iPad'de yükleme penceresi yoktur: kutu yalnızca yönergedir.
function MenuPwaKutusu({ visualTest }: { visualTest: boolean }) {
  const t = useTranslations('pwa')
  const pwa = usePwaKurulum(visualTest)
  if (!pwa.gorunur) return null
  const sinif =
    'mt-3.5 flex w-full items-center gap-3.5 rounded-2xl border border-gold/30 bg-[linear-gradient(120deg,color-mix(in_srgb,var(--color-gold)_16%,transparent),rgba(255,255,255,.03))] px-4 py-3.5 text-start'
  const icerik = (
    <>
      <Icon name="addhome" className="size-[26px] flex-none text-gold" />
      <span>
        <b className="block text-[15px]">{t('menuTitle')}</b>
        <small className="block text-[13px] text-white/72">{pwa.ios ? t('iosSteps') : t('menuText')}</small>
      </span>
    </>
  )
  if (pwa.ios) return <div className={sinif}>{icerik}</div>
  return (
    <button type="button" onClick={() => void pwa.kur()} className={sinif}>
      {icerik}
    </button>
  )
}
