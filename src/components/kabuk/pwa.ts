'use client'

import { useSyncExternalStore } from 'react'
import { iosMu } from '@/lib/bildirim/istemci'

// "Ana ekrana ekleyin" kutuları (alt bilgi ve menü) için ortak durum (docs/08 → "6. Uygulama gibi kullanım"). Görünürlük kuralı (docs/04-sayfalar/00):
//  - `VISUAL_TEST=1` iken tarayıcı desteğine bakılmadan tasarımdaki hâliyle görünür;
//  - Android/masaüstü Chrome: `beforeinstallprompt` yakalanınca "Ekle" yükleme penceresini açar;
//  - iPhone/iPad (olay yok): kısa yönerge ("Paylaş → Ana Ekrana Ekle") gösterilir;
//  - zaten yüklüyse (bağımsız pencere) veya yeni yüklendiyse hiç görünmez.
// `beforeinstallprompt` sayfa yüklenirken (hidrasyondan önce) gelebilir: dinleyici modül yüklenince eklenir.

type KurulumOlayi = Event & { prompt: () => Promise<unknown> }
type Anlik = { kurulabilir: boolean; ios: boolean; bagimsiz: boolean; kuruldu: boolean }

export function bagimsizMi(): boolean {
  return window.matchMedia('(display-mode: standalone)').matches || (navigator as Navigator & { standalone?: boolean }).standalone === true
}

const SUNUCU: Anlik = { kurulabilir: false, ios: false, bagimsiz: false, kuruldu: false }

let olay: KurulumOlayi | null = null
let kuruldu = false
let anlik: Anlik = SUNUCU
const dinleyiciler = new Set<() => void>()

function guncelle(): void {
  const sonraki: Anlik = {
    kurulabilir: olay !== null,
    ios: iosMu(navigator.userAgent, navigator.platform, navigator.maxTouchPoints),
    bagimsiz: bagimsizMi(),
    kuruldu,
  }
  if (sonraki.kurulabilir === anlik.kurulabilir && sonraki.ios === anlik.ios && sonraki.bagimsiz === anlik.bagimsiz && sonraki.kuruldu === anlik.kuruldu) return
  anlik = sonraki
  for (const dinleyici of dinleyiciler) dinleyici()
}

if (typeof window !== 'undefined') {
  window.addEventListener('beforeinstallprompt', (e) => {
    e.preventDefault()
    olay = e as KurulumOlayi
    guncelle()
  })
  window.addEventListener('appinstalled', () => {
    olay = null
    kuruldu = true
    guncelle()
  })
  guncelle()
}

function abone(dinleyici: () => void): () => void {
  dinleyiciler.add(dinleyici)
  return () => dinleyiciler.delete(dinleyici)
}

export type PwaKurulumu = {
  gorunur: boolean
  /** Yükleme penceresi yok (iPhone/iPad): kutu "Ekle" yerine yönergeyi gösterir. */
  ios: boolean
  kur: () => Promise<void>
}

export function usePwaKurulum(visualTest: boolean): PwaKurulumu {
  const d = useSyncExternalStore(abone, () => anlik, () => SUNUCU)
  const yuklu = d.bagimsiz || d.kuruldu
  return {
    gorunur: visualTest || (!yuklu && (d.kurulabilir || d.ios)),
    ios: !visualTest && !yuklu && !d.kurulabilir && d.ios,
    async kur() {
      if (!olay) return
      const bekleyen = olay
      // Yükleme penceresi olay başına yalnızca bir kez açılabilir.
      olay = null
      guncelle()
      await bekleyen.prompt()
    },
  }
}
