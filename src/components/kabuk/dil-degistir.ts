'use client'

import { usePathname, useRouter } from '@/i18n/navigation'
import type { Dil } from '@/lib/diller'
import { sorguNesnesi } from '@/lib/sorgu'

// Aynı sayfanın diğer dildeki adresine gider, sorgu parametreleri korunur (`?medrese=darende`). `useSearchParams` okunmaz (Suspense
// gerekmesin); sorgu tıklama anında adres çubuğundan alınır. Seçim NEXT_LOCALE çerezine next-intl tarafından yazılır.
export function useDilDegistir() {
  const router = useRouter()
  const pathname = usePathname()
  return (dil: Dil) => {
    router.replace({ pathname, query: sorguNesnesi(new URLSearchParams(window.location.search)) }, { locale: dil })
  }
}
