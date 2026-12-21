'use client'

// Canlı önizleme (docs/12 → "Canlı önizleme"): panel her otomatik kayıtta çerçeveye haber verir, sayfa sunucuda taslak veriyle yeniden çizilir.
// Yalnızca taslak kipinde çizilir (`[locale]/layout.tsx`). `serverURL` panelin kökenidir: panel ve site aynı alandan sunulur (`frame-ancestors 'self'`),
// bu yüzden tarayıcının kendi kökeni kullanılır; `SITE_URL` ile `localhost` / `127.0.0.1` uyuşmazlığında olay kökeni tutmaz ve önizleme yenilenmezdi.
// Bileşen hiçbir şey çizmez; kök yalnızca tarayıcıda bilindiği için sunucu çıktısı boştur (hidrasyon uyuşmazlığı olmaz).
import { RefreshRouteOnSave } from '@payloadcms/live-preview-react'
import { useRouter } from 'next/navigation'
import { useSyncExternalStore } from 'react'

const abonelikYok = () => () => {}

export function LivePreviewRefresh() {
  const router = useRouter()
  const kok = useSyncExternalStore(abonelikYok, () => window.location.origin, () => '')
  if (!kok) return null
  return <RefreshRouteOnSave refresh={() => router.refresh()} serverURL={kok} />
}
