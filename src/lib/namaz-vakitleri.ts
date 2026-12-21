// Sunucu tarafı vakit okuması (yalnızca sunucu bileşenlerinden çağrılır): sayfanın ilk çizimindeki "tohum" veri. Düzen, Malatya · Merkez için
// bugün ve yarının vakitlerini verir; hangi günün gösterileceğini ve diğer yerlerin vakitlerini istemci seçer (`/api/vakitler`,
// `components/kabuk/usePrayerTimes.ts`). Veri `jobs/namaz-vakitleri` ile gelir (docs/08).
import { ONTANIMLI_YER } from './ilceler'
import { now } from './now'
import type { PublicVakitGunu } from './public-dto'
import { namazVakitleri } from './queries'
import { istanbulGunu } from './tarih'
import { ertesiGun } from './vakit-hesabi'

export async function bugunVeYarin(yer: string = ONTANIMLI_YER): Promise<PublicVakitGunu[]> {
  const bugun = istanbulGunu(now())
  try {
    return await namazVakitleri(yer, [bugun, ertesiGun(bugun)])
  } catch (hata) {
    // Veritabanı yanıt vermezse kabuk yine çizilir; istemci vakitleri `/api/vakitler`'den dener (o da olmazsa şerit gizlenir, kart "yüklenemedi" der).
    console.error('[namaz-vakitleri] okunamadı', hata instanceof Error ? hata.message : '')
    return []
  }
}
