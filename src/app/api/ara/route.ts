import { z } from '@/lib/zod'
import { DILLER } from '@/lib/dil-kodlari'
import { ARAMA_EN_FAZLA, aramaMetni, aramaYeterliMi } from '@/lib/normalize'
import { aramaYap, yayindakiDillerOku } from '@/lib/queries'
import { hizSiniri } from '@/lib/rate-limit'

// Site içi arama (docs/08-entegrasyonlar.md → "10. Site içi arama"). Yalnızca yayımlanmış kayıtlar (taslak kipi yoktur), tür başına en çok
// 5 sonuç, konum ve iletişim alanı yok. Sorgu `searchText` ile aynı `aramaMetni()`'nden geçer ("Kur'an" = "kuran").
// `href` dil öneksizdir; pencere dil önekli `Link` ile çizer. IP başına dakikada 30 istek.
export const dynamic = 'force-dynamic'

const sinir = hizSiniri({ ad: 'ara', limit: 30 })

const SORGU = z.object({
  q: z.string().max(ARAMA_EN_FAZLA),
  dil: z.enum(DILLER),
})

// Her yanıtta (200, 400, 429, 503): önbelleğe alınmaz, arama motorları indekslemez.
const BASLIKLAR = { 'Cache-Control': 'private, no-store', 'X-Robots-Tag': 'noindex, nofollow' }

function yanit(durum: number, govde?: unknown, ek: Record<string, string> = {}): Response {
  return govde === undefined
    ? new Response(null, { status: durum, headers: { ...BASLIKLAR, ...ek } })
    : Response.json(govde, { status: durum, headers: { ...BASLIKLAR, ...ek } })
}

export async function GET(istek: Request) {
  try {
    const hiz = sinir.denetle(istek)
    if (!hiz.izin) return yanit(429, undefined, { 'Retry-After': String(hiz.retryAfter) })

    const { searchParams } = new URL(istek.url)
    const girdi = SORGU.safeParse({
      q: searchParams.get('q') ?? '',
      dil: searchParams.get('dil') ?? '',
    })
    if (!girdi.success) return yanit(400)

    const q = aramaMetni(girdi.data.q)
    // Normalleşince kısa kalan sorgu ("'a", "%%") veritabanına gitmez.
    if (!aramaYeterliMi(q)) return yanit(200, { sonuclar: [] })

    // Yayında olmayan dil seçilmişse Türkçe aranır ve Türkçe sonuç döner (sayfalar da aynı şekilde Türkçeye yönlenir).
    const yayinda = await yayindakiDillerOku()
    const dil = yayinda.includes(girdi.data.dil) ? girdi.data.dil : 'tr'
    return yanit(200, { sonuclar: await aramaYap(q, dil) })
  } catch (hata) {
    // Günlüğe yalnızca hata türü: sorgu metni ve IP yazılmaz.
    console.error('ara: arama yapılamadı', hata instanceof Error ? hata.name : 'bilinmeyen hata')
    return yanit(503)
  }
}
