// Sistem durumu (`system-status`, docs/06 → "Tekil kayıtlar"): uygulamanın ilk açılış zamanı ve zamanlanmış işlerin son çalışması.
// Başarılı Payload işleri kuyruktan silindiğinden (`deleteJobOnComplete` öntanımlı) "son çalışma" yalnızca burada durur. Yazanlar uç noktalar ve işlerdir;
// yazmalar `{ disableRevalidate, fromJob }` taşır (sayfa yenilemez, değişiklik günlüğüne düşmez, bildirim üretmez).
import type { Payload } from 'payload'
import { now } from './now'

export const SISTEM_IS_ANAHTARLARI = ['nightlyRefresh', 'prayerTimes', 'notifications', 'siteCheck'] as const
export type SistemIsi = (typeof SISTEM_IS_ANAHTARLARI)[number]

export const SISTEM_BAGLAMI = { disableRevalidate: true, fromJob: true } as const

/** Bir işin "26 saatten eski" sayıldığı süre (docs/12 → `is-gecikti`; gece işleri günde bir çalışır, 2 saat pay). */
export const IS_GECIKME_MS = 26 * 60 * 60 * 1000

export type IsDurumu = {
  lastRunAt: string | null
  lastSuccessAt: string | null
  ok: boolean | null
  message: string | null
}

export type SistemDurumu = {
  firstSeenAt: string | null
  jobs: Record<SistemIsi, IsDurumu>
}

const BOS_IS: IsDurumu = { lastRunAt: null, lastSuccessAt: null, ok: null, message: null }

type HamIs = Partial<{ lastRunAt: string | null; lastSuccessAt: string | null; ok: boolean | null; message: string | null }> | null | undefined

/** Ham tekil kaydı eksiksiz, boş değerli bir yapıya çevirir (hiç yazılmamış kayıt dahil). */
export function sistemDurumuCoz(ham: { firstSeenAt?: string | null; jobs?: Partial<Record<SistemIsi, HamIs>> | null } | null | undefined): SistemDurumu {
  const isler = {} as Record<SistemIsi, IsDurumu>
  for (const anahtar of SISTEM_IS_ANAHTARLARI) {
    const is = ham?.jobs?.[anahtar]
    isler[anahtar] = is
      ? { lastRunAt: is.lastRunAt ?? null, lastSuccessAt: is.lastSuccessAt ?? null, ok: is.ok ?? null, message: is.message ?? null }
      : { ...BOS_IS }
  }
  return { firstSeenAt: ham?.firstSeenAt ?? null, jobs: isler }
}

export async function sistemDurumuOku(payload: Payload): Promise<SistemDurumu> {
  try {
    const ham = await payload.findGlobal({ slug: 'system-status', depth: 0, overrideAccess: true })
    return sistemDurumuCoz(ham as Parameters<typeof sistemDurumuCoz>[0])
  } catch {
    return sistemDurumuCoz(null)
  }
}

/** Uygulama ilk kez açılıyorsa `firstSeenAt`'i yazar; varsa dokunmaz. Yeni kurulumda "iş gecikti" bulgusu ve sağlık yanıtı buna göre (docs/12). */
export async function ilkGorulmeyiYaz(payload: Payload): Promise<void> {
  try {
    const mevcut = await sistemDurumuOku(payload)
    if (mevcut.firstSeenAt) return
    await payload.updateGlobal({
      slug: 'system-status',
      data: { firstSeenAt: now().toISOString() },
      overrideAccess: true,
      context: SISTEM_BAGLAMI,
    })
  } catch (hata) {
    // Şema henüz hazır değilse (ilk kurulum) açılışı engelleme; bir sonraki açılış yeniden dener.
    console.error('sistem-durumu: ilk görülme yazılamadı', hata instanceof Error ? hata.message : '')
  }
}

/**
 * Bir işin son çalışmasını kaydeder. Başarılıysa `lastSuccessAt` da ilerler; başarısızsa önceki başarılı zaman korunur.
 * Mesaj kısa ve kişisel veri içermez (sayılar, kısa adlar).
 */
export async function isKaydet(payload: Payload, is: SistemIsi, sonuc: { ok: boolean; mesaj?: string }): Promise<void> {
  try {
    const mevcut = await sistemDurumuOku(payload)
    const simdi = now().toISOString()
    const onceki = mevcut.jobs[is]
    const yeni: IsDurumu = {
      lastRunAt: simdi,
      lastSuccessAt: sonuc.ok ? simdi : onceki.lastSuccessAt,
      ok: sonuc.ok,
      message: (sonuc.mesaj ?? '').slice(0, 300) || null,
    }
    await payload.updateGlobal({
      slug: 'system-status',
      data: { firstSeenAt: mevcut.firstSeenAt ?? simdi, jobs: { ...mevcut.jobs, [is]: yeni } },
      overrideAccess: true,
      context: SISTEM_BAGLAMI,
    })
  } catch (hata) {
    console.error(`sistem-durumu: ${is} kaydedilemedi`, hata instanceof Error ? hata.message : '')
  }
}

/** Bir işin son başarılı çalışması `simdi`ye göre 26 saatten eski mi (hiç çalışmamışsa `null`). */
export function isGecikmeYasi(is: IsDurumu, simdi: Date): number | null {
  if (!is.lastSuccessAt) return null
  return simdi.getTime() - new Date(is.lastSuccessAt).getTime()
}
