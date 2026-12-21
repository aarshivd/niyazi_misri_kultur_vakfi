'use client'

import { useEffect } from 'react'

// Arapça web yazı tiplerini (Amiri ~130 KB, Noto Sans Arabic ~165 KB) sayfa yüklendikten SONRA devreye alır (`theme.css` → `html[data-yazi-tam]`).
// Türkçe, İngilizce, Kürtçe ve Zazaca sayfalarda Arapça yalnızca ekran altındaki ayet/hadis ve alt bilgideki dil adı çipinde bulunur; tarayıcı bu yazı tiplerini
// ilk yerleşimde (görünürlüğe bakmadan) istediği için ilk boyamanın yanında ~300 KB indirir ve Lighthouse LCP'yi bu kadar kötü sayar. Ekran altı olduğundan
// geçiş düzeni kaydırmaz (CLS 0). JavaScript kapalıysa Arapça metin sistem yazı tipinde kalır. Arapça sayfada (`dir=rtl`) kural yoktur; yazı tipleri hemen yüklenir.
export function ArapcaYaziTipiYukleyici() {
  useEffect(() => {
    const kok = document.documentElement
    if (kok.hasAttribute('data-yazi-tam')) return
    const ac = () => kok.setAttribute('data-yazi-tam', '')
    const bosta = () => {
      if ('requestIdleCallback' in window) window.requestIdleCallback(ac, { timeout: 2000 })
      else setTimeout(ac, 200)
    }
    if (document.readyState === 'complete') {
      bosta()
      return
    }
    window.addEventListener('load', bosta, { once: true })
    return () => window.removeEventListener('load', bosta)
  }, [])
  return null
}
