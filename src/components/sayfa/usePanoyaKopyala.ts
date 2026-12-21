'use client'

import { useCallback, useEffect, useRef, useState } from 'react'

const GERI_BILDIRIM_MS = 2500

// Metni panoya yazar; başarılıysa `kopyalandi` kısa süre doğru olur. Pano reddederse (izin yok, güvensiz bağlam) sessiz kalınır.
export function usePanoyaKopyala() {
  const [kopyalandi, setKopyalandi] = useState(false)
  const zamanlayici = useRef<number | null>(null)

  useEffect(
    () => () => {
      if (zamanlayici.current !== null) window.clearTimeout(zamanlayici.current)
    },
    [],
  )

  const kopyala = useCallback(async (metin: string) => {
    try {
      await navigator.clipboard.writeText(metin)
    } catch {
      return
    }
    setKopyalandi(true)
    if (zamanlayici.current !== null) window.clearTimeout(zamanlayici.current)
    zamanlayici.current = window.setTimeout(() => setKopyalandi(false), GERI_BILDIRIM_MS)
  }, [])

  return { kopyalandi, kopyala }
}
