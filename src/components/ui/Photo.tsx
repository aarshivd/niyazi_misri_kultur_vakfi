'use client'

import Image from 'next/image'
import { useState, type CSSProperties } from 'react'
import { cn } from '@/lib/cn'

type Props = {
  /** Adres; boşsa yalnızca zemin rengi çizilir. */
  src?: string | null
  /** Panelden gelen alt metin; süs görseli için `''`. */
  alt: string
  /** Görselin odak noktası (0–100); yoksa ortalanır. */
  focalX?: number | null
  focalY?: number | null
  /**
   * Görünüm ve düzen yuvasında `position = tasarim` ise reference.css'teki konum
   * (ör. `{ masaustu: 'right top', telefon: '64% 30%' }`); odak noktasından önce gelir.
   */
  tasarimKonumu?: { masaustu: string; telefon: string }
  /** Bulanık ön izleme (`PublicGorsel.blurDataURL`): görsel gelene kadar koyu kutu yerine bulanık görsel görünür. */
  blur?: string | null
  /** Ana gösterim görseli için. */
  priority?: boolean
  sizes?: string
  /** Kutunun ölçüsü ve köşesi (ör. `h-[190px]`, `rounded-[14px]`); görsel kutuyu doldurur. */
  className?: string
}

// reference.css .ph — kutu ölçülüdür, görsel `fill` + `object-cover`; yoksa ya da yüklenemezse kutu zemin rengiyle kalır
export function Photo({
  src,
  alt,
  focalX,
  focalY,
  tasarimKonumu,
  blur,
  priority,
  sizes = '(min-width: 701px) 50vw, 100vw',
  className,
}: Props) {
  const [hata, setHata] = useState<string | null>(null)
  const goster = Boolean(src) && hata !== src

  const odak =
    focalX != null && focalY != null ? `${Math.round(focalX)}% ${Math.round(focalY)}%` : 'center'
  const stil = {
    '--konum-telefon': tasarimKonumu?.telefon ?? odak,
    '--konum-masaustu': tasarimKonumu?.masaustu ?? odak,
  } as CSSProperties

  return (
    <div className={cn('relative overflow-hidden bg-night-3', className)}>
      {goster && src && (
        <Image
          src={src}
          alt={alt}
          fill
          sizes={sizes}
          priority={priority}
          {...(blur ? { placeholder: 'blur' as const, blurDataURL: blur } : {})}
          onError={() => setHata(src)}
          style={stil}
          className="object-cover [object-position:var(--konum-telefon)] md:[object-position:var(--konum-masaustu)]"
        />
      )}
    </div>
  )
}
