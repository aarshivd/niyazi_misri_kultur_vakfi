import config from '@payload-config'
import { createHash, timingSafeEqual } from 'node:crypto'
import { revalidatePath } from 'next/cache'
import { getPayload } from 'payload'
import { cronSecret } from '@/lib/config'
import { YENILE_GOVDESI } from '@/lib/yenile-govdesi'
import { isKaydet } from '@/lib/sistem-durumu'
import { eksikleriTamamla } from '@/lib/vakitler/tamamla'

// Zamanlanmış işlerin ve iç yenileme isteğinin uç noktası (docs/09 → "Zamanlanmış görevler"; docs/06 → "Ortak kurallar").
// Coolify `node scripts/cron.mjs <iş>` ile çağırır; Local API yazmaları (zamanlanmış yayın, işler) `yenile` iç isteğini atar.
// `Authorization: Bearer $CRON_SECRET` yoksa 401; anahtar tanımlı değilse her istek reddedilir. Yanıtlar önbelleğe alınmaz.
export const dynamic = 'force-dynamic'

const BASLIKLAR = { 'Cache-Control': 'no-store', 'X-Robots-Tag': 'noindex, nofollow' }

function yanit(durum: number, govde: Record<string, unknown>): Response {
  return Response.json(govde, { status: durum, headers: BASLIKLAR })
}

// Sabit zamanlı karşılaştırma: iki tarafın özeti alınır (uzunluk sızmaz).
function yetkiliMi(istek: Request): boolean {
  const gizli = cronSecret()
  if (gizli === '') return false
  const baslik = istek.headers.get('authorization') ?? ''
  const eslesme = /^Bearer (.+)$/.exec(baslik)
  if (!eslesme) return false
  const ozet = (deger: string) => createHash('sha256').update(deger).digest()
  return timingSafeEqual(ozet(eslesme[1]!), ozet(gizli))
}

async function yenile(istek: Request): Promise<Response> {
  const metin = await istek.text()
  if (metin.trim() === '') {
    // Gövdesiz çağrı: gece yenilemesi, bütün sayfalar (rota grubu adına bağlı olmasın diye kök yerleşim etiketi).
    revalidatePath('/', 'layout')
    // Yalnızca gövdesiz (gece) çağrı "gece yenilemesi" sayılır; gövdeli çağrılar yazmaların iç yenileme isteğidir.
    await isKaydet(await getPayload({ config }), 'nightlyRefresh', { ok: true, mesaj: 'Bütün sayfalar yenilendi' })
    return yanit(200, { ok: true, yenilenen: 'tum' })
  }
  let ham: unknown
  try {
    ham = JSON.parse(metin)
  } catch {
    return yanit(400, { ok: false, hata: 'Gövde geçerli JSON değil' })
  }
  const sonuc = YENILE_GOVDESI.safeParse(ham)
  if (!sonuc.success) return yanit(400, { ok: false, hata: 'Gövde { "yollar": [...] } biçiminde olmalı' })
  const yollar = [...new Set(sonuc.data.yollar)]
  for (const yol of yollar) revalidatePath(yol)
  return yanit(200, { ok: true, yenilenen: yollar.length })
}

async function namazVakitleri(): Promise<Response> {
  const payload = await getPayload({ config })
  const ozet = await eksikleriTamamla(payload)
  await isKaydet(payload, 'prayerTimes', {
    ok: ozet.eksik.length === 0,
    mesaj: `Diyanet: ${ozet.diyanet.length} yer, Aladhan: ${ozet.aladhan.length} yer, eksik: ${ozet.eksik.length} yer`,
  })
  // Bugün veya yarın hâlâ eksikse 502: `cron.mjs` çıkış kodu 1 verir, Coolify günlüğünde görünür.
  return yanit(ozet.eksik.length > 0 ? 502 : 200, { ok: ozet.eksik.length === 0, ...ozet })
}

// Gece denetimi: işi kuyruğa koyar ve hemen `202` döner (denetim arka planda sürer; sonuç Site durumu'nda). Aynı anda bekleyen bir iş varsa ikincisi eklenmez.
async function siteDenetimi(): Promise<Response> {
  const payload = await getPayload({ config })
  const bekleyen = await payload.count({ collection: 'payload-jobs', where: { and: [{ taskSlug: { equals: 'siteDenetimi' } }, { completedAt: { exists: false } }, { hasError: { not_equals: true } }] } as never, overrideAccess: true })
  if (bekleyen.totalDocs === 0) await payload.jobs.queue({ task: 'siteDenetimi', input: {} as never })
  return yanit(202, { ok: true, kuyrukta: true })
}

export async function POST(istek: Request, { params }: { params: Promise<{ is: string }> }): Promise<Response> {
  if (!yetkiliMi(istek)) return yanit(401, { ok: false })
  const { is } = await params
  try {
    if (is === 'yenile') return await yenile(istek)
    if (is === 'namaz-vakitleri') return await namazVakitleri()
    if (is === 'site-denetimi') return await siteDenetimi()
  } catch (hata) {
    console.error(`cron/${is}: başarısız`, hata instanceof Error ? hata.message : '')
    return yanit(500, { ok: false })
  }
  return yanit(404, { ok: false })
}
