import { z } from '@/lib/zod'
import { medreseKonumu } from '@/lib/queries'
import { hizSiniri } from '@/lib/rate-limit'

// "Haritada aç" (docs/08-entegrasyonlar.md → "2. Haritada aç"): koordinat sayfada, RSC verisinde ve herkese açık API gövdesinde YOKTUR;
// düğme bu adrese gider, sunucu haritalar uygulamasına 302 ile yönlendirir. Koordinatın göründüğü tek yer `Location` başlığıdır (tasarım gereği).
// Yanıt gövdesi her durumda boştur. Yalnızca yayımlanmış ve konumlu medrese; taslak okunmaz. Ziyaretçi, IP başına dakikada 20 istekle sınırlıdır.
export const dynamic = 'force-dynamic'

const sinir = hizSiniri({ ad: 'harita', limit: 20 })

const KISA_AD = z.string().max(120).regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/)

// Her yanıtta (302, 308, 404, 429, 503): önbelleğe alınmaz, arama motorları indekslemez.
const BASLIKLAR = { 'Cache-Control': 'private, no-store', 'X-Robots-Tag': 'noindex, nofollow' }

function yanit(durum: number, ek: Record<string, string> = {}): Response {
  return new Response(null, { status: durum, headers: { ...BASLIKLAR, ...ek } })
}

// `toFixed` üstel gösterimi (1e-7) engeller; sondaki sıfırlar atılır (38.4259700 → 38.42597).
function sayiMetni(n: number): string {
  const metin = n.toFixed(7)
  return metin.includes('.') ? metin.replace(/\.?0+$/, '') : metin
}

const IOS = /iPhone|iPad|iPod/i

export async function GET(istek: Request, { params }: { params: Promise<{ medrese: string }> }) {
  try {
    const hiz = sinir.denetle(istek)
    if (!hiz.izin) return yanit(429, { 'Retry-After': String(hiz.retryAfter) })

    const { medrese } = await params
    const kisaAd = KISA_AD.safeParse(medrese)
    if (!kisaAd.success) return yanit(404)

    const sonuc = await medreseKonumu(kisaAd.data)
    if (!sonuc) return yanit(404)
    // Eski kısa ad: göreli `Location` geçerlidir; ters vekil arkasında iç adres sızmaz.
    if (sonuc.tur === 'yonlendir') return yanit(308, { Location: `/api/harita/${sonuc.slug}` })

    const lat = sayiMetni(sonuc.lat)
    const lng = sayiMetni(sonuc.lng)
    const hedef = IOS.test(istek.headers.get('user-agent') ?? '')
      ? `https://maps.apple.com/?ll=${lat},${lng}&q=${encodeURIComponent(sonuc.name)}`
      : `https://www.google.com/maps/search/?api=1&query=${lat}%2C${lng}`
    return yanit(302, { Location: hedef })
  } catch (hata) {
    // Günlüğe yalnızca hata türü: kısa ad, konum ve IP yazılmaz.
    console.error('harita: yönlendirilemedi', hata instanceof Error ? hata.name : 'bilinmeyen hata')
    return yanit(503)
  }
}
