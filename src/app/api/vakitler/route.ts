import { ONTANIMLI_YER, vakitYeriMi } from '@/lib/ilceler'
import { now } from '@/lib/now'
import type { PublicVakitGunu } from '@/lib/public-dto'
import { istanbulDakikasi } from '@/lib/vakit-hesabi'
import { yerinVakitleri } from '@/lib/vakitler/yer-vakitleri'

// `GET /api/vakitler?yer=<kod>` (docs/08 → "Namaz vakitleri"): bir yerin bugün ve yarın vakitleri (İstanbul tarihine göre).
// Kayıt yoksa ve Aladhan erişilebilirse hesaplanıp kaydedilir; o da olmazsa 503. İstemci (üst şerit, telefon çipi, ana sayfa kartı) yalnızca
// ilk yer dışında veya sayfa bayatlamışsa çağırır. Yanıt koordinat ve kayıt kimliği taşımaz.
export const dynamic = 'force-dynamic'

const AZAMI_SANIYE = 3600
const EN_AZ_SANIYE = 60

function gun(g: PublicVakitGunu) {
  return { tarih: g.date, ...g.times }
}

// Önbellek gün değişimini aşmasın (docs/02): gece yarısına kalan süre kadar, en çok bir saat.
function onbellekSuresi(an: Date): number {
  const kalan = (24 * 60 - istanbulDakikasi(an)) * 60 - an.getUTCSeconds()
  return Math.min(AZAMI_SANIYE, Math.max(EN_AZ_SANIYE, kalan))
}

export async function GET(istek: Request): Promise<Response> {
  const yer = new URL(istek.url).searchParams.get('yer') ?? ONTANIMLI_YER
  if (!vakitYeriMi(yer)) return Response.json({ hata: 'Geçersiz yer' }, { status: 400, headers: { 'Cache-Control': 'no-store' } })
  let vakitler
  try {
    vakitler = await yerinVakitleri(yer)
  } catch (hata) {
    console.error('vakitler: okunamadı', hata instanceof Error ? hata.message : '')
    vakitler = null
  }
  if (!vakitler) return Response.json({ hata: 'Vakitler şu an alınamıyor' }, { status: 503, headers: { 'Cache-Control': 'no-store' } })
  return Response.json(
    { yer, kaynak: vakitler.bugun.source, bugun: gun(vakitler.bugun), yarin: gun(vakitler.yarin) },
    { headers: { 'Cache-Control': `public, s-maxage=${onbellekSuresi(now())}` } },
  )
}
