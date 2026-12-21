// `/api/vakitler` için bir yerin bugün ve yarın vakitleri (docs/08): önce veritabanı; kayıt yoksa Aladhan'dan hesaplanıp kaydedilir.
// Uç nokta herkese açıktır: dış servis çökerse ziyaretçi sayısı kadar istek atılmasın diye aynı yer için eşzamanlı tek tamamlama yapılır
// ve başarısız olursa o yer bir süre yeniden denenmez. Süre sayacı iş günü değil kısa bir bekleme olduğundan monotonik saat kullanılır.
import config from '@payload-config'
import { getPayload } from 'payload'
import type { VakitYeri } from '../ilceler'
import { now } from '../now'
import type { PublicVakitGunu } from '../public-dto'
import { namazVakitleri } from '../queries'
import { istanbulGunu } from '../tarih'
import { ertesiGun } from '../vakit-hesabi'
import { yerTamamla } from './tamamla'

export type YerVakitleri = { bugun: PublicVakitGunu; yarin: PublicVakitGunu }

/** Başarısız tamamlamadan sonra aynı yer için beklenecek süre. */
export const YENIDEN_DENEME_MS = 5 * 60 * 1000

const surenler = new Map<VakitYeri, Promise<void>>()
const bekleyenler = new Map<VakitYeri, number>()

async function oku(yer: VakitYeri): Promise<YerVakitleri | null> {
  const bugun = istanbulGunu(now())
  const yarin = ertesiGun(bugun)
  const gunler = await namazVakitleri(yer, [bugun, yarin])
  const b = gunler.find((g) => g.date === bugun)
  const y = gunler.find((g) => g.date === yarin)
  return b && y ? { bugun: b, yarin: y } : null
}

export async function yerinVakitleri(yer: VakitYeri): Promise<YerVakitleri | null> {
  const mevcut = await oku(yer)
  if (mevcut) return mevcut

  const bekleme = bekleyenler.get(yer)
  if (bekleme !== undefined && performance.now() < bekleme) return null

  let calisan = surenler.get(yer)
  if (!calisan) {
    calisan = (async () => {
      const payload = await getPayload({ config })
      await yerTamamla(payload, yer)
    })().finally(() => surenler.delete(yer))
    surenler.set(yer, calisan)
  }
  try {
    await calisan
  } catch (hata) {
    console.error('[vakitler] tamamlanamadı', hata instanceof Error ? hata.message : '')
  }
  const sonra = await oku(yer)
  if (sonra) bekleyenler.delete(yer)
  else bekleyenler.set(yer, performance.now() + YENIDEN_DENEME_MS)
  return sonra
}

/** Yalnızca testler içindir. */
export function vakitBekleyenleriniSifirla(): void {
  bekleyenler.clear()
  surenler.clear()
}
