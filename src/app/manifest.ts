import type { MetadataRoute } from 'next'
import { SIMGE_ZEMINI } from '@/lib/marka'
import { uygulamaSimgesiDosyasi } from '@/lib/queries'

// Web uygulaması bildirimi (docs/08 → "6. Uygulama gibi kullanım"). Simge adresleri Görünüm ve düzen'deki uygulama simgesinin sürümünü taşır
// (`?v=`): simge değişince adres değişir ve tarayıcı yenisini alır. Okunamazsa paket simgesinin sürümü (`0`) kullanılır.
export const dynamic = 'force-dynamic'

export default async function manifest(): Promise<MetadataRoute.Manifest> {
  let surum = '0'
  try {
    surum = (await uygulamaSimgesiDosyasi())?.version ?? '0'
  } catch (hata) {
    console.error('manifest: simge sürümü okunamadı', hata instanceof Error ? hata.name : 'bilinmeyen hata')
  }
  return {
    id: '/',
    name: 'Niyazi Mısri Kültür Vakfı',
    short_name: 'NM Vakfı',
    start_url: '/tr',
    scope: '/',
    display: 'standalone',
    background_color: SIMGE_ZEMINI,
    theme_color: SIMGE_ZEMINI,
    lang: 'tr',
    icons: [
      { src: `/simge/192.png?v=${surum}`, sizes: '192x192', type: 'image/png', purpose: 'any' },
      { src: `/simge/512.png?v=${surum}`, sizes: '512x512', type: 'image/png', purpose: 'any' },
      { src: `/simge/maskable-512.png?v=${surum}`, sizes: '512x512', type: 'image/png', purpose: 'maskable' },
    ],
  }
}
