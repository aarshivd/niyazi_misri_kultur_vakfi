'use client'

import { useState, type KeyboardEvent } from 'react'

/** Denetimli (value + onChange) ya da denetimsiz (defaultValue) tek seçim durumu. */
export function useSecim<T extends string>(
  value: T | undefined,
  defaultValue: T,
  onChange?: (yeni: T) => void,
): [T, (yeni: T) => void] {
  const [ic, setIc] = useState<T>(defaultValue)
  const secili = value ?? ic
  return [
    secili,
    (yeni) => {
      if (value === undefined) setIc(yeni)
      onChange?.(yeni)
    },
  ]
}

/**
 * Sekme / radyo grubunda ok tuşlarıyla gezinme (roving tabindex).
 * Yatay oklar yazı yönüne göre döner (RTL'de sol = sonraki); Home / End uçlara gider.
 * Odaklanan düğme seçilir (otomatik etkinleştirme).
 */
export function okTusuIleGez(
  olay: KeyboardEvent<HTMLElement>,
  sayi: number,
  mevcut: number,
  sec: (indeks: number) => void,
) {
  const rtl = olay.currentTarget.closest('[dir]')?.getAttribute('dir') === 'rtl'
  let hedef = mevcut
  switch (olay.key) {
    case 'ArrowRight':
      hedef = mevcut + (rtl ? -1 : 1)
      break
    case 'ArrowLeft':
      hedef = mevcut + (rtl ? 1 : -1)
      break
    case 'ArrowDown':
      hedef = mevcut + 1
      break
    case 'ArrowUp':
      hedef = mevcut - 1
      break
    case 'Home':
      hedef = 0
      break
    case 'End':
      hedef = sayi - 1
      break
    default:
      return
  }
  olay.preventDefault()
  hedef = (hedef + sayi) % sayi
  sec(hedef)
  const kap = olay.currentTarget.parentElement
  const dugmeler = kap?.querySelectorAll<HTMLElement>('[role="radio"],[role="tab"]')
  dugmeler?.[hedef]?.focus()
}
