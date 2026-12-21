// Aladhan yedek kaynağı (docs/08 → "Namaz vakitleri"): Diyanet yöntemi (`method=13`) ile HESAPLANMIŞ vakitler; resmî takvimden birkaç dakika
// sapabilir. Eşleme: İmsak ← Fajr, Güneş ← Sunrise, Öğle ← Dhuhr, İkindi ← Asr, Akşam ← Maghrib, Yatsı ← Isha. Aladhan'ın `Imsak` alanı
// KULLANILMAZ. Saatler "04:54 (+03)" biçiminde gelir; ek temizlenir.
import { VAKIT_KONUMLARI } from './yerler'
import type { VakitYeri } from '../ilceler'
import { gunVakti, type GunVakti } from './tip'

const TABAN = 'https://api.aladhan.com'
const ZAMAN_ASIMI_MS = 8000

type Kayit = Record<string, unknown>

function nesne(deger: unknown): Kayit | null {
  return deger !== null && typeof deger === 'object' && !Array.isArray(deger) ? (deger as Kayit) : null
}

/** "01-10-2026" (GG-AA-YYYY) → "2026-10-01"; başka biçim null. */
export function aladhanGunu(ham: unknown): string | null {
  if (typeof ham !== 'string') return null
  const eslesme = /^(\d{2})-(\d{2})-(\d{4})$/.exec(ham.trim())
  return eslesme ? `${eslesme[3]}-${eslesme[2]}-${eslesme[1]}` : null
}

/** `calendar` yanıtının gövdesini günlere çevirir; geçersiz günler atlanır. Gövde beklenen biçimde değilse hata fırlatır. */
export function aladhanEsle(govde: unknown): GunVakti[] {
  const kok = nesne(govde)
  const gunler = kok?.data
  if (!Array.isArray(gunler)) throw new Error('Aladhan yanıtı beklenen biçimde değil')
  const sonuc: GunVakti[] = []
  for (const ham of gunler) {
    const kayit = nesne(ham)
    const vakitler = nesne(kayit?.timings)
    const gun = aladhanGunu(nesne(nesne(kayit?.date)?.gregorian)?.date)
    if (!vakitler || !gun) continue
    const eslesen = gunVakti(gun, {
      imsak: vakitler.Fajr,
      gunes: vakitler.Sunrise,
      ogle: vakitler.Dhuhr,
      ikindi: vakitler.Asr,
      aksam: vakitler.Maghrib,
      yatsi: vakitler.Isha,
    })
    if (eslesen) sonuc.push(eslesen)
  }
  return sonuc
}

export function aladhanAdresi(yer: VakitYeri, yil: number, ay: number): string {
  const { lat, lng } = VAKIT_KONUMLARI[yer]
  const sorgu = new URLSearchParams({ latitude: String(lat), longitude: String(lng), method: '13', timezonestring: 'Europe/Istanbul' })
  return `${TABAN}/v1/calendar/${yil}/${ay}?${sorgu.toString()}`
}

/** Bir yerin bir ayının vakitleri. Ağ, durum kodu veya biçim hatasında fırlatır (çağıran yakalar). */
export async function aladhanAy(yer: VakitYeri, yil: number, ay: number, fetchFn: typeof fetch = fetch): Promise<GunVakti[]> {
  const yanit = await fetchFn(aladhanAdresi(yer, yil, ay), { signal: AbortSignal.timeout(ZAMAN_ASIMI_MS), cache: 'no-store' })
  if (!yanit.ok) throw new Error(`Aladhan ${yanit.status} döndürdü`)
  return aladhanEsle(await yanit.json())
}
