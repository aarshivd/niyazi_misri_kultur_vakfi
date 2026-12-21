import { logoYaniti, simgeAdiMi, simgeYaniti } from '@/lib/logo-yaniti'
import { taslakKipi } from '@/lib/taslak'

// `/simge/logo?v=<sürüm>`: Görünüm ve düzen'deki logo kendi alanımızdan sunulur (CSP `img-src 'self'`; R2 adresi sayfaya girmez).
// `/simge/32.png`, `180.png`, `192.png`, `512.png`, `maskable-512.png?v=<sürüm>`: uygulama simgesi (Görünüm ve düzen → uygulama simgesi; yoksa paket simgesi).
export const dynamic = 'force-dynamic'

export async function GET(istek: Request, { params }: { params: Promise<{ ad: string }> }) {
  const { ad } = await params
  const surum = new URL(istek.url).searchParams.get('v')
  // Canlı önizleme: taslak kipi ve panel oturumu birlikte varsa taslaktaki logo/simge (taslak olmayan ziyaretçiye hiçbir zaman verilmez).
  const taslak = await taslakKipi().catch(() => false)
  if (ad === 'logo') return logoYaniti(surum, taslak)
  if (simgeAdiMi(ad)) {
    try {
      return await simgeYaniti(ad, surum, taslak)
    } catch (hata) {
      console.error('simge: üretilemedi', hata instanceof Error ? hata.name : 'bilinmeyen hata')
      return new Response('Service unavailable', { status: 503, headers: { 'Cache-Control': 'no-store' } })
    }
  }
  return new Response('Not found', { status: 404 })
}
