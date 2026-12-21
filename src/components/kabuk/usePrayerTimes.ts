'use client'

import { useEffect, useMemo, useState, useSyncExternalStore } from 'react'
import { ONTANIMLI_YER, type VakitYeri } from '@/lib/ilceler'
import { now } from '@/lib/now'
import type { PublicVakitGunu } from '@/lib/public-dto'
import { gunEkle, istanbulGunu } from '@/lib/tarih'
import { depoAbone, depoAnlik, depoyuBaslat, SUNUCU_DEPOSU, yerSec, yerYukle } from './vakit-deposu'

export type VakitDurumuKodu = 'hazir' | 'yukleniyor' | 'hata'

export type PrayerTimes = {
  /** Seçili yer (ilk çizimde ve kayıtlı seçim yokken `merkez`). */
  yer: VakitYeri
  setYer: (yer: string) => void
  /** Seçili yerin bilinen günleri, tarihe göre sıralı. */
  gunler: readonly PublicVakitGunu[]
  /** Bugünün vakitleri yoksa: getiriliyor (`yukleniyor`) veya getirilemedi (`hata`); bugün varsa ya da henüz bağlanmadıysa `hazir`. */
  durum: VakitDurumuKodu
}

function birlestir(tohum: readonly PublicVakitGunu[], getirilen: readonly PublicVakitGunu[] = []): PublicVakitGunu[] {
  const gunler = new Map<string, PublicVakitGunu>()
  for (const gun of tohum) gunler.set(gun.date, gun)
  for (const gun of getirilen) gunler.set(gun.date, gun)
  return [...gunler.values()].sort((a, b) => a.date.localeCompare(b.date))
}

/**
 * Üst şerit, telefon çipi ve ana sayfa kartının ortak vakit kaynağı (docs/08). `tohum`, sunucunun gömdüğü Malatya · Merkez bugün ve yarın
 * vakitleridir: bugünün kaydı varsa ağ isteği atılmaz. Başka bir yer seçilince ya da sayfa bayatlamışsa (bugün veya yarın yok) `/api/vakitler`
 * çağrılır. Sıradaki vakit ve kalan süre `useVakitDurumu` ile (dakikada bir) hesaplanır.
 */
export function usePrayerTimes(tohum: readonly PublicVakitGunu[]): PrayerTimes {
  const depo = useSyncExternalStore(depoAbone, depoAnlik, () => SUNUCU_DEPOSU)
  const [bugun, setBugun] = useState<string | null>(null)

  useEffect(() => {
    depoyuBaslat()
    const guncelle = () => setBugun(istanbulGunu(now()))
    guncelle()
    const zamanlayici = window.setInterval(guncelle, 60_000)
    return () => window.clearInterval(zamanlayici)
  }, [])

  const yer = depo.yer
  const kayit = depo.yerler.get(yer)
  const gunler = useMemo(() => birlestir(yer === ONTANIMLI_YER ? tohum : [], kayit?.gunler), [yer, tohum, kayit])
  const bugunVar = bugun !== null && gunler.some((g) => g.date === bugun)
  const eksik = bugun !== null && !(bugunVar && gunler.some((g) => g.date === gunEkle(bugun, 1)))

  // Başarısız istek aynı gün içinde kendiliğinden tekrarlanmaz (bağımlılıklar değişmez); yer değişince veya sayfa yeniden açılınca yeniden denenir.
  useEffect(() => {
    if (eksik) yerYukle(yer)
  }, [eksik, yer, bugun])

  const durum: VakitDurumuKodu = bugun === null || bugunVar ? 'hazir' : kayit?.durum === 'hata' ? 'hata' : 'yukleniyor'
  return { yer, setYer: yerSec, gunler, durum }
}
