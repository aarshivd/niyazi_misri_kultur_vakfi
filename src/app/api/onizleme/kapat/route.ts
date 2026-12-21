import { draftMode } from 'next/headers'
import { onizlemeYoluSemasi } from '@/lib/onizleme'
import { PANEL_METINLERI } from '@/panel/metinler'

// Taslak kipini kapatıp aynı sayfaya döner ("Çık"). Oturum gerekmez (kipi kapatmak zararsızdır); yol `/api/onizleme` ile aynı kuralla doğrulanır.
export const dynamic = 'force-dynamic'

const BASLIKLAR = { 'Cache-Control': 'no-store', 'X-Robots-Tag': 'noindex, nofollow' }

export async function GET(istek: Request): Promise<Response> {
  const yol = onizlemeYoluSemasi.safeParse(new URL(istek.url).searchParams.get('yol'))
  if (!yol.success) return Response.json({ hata: PANEL_METINLERI.onizleme.gecersizYol }, { status: 400, headers: BASLIKLAR })
  ;(await draftMode()).disable()
  return new Response(null, { status: 307, headers: { ...BASLIKLAR, Location: yol.data } })
}
