'use client'

import { useTranslations } from 'next-intl'
import { useEffect, useRef, useState } from 'react'
import { IconButton } from '@/components/ui/IconButton'
import { SearchDialog } from './SearchDialog'

// Üst çubuktaki arama düğmesi; `/` tuşu da pencereyi açar (docs/04-sayfalar/00 → Arama penceresi). Pencerenin kendisi `SearchDialog`'dadır.
export function SearchDugmesi() {
  const t = useTranslations()
  const [acik, setAcik] = useState(false)
  const girdiRef = useRef<HTMLInputElement>(null)
  // Sonuca gidilirken sayfa kendi akışına odaklanır; Esc/× ile kapanışta odak açan düğmeye döner (menüyle aynı kalıp).
  const odakGeri = useRef(true)

  function ac() {
    odakGeri.current = true
    setAcik(true)
  }

  useEffect(() => {
    function tusaBasildi(olay: KeyboardEvent) {
      if (olay.key !== '/' || olay.ctrlKey || olay.metaKey || olay.altKey) return
      const hedef = olay.target
      // Yazı alanındayken "/" normal karakterdir.
      if (hedef instanceof HTMLElement && (hedef.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(hedef.tagName))) return
      olay.preventDefault()
      odakGeri.current = true
      setAcik(true)
    }
    document.addEventListener('keydown', tusaBasildi)
    return () => document.removeEventListener('keydown', tusaBasildi)
  }, [])

  return (
    <>
      <IconButton icon="search" label={t('header.search')} className="max-md:hidden" onClick={ac} aria-haspopup="dialog" />
      <SearchDialog
        acik={acik}
        onKapat={(secenek) => {
          odakGeri.current = secenek?.odakGeriVer ?? true
          setAcik(false)
        }}
        odakGeriVer={() => odakGeri.current}
        girdiRef={girdiRef}
      />
    </>
  )
}
