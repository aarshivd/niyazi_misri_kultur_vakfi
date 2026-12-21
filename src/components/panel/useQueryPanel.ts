'use client'

import { useSearchParams } from 'next/navigation'
import { useCallback, useEffect } from 'react'

// `?medrese=<kısa-ad>` / `?ders=<kısa-ad>` panelinin durumu (docs/04-sayfalar/00 → "Panel davranışı"). Adres paylaşılabilir; geri tuşu paneli kapatır.
// Kullanan bileşen `<Suspense>` içinde olmalı (fallback = kapalı hâl); sunucu sayfası `searchParams` okumaz.
//
// Açma `history.pushState` ile (Next 16 bunu yakalar ve `useSearchParams`'ı günceller; kaydırma konumu korunur), özel anahtar `panel` girdiye yazılır.
// Kapama: panel bu sayfa içinde açıldıysa `history.back()` (geri tuşuyla aynı), doğrudan adresle gelindiyse `replaceState` ile parametre silinir
// (böylece "geri" siteden çıkarmaz ve paneli yeniden açmaz).
// `guncelAd`: eski kısa ad → güncel kısa ad (kayıt adı değiştiyse). Eski adla gelinirse panel açılır ve adres güncel adla `replaceState` edilir
// (docs/12 → "Adres değişince"); geri tuşu eski adrese dönmez.
export function useQueryPanel(param: string, bilinenler?: readonly string[], guncelAd?: ReadonlyMap<string, string>) {
  const arama = useSearchParams()
  const ham = arama.get(param)
  const bilinen = ham !== null && (bilinenler === undefined || bilinenler.includes(ham))

  const parametreyiSil = useCallback(() => {
    const adres = new URL(window.location.href)
    adres.searchParams.delete(param)
    window.history.replaceState({}, '', adres)
  }, [param])

  // Bilinmeyen kısa ad: panel açılmaz, parametre sessizce silinir.
  useEffect(() => {
    if (ham !== null && !bilinen) parametreyiSil()
  }, [ham, bilinen, parametreyiSil])

  const guncel = ham !== null && bilinen ? guncelAd?.get(ham) : undefined
  useEffect(() => {
    if (guncel === undefined || guncel === ham) return
    const adres = new URL(window.location.href)
    adres.searchParams.set(param, guncel)
    window.history.replaceState(window.history.state, '', adres)
  }, [guncel, ham, param])

  const ac = useCallback(
    (kisaAd: string) => {
      const adres = new URL(window.location.href)
      adres.searchParams.set(param, kisaAd)
      window.history.pushState({ panel: param }, '', adres)
    },
    [param],
  )

  const kapat = useCallback(() => {
    if ((window.history.state as { panel?: string } | null)?.panel === param) window.history.back()
    else parametreyiSil()
  }, [param, parametreyiSil])

  return { deger: bilinen ? ham : null, ac, kapat }
}
