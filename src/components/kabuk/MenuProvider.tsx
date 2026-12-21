'use client'

import { createContext, useCallback, useContext, useMemo, useRef, useState, type ReactNode } from 'react'
import { usePathname } from '@/i18n/navigation'

type KapatSecenegi = { odakGeriVer?: boolean }

type MenuBaglami = {
  acik: boolean
  ac: () => void
  kapat: (secenek?: KapatSecenegi) => void
  /** Kapanış anında okunur: gezinmeyle kapanışta odak açan düğmeye dönmez. */
  odakGeriVer: () => boolean
}

const Baglam = createContext<MenuBaglami | null>(null)

// Telefon menüsünün (alttan açılan) açık/kapalı durumu: üst çubuktaki menü düğmesi, sekme çubuğundaki "Menü" ve menünün kendisi paylaşır.
// Menü açıldığı sayfaya bağlıdır; sayfa değişince (gezinme, geri tuşu) kendiliğinden kapanır.
export function MenuProvider({ children }: { children: ReactNode }) {
  const pathname = usePathname()
  const [acikYol, setAcikYol] = useState<string | null>(null)
  const odakDon = useRef(true)

  const ac = useCallback(() => {
    odakDon.current = true
    setAcikYol(pathname)
  }, [pathname])
  const kapat = useCallback((secenek?: KapatSecenegi) => {
    odakDon.current = secenek?.odakGeriVer ?? true
    setAcikYol(null)
  }, [])
  const odakGeriVer = useCallback(() => odakDon.current, [])

  const deger = useMemo<MenuBaglami>(
    () => ({ acik: acikYol !== null && acikYol === pathname, ac, kapat, odakGeriVer }),
    [acikYol, pathname, ac, kapat, odakGeriVer],
  )
  return <Baglam.Provider value={deger}>{children}</Baglam.Provider>
}

export function useMenu(): MenuBaglami {
  const baglam = useContext(Baglam)
  if (!baglam) throw new Error('useMenu, MenuProvider içinde kullanılmalı')
  return baglam
}
