import { z } from '@/lib/zod'
import { govdeOku } from '@/lib/govde'
import { haversineKm, kmYuvarla, kutudaMi } from '@/lib/mesafe'
import { konumluMedreseler } from '@/lib/queries'
import { hizSiniri } from '@/lib/rate-limit'

// "Bana en yakın" (docs/08-entegrasyonlar.md → "3. Bana en yakın"): ziyaretçinin konumu yalnızca bu istekte hesaba girer.
// Gövde, enlem/boylam ve IP günlüğe YAZILMAZ, saklanmaz. Yanıt yalnızca `{ slug, km }` taşır; medrese koordinatı gövdeye girmez.
export const dynamic = 'force-dynamic'

const sinir = hizSiniri({ ad: 'en-yakin', limit: 10 })

// `{"lat":38.123456789,"lng":38.123456789}` birkaç düzine bayttır; fazlası kötü niyetli ya da hatalıdır.
const EN_FAZLA_GOVDE = 1024

const govdeSemasi = z.object({ lat: z.number(), lng: z.number() })

const BASLIKLAR = { 'Cache-Control': 'private, no-store', 'X-Robots-Tag': 'noindex, nofollow' }

function yanit(durum: number, ek: Record<string, string> = {}): Response {
  return new Response(null, { status: durum, headers: { ...BASLIKLAR, ...ek } })
}

export async function POST(istek: Request) {
  try {
    const hiz = sinir.denetle(istek)
    if (!hiz.izin) return yanit(429, { 'Retry-After': String(hiz.retryAfter) })

    const metin = await govdeOku(istek, EN_FAZLA_GOVDE)
    if (metin === null) return yanit(413)

    let ham: unknown
    try {
      ham = JSON.parse(metin)
    } catch {
      return yanit(400)
    }
    const govde = govdeSemasi.safeParse(ham)
    if (!govde.success || !kutudaMi(govde.data)) return yanit(400)

    const ziyaretci = govde.data
    const sirali = (await konumluMedreseler())
      .map((m) => ({ slug: m.slug, km: haversineKm(ziyaretci, m) }))
      // Gerçek mesafeye göre; eşitlikte kısa ad (kararlı sıra).
      .sort((a, b) => a.km - b.km || a.slug.localeCompare(b.slug))
      .map((m) => ({ slug: m.slug, km: kmYuvarla(m.km) }))
    return new Response(JSON.stringify(sirali), { status: 200, headers: { ...BASLIKLAR, 'Content-Type': 'application/json; charset=utf-8' } })
  } catch (hata) {
    // Günlüğe yalnızca hata türü: gövde, konum ve IP yazılmaz.
    console.error('en-yakin: hesaplanamadı', hata instanceof Error ? hata.name : 'bilinmeyen hata')
    return yanit(503)
  }
}
