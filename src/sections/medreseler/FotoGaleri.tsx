'use client'

// Medrese panelinin FOTOĞRAFLAR bölümü (reference.css .pv-gal): 3 sütun, 4:3 küçük resimler. Dokununca panelin içinde basit büyük görünüm açılır;
// `Esc` ÖNCE görüntüleyiciyi kapatır (panel açık kalır), odak küçük resme döner. Görüntüleyici, panel `<dialog>`ının içindedir:
// Tab görüntüleyicide hapsolur (arkadaki panel öğelerine geçmez).
import Image from 'next/image'
import { useTranslations } from 'next-intl'
import { useCallback, useEffect, useRef, useState, type KeyboardEvent } from 'react'
import { IconButton } from '@/components/ui/IconButton'
import { Photo } from '@/components/ui/Photo'
import type { ProgramGorseli } from '@/sections/programlar/program-verisi'

export function FotoGaleri({ fotolar }: { fotolar: readonly ProgramGorseli[] }) {
  const t = useTranslations('madrasas.panel')
  const tEylem = useTranslations('actions')
  const [acik, setAcik] = useState<number | null>(null)
  const acan = useRef<HTMLElement | null>(null)

  const kapat = useCallback(() => {
    setAcik(null)
    acan.current?.focus()
    acan.current = null
  }, [])

  const secili = acik !== null ? fotolar[acik] : undefined
  return (
    <>
      <div className="grid grid-cols-3 gap-2">
        {fotolar.map((f, i) => (
          <button
            key={`${f.url}-${i}`}
            type="button"
            aria-label={f.alt.trim() || t('photoAlt')}
            aria-haspopup="dialog"
            onClick={(e) => {
              acan.current = e.currentTarget
              setAcik(i)
            }}
            className="relative aspect-[4/3] overflow-hidden rounded-xl bg-night-3"
          >
            <Photo src={f.url} alt="" focalX={f.focalX} blur={f.blurDataURL} focalY={f.focalY} sizes="(min-width: 701px) 190px, 30vw" className="size-full" />
          </button>
        ))}
      </div>
      {secili && <Goruntuleyici foto={secili} alt={secili.alt.trim() || t('photoAlt')} kapatEtiketi={tEylem('close')} onKapat={kapat} />}
    </>
  )
}

function Goruntuleyici({ foto, alt, kapatEtiketi, onKapat }: { foto: ProgramGorseli; alt: string; kapatEtiketi: string; onKapat: () => void }) {
  const kok = useRef<HTMLDivElement>(null)
  const onKapatRef = useRef(onKapat)
  useEffect(() => {
    onKapatRef.current = onKapat
  })

  useEffect(() => {
    kok.current?.querySelector('button')?.focus()
    // Esc: tarayıcı `<dialog>`ı kapatmak için `cancel` olayı üretir. Önce `keydown` (aşağıda) engellenir; bu dinleyici, bunu yapmayan
    // tarayıcılar için güvencedir: olay panele ulaşmadan görüntüleyici kapanır.
    const panel = kok.current?.closest('dialog')
    if (!panel) return
    const iptal = (olay: Event) => {
      olay.preventDefault()
      olay.stopImmediatePropagation()
      onKapatRef.current()
    }
    panel.addEventListener('cancel', iptal, true)
    return () => panel.removeEventListener('cancel', iptal, true)
  }, [])

  function tusaBasildi(olay: KeyboardEvent<HTMLDivElement>) {
    if (olay.key === 'Escape') {
      olay.preventDefault()
      olay.stopPropagation()
      onKapat()
    } else if (olay.key === 'Tab') {
      // Tek odaklanabilir öğe kapat düğmesidir
      olay.preventDefault()
      olay.stopPropagation()
      kok.current?.querySelector('button')?.focus()
    }
  }

  return (
    <div
      ref={kok}
      role="dialog"
      aria-modal="true"
      aria-label={alt}
      onKeyDown={tusaBasildi}
      onClick={(olay) => {
        if (olay.target === olay.currentTarget) onKapat()
      }}
      className="fixed inset-0 z-10 flex items-center justify-center bg-hero/92 p-4 md:p-10"
    >
      <div className="relative h-[min(78vh,720px)] w-[min(100%,960px)]">
        <Image src={foto.url} alt={alt} fill sizes="(min-width: 701px) 960px, 100vw" className="object-contain" />
      </div>
      <IconButton
        icon="close"
        label={kapatEtiketi}
        onClick={onKapat}
        className="absolute end-4 top-4 bg-[rgba(10,16,14,.5)]! backdrop-blur-[8px]"
      />
    </div>
  )
}
