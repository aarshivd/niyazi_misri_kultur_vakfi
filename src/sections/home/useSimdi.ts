'use client'

import { useEffect, useState } from 'react'
import { now } from '@/lib/now'

// Saate bağlı değerler (geri sayım, sıradaki ders…): ilk çizim sunucunun anıyla yapılır (hidrasyon uyuşmazlığı olmasın), bağlanınca
// tarayıcının şimdisine geçilir ve dakikada bir tazelenir. `baslangic` sunucudan gelen ISO zamandır.
export function useSimdi(baslangic: string): Date {
  const [an, setAn] = useState(() => new Date(baslangic))
  useEffect(() => {
    const guncelle = () => setAn(now())
    guncelle()
    const zamanlayici = window.setInterval(guncelle, 60_000)
    return () => window.clearInterval(zamanlayici)
  }, [])
  return an
}
