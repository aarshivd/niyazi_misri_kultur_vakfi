import config from '@payload-config'
import { draftMode } from 'next/headers'
import { getPayload } from 'payload'
import { onizlemeYoluSemasi } from '@/lib/onizleme'
import { PANEL_METINLERI } from '@/panel/metinler'

// Taslak kipini açar ve istenen sayfaya yönlendirir (docs/12 → "Canlı önizleme"). Panelin "Önizle" düğmesi ve canlı önizleme çerçevesi bu adresi açar.
//  1. Payload oturumu doğrulanır; giriş yoksa 401.
//  2. `yol` doğrulanır: kendi alanımızdaki, beş dilden biriyle başlayan yol; aksi 400 (açık yönlendirme yok).
//  3. `draftMode().enable()` ve yönlendirme. Yanıt önbelleğe girmez.
export const dynamic = 'force-dynamic'

const BASLIKLAR = { 'Cache-Control': 'no-store', 'X-Robots-Tag': 'noindex, nofollow' }

export async function GET(istek: Request): Promise<Response> {
  const payload = await getPayload({ config })
  const { user } = await payload.auth({ headers: istek.headers })
  if (!user) return Response.json({ hata: PANEL_METINLERI.onizleme.girisGerekli }, { status: 401, headers: BASLIKLAR })

  const yol = onizlemeYoluSemasi.safeParse(new URL(istek.url).searchParams.get('yol'))
  if (!yol.success) return Response.json({ hata: PANEL_METINLERI.onizleme.gecersizYol }, { status: 400, headers: BASLIKLAR })

  ;(await draftMode()).enable()
  // `redirect()` özel başlıkları atar; Set-Cookie (taslak çerezi) yanıta Next tarafından eklenir. Yanıt önbelleğe girmez.
  return new Response(null, { status: 307, headers: { ...BASLIKLAR, Location: yol.data } })
}
