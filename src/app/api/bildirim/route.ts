import { abonelikGovdesi, abonelikSilmeGovdesi } from '@/lib/bildirim/abonelik'
import { abonelikKaydet, abonelikSil } from '@/lib/bildirim/abonelik-depo'
import { govdeOku } from '@/lib/govde'
import { hizSiniri } from '@/lib/rate-limit'

// Bildirim aboneliği (docs/08 → "Bildirim (Web Push)"). `POST { subscription, locale }` ekler/günceller, `DELETE { endpoint }` siler.
// Kişisel veri yok: abonelik adresi ve anahtarları tarayıcıya aittir, ad/e-posta/IP saklanmaz; adres, anahtar ve IP günlüğe YAZILMAZ.
export const dynamic = 'force-dynamic'

const sinir = hizSiniri({ ad: 'bildirim', limit: 10 })

// Bir abonelik gövdesi birkaç yüz bayttır; fazlası hatalı ya da kötü niyetlidir.
const EN_FAZLA_GOVDE = 4096

const BASLIKLAR = { 'Cache-Control': 'private, no-store', 'X-Robots-Tag': 'noindex, nofollow' }

function yanit(durum: number, ek: Record<string, string> = {}): Response {
  return new Response(null, { status: durum, headers: { ...BASLIKLAR, ...ek } })
}

async function isle(istek: Request, calistir: (govde: unknown) => Promise<Response>): Promise<Response> {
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
    return await calistir(ham)
  } catch (hata) {
    // Günlüğe yalnızca hata türü: gövde, adres ve IP yazılmaz.
    console.error('bildirim: işlenemedi', hata instanceof Error ? hata.name : 'bilinmeyen hata')
    return yanit(503)
  }
}

export function POST(istek: Request) {
  return isle(istek, async (ham) => {
    const govde = abonelikGovdesi.safeParse(ham)
    if (!govde.success) return yanit(400)
    await abonelikKaydet(govde.data)
    return yanit(204)
  })
}

export function DELETE(istek: Request) {
  return isle(istek, async (ham) => {
    const govde = abonelikSilmeGovdesi.safeParse(ham)
    if (!govde.success) return yanit(400)
    await abonelikSil(govde.data.endpoint)
    return yanit(204)
  })
}
