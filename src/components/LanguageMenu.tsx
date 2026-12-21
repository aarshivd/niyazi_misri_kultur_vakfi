'use client'

import { useLocale, useTranslations } from 'next-intl'
import { useSearchParams } from 'next/navigation'
import { Suspense, useEffect, useId, useRef, useState, type KeyboardEvent } from 'react'
import { Icon } from '@/components/ui/Icon'
import { usePathname, useRouter } from '@/i18n/navigation'
import type { Dil } from '@/lib/diller'
import { sorguNesnesi } from '@/lib/sorgu'

type Props = {
  /** Yayındaki diller (`yayindakiDiller()`); yayında olmayan dil listede görünmez. */
  diller: readonly Dil[]
}

// reference.css .lang-btn
const DUGME =
  'inline-flex h-10 items-center gap-1.5 rounded-full border border-white/22 bg-white/6 px-3 text-[13.5px] font-semibold tracking-[.04em] text-white transition-colors duration-200 hover:bg-white/14 motion-reduce:transition-none'

// docs/04-sayfalar/00 → "Dil seçici": aynı sayfanın diğer dildeki adresine gider, sorgu parametreleri korunur,
// seçim NEXT_LOCALE çerezine yazılır (next-intl ara yazılımı). Telefonda gizli (menü sayfasında ayrı yer alır).
export function LanguageMenu({ diller }: Props) {
  const t = useTranslations('language')
  const locale = useLocale() as Dil
  return (
    <div className="relative max-md:hidden">
      <Suspense fallback={<KapaliDugme ad={t(`names.${locale}`)} kod={t(`short.${locale}`)} />}>
        <Acilir diller={diller} />
      </Suspense>
    </div>
  )
}

function KapaliDugme({ ad, kod }: { ad: string; kod: string }) {
  const t = useTranslations('language')
  return (
    <button type="button" className={DUGME} aria-label={t('button', { name: ad })} aria-expanded={false}>
      <Icon name="globe" className="size-[17px] text-gold" />
      {kod}
      <Icon name="down" className="size-3.5 text-white/70" />
    </button>
  )
}

function Acilir({ diller }: Props) {
  const t = useTranslations('language')
  const locale = useLocale() as Dil
  const pathname = usePathname()
  const router = useRouter()
  const arama = useSearchParams()
  const [acik, setAcik] = useState(false)
  const kok = useRef<HTMLDivElement>(null)
  const dugme = useRef<HTMLButtonElement>(null)
  const ogeler = useRef<Array<HTMLButtonElement | null>>([])
  const listeKimligi = useId()

  const gorunenDiller = diller.includes(locale) ? diller : [locale, ...diller]

  function kapat(odakDon: boolean) {
    setAcik(false)
    if (odakDon) dugme.current?.focus()
  }

  // Açılınca seçili dile odaklan.
  useEffect(() => {
    if (!acik) return
    const sira = Math.max(0, gorunenDiller.indexOf(locale))
    ogeler.current[sira]?.focus()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [acik])

  // Dışarı tıklama kapatır.
  useEffect(() => {
    if (!acik) return
    function disariTiklandi(olay: PointerEvent) {
      if (kok.current && !kok.current.contains(olay.target as Node)) setAcik(false)
    }
    document.addEventListener('pointerdown', disariTiklandi)
    return () => document.removeEventListener('pointerdown', disariTiklandi)
  }, [acik])

  function sec(yeni: Dil) {
    setAcik(false)
    if (yeni === locale) {
      dugme.current?.focus()
      return
    }
    router.replace({ pathname, query: sorguNesnesi(new URLSearchParams(arama.toString())) }, { locale: yeni })
  }

  function listedeTus(olay: KeyboardEvent<HTMLDivElement>) {
    const sayi = gorunenDiller.length
    const simdiki = ogeler.current.findIndex((oge) => oge === document.activeElement)
    const git = (sira: number) => ogeler.current[(sira + sayi) % sayi]?.focus()
    switch (olay.key) {
      case 'ArrowDown':
        olay.preventDefault()
        git(simdiki + 1)
        break
      case 'ArrowUp':
        olay.preventDefault()
        git(simdiki - 1)
        break
      case 'Home':
        olay.preventDefault()
        git(0)
        break
      case 'End':
        olay.preventDefault()
        git(sayi - 1)
        break
      case 'Escape':
        olay.preventDefault()
        olay.stopPropagation()
        kapat(true)
        break
      case 'Tab':
        setAcik(false)
        break
    }
  }

  return (
    <div ref={kok} className="lang relative">
      <button
        ref={dugme}
        type="button"
        className={DUGME}
        aria-label={t('button', { name: t(`names.${locale}`) })}
        aria-haspopup="menu"
        aria-expanded={acik}
        aria-controls={acik ? listeKimligi : undefined}
        onClick={() => setAcik((onceki) => !onceki)}
        onKeyDown={(olay) => {
          if (olay.key === 'ArrowDown' && !acik) {
            olay.preventDefault()
            setAcik(true)
          }
        }}
      >
        <Icon name="globe" className="size-[17px] text-gold" />
        {t(`short.${locale}`)}
        <Icon name="down" className="size-3.5 text-white/70" />
      </button>
      {acik && (
        <div
          id={listeKimligi}
          role="menu"
          aria-label={t('menu')}
          onKeyDown={listedeTus}
          // reference.css .lang-pop (RTL'de end-0 kendiliğinden sola geçer)
          className="absolute end-0 top-[calc(100%+10px)] z-40 grid min-w-[214px] gap-0.5 rounded-2xl bg-drawer p-1.5 text-ink shadow-[0_24px_60px_rgba(0,0,0,.35)]"
        >
          {gorunenDiller.map((dil, sira) => {
            const secili = dil === locale
            return (
              <button
                key={dil}
                ref={(oge) => {
                  ogeler.current[sira] = oge
                }}
                type="button"
                role="menuitemradio"
                aria-checked={secili}
                lang={dil}
                tabIndex={-1}
                onClick={() => sec(dil)}
                className={
                  'flex h-[42px] items-center justify-between gap-3 rounded-[10px] px-3 text-start text-[15px] transition-colors duration-200 motion-reduce:transition-none ' +
                  // reference.css .lang-pop button.on → #F3E6CF
                  (secili ? 'bg-[#F3E6CF] font-semibold' : 'font-medium hover:bg-[rgba(16,25,23,.06)]')
                }
              >
                {t(`names.${dil}`)}
                <small className="text-[11.5px] font-bold tracking-[.08em] text-ink-3">{t(`short.${dil}`)}</small>
              </button>
            )
          })}
        </div>
      )}
    </div>
  )
}
