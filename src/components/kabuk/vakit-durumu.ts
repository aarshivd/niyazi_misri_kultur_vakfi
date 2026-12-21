'use client'

import { useEffect, useState } from 'react'
import { now } from '@/lib/now'
import type { PublicVakitGunu } from '@/lib/public-dto'
import { istanbulGunu } from '@/lib/tarih'
import { siradakiVakit, type SiradakiVakit } from '@/lib/vakit-hesabi'

export type VakitDurumu = {
  /** Gösterilen günün vakitleri; veri yoksa null (şerit ve çip çizilmez). */
  gun: PublicVakitGunu | null
  /** Sıradaki vakit; istemcide bağlandıktan sonra bilinir (sunucu çıktısı sıradakini vurgulamaz). */
  siradaki: SiradakiVakit | null
  baglandi: boolean
}

// Sıradaki vakit istemcide `useEffect` sonrası hesaplanır (docs/02: sunucu önbellekli, hidrasyon uyuşmazlığı olmasın). Sunucu çıktısı
// sunucunun bugününü vurgusuz gösterir; bağlanınca İstanbul'un şimdiki gününe geçilir ve dakikada bir tazelenir.
export function useVakitDurumu(gunler: readonly PublicVakitGunu[]): VakitDurumu {
  const [an, setAn] = useState<Date | null>(null)
  useEffect(() => {
    const guncelle = () => setAn(now())
    guncelle()
    const zamanlayici = window.setInterval(guncelle, 60_000)
    return () => window.clearInterval(zamanlayici)
  }, [])

  if (!an) return { gun: gunler[0] ?? null, siradaki: null, baglandi: false }
  const bugun = istanbulGunu(an)
  return {
    // Bayat sayfada (ISR) bugünün kaydı yoksa eski günün vakitleri bugünmüş gibi gösterilmez: şerit ve çip gizlenir, kart "yüklenemedi" der.
    gun: gunler.find((g) => g.date === bugun) ?? null,
    siradaki: siradakiVakit(gunler, an),
    baglandi: true,
  }
}
