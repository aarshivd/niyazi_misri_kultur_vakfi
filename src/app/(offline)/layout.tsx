import type { Metadata, Viewport } from 'next'
import type { ReactNode } from 'react'
import '../(frontend)/globals.css'
import { SIMGE_ZEMINI } from '@/lib/marka'

// Çevrim dışı yedek sayfasının kendi kök düzeni (docs/04-sayfalar/08 → "Çevrim dışı sayfası"): dil öneki ve `next-intl` yok, `proxy.ts` dışında.
// Veritabanına dokunmaz: sayfa derlemede üretilir ve servis çalışanı kesin önbelleğe alır. Dil ve yön istemcide seçilir (`OfflineSayfa`).
export const metadata: Metadata = { title: 'NM Vakfı', robots: { index: false, follow: false } }
export const viewport: Viewport = { themeColor: SIMGE_ZEMINI }

export default function OfflineDuzeni({ children }: { children: ReactNode }) {
  return (
    <html lang="tr" dir="ltr" data-tema="zumrut" data-ton="gunbatimi">
      <body>{children}</body>
    </html>
  )
}
