import config from '@payload-config'
import { getPayload } from 'payload'
import { now } from '@/lib/now'
import { IS_GECIKME_MS, sistemDurumuOku } from '@/lib/sistem-durumu'

// Gece denetimi izleme adresi (docs/12 → "Gece denetimi", docs/09 → "İzleme ve bakım"): ücretsiz çalışma süresi izleyicisi saatte bir yoklar. Yalnızca `{ ok }` döner (ayrıntı yok, `no-store`).
//  - son gece denetimi 26 saatten yeni ve hatasızsa 200, aksi hâlde 503;
//  - henüz denetim yoksa ve uygulama ilk açılışından (`firstSeenAt`) beri 26 saat geçmediyse 200 (yeni kurulum e-posta yağdırmaz).
export const dynamic = 'force-dynamic'

const BASLIKLAR = { 'Cache-Control': 'no-store', 'X-Robots-Tag': 'noindex, nofollow' }

export async function GET(): Promise<Response> {
  try {
    const payload = await getPayload({ config })
    const simdi = now().getTime()
    const son = (await payload.find({ collection: 'site-checks', sort: '-startedAt', limit: 1, depth: 0, select: { result: true, finishedAt: true, startedAt: true } as never, overrideAccess: true })).docs[0] as
      | { result?: string; finishedAt?: string | null; startedAt?: string }
      | undefined
    let ok: boolean
    if (son) {
      const zaman = Date.parse(son.finishedAt ?? son.startedAt ?? '')
      ok = son.result !== 'error' && Number.isFinite(zaman) && simdi - zaman < IS_GECIKME_MS
    } else {
      const ilk = (await sistemDurumuOku(payload)).firstSeenAt
      // İlk açılış bilinmiyorsa (kayıt yazılamamış) yanlış alarm vermemek için 200.
      ok = ilk === null || simdi - Date.parse(ilk) < IS_GECIKME_MS
    }
    return Response.json({ ok }, { status: ok ? 200 : 503, headers: BASLIKLAR })
  } catch {
    return Response.json({ ok: false }, { status: 503, headers: BASLIKLAR })
  }
}
