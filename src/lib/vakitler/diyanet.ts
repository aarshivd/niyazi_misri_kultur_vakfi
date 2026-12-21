// Diyanet İşleri Başkanlığı Namaz Vakti API'si (AwqatSalah, docs/08 → "Namaz vakitleri"). Kılavuz: awqatsalah.diyanet.gov.tr.
//  - `POST /Auth/Login { email, password }` → `{ data: { accessToken, refreshToken }, success, message }`; erişim belirteci 45 dakika.
//  - `GET /api/PrayerTime/Monthly/{cityId}` → `data[]`: `fajr sunrise dhuhr asr maghrib isha` ("06:11") ve `gregorianDateLongIso8601`
//    ("2022-11-29T00:00:00.0000000+03:00"; İstanbul günü ilk 10 karakterdir). `gregorianDateShortIso8601` adına rağmen "29.11.2022" gelir: kullanılmaz.
//  - Kota: uç nokta ve parametre başına günde 5–10 istek ve verinin kendi sunucumuzda saklanması beklenir → günde en çok `GUNLUK_DIYANET_ISTEK`.
// Belirteç bellekte tutulur (her istekte yeniden giriş yapılmaz); 401'de bir kez yeniden girilir.
import type { DiyanetAyari } from '../config'
import { gunVakti, type GunVakti } from './tip'

const TABAN = 'https://awqatsalah.diyanet.gov.tr'
const ZAMAN_ASIMI_MS = 15_000
// Belirteç 45 dakika geçerlidir; erken bırakılır (saat farkı, ağ gecikmesi).
const BELIRTEC_OMRU_MS = 40 * 60 * 1000

/** Bir günde Diyanet'e atılacak en çok aylık vakit isteği (kota 5; hesaplama ve yeniden denemeye pay bırakılır). */
export const GUNLUK_DIYANET_ISTEK = 4

type Kayit = Record<string, unknown>

function nesne(deger: unknown): Kayit | null {
  return deger !== null && typeof deger === 'object' && !Array.isArray(deger) ? (deger as Kayit) : null
}

/** `Monthly` yanıtını günlere çevirir; geçersiz günler atlanır. `success: false` veya beklenmeyen biçimde hata fırlatır. */
export function diyanetEsle(govde: unknown): GunVakti[] {
  const kok = nesne(govde)
  if (!kok || kok.success === false || !Array.isArray(kok.data)) throw new Error('Diyanet yanıtı beklenen biçimde değil')
  const sonuc: GunVakti[] = []
  for (const ham of kok.data) {
    const kayit = nesne(ham)
    const tarih = kayit?.gregorianDateLongIso8601
    if (!kayit || typeof tarih !== 'string' || !/^\d{4}-\d{2}-\d{2}T/.test(tarih)) continue
    const eslesen = gunVakti(tarih.slice(0, 10), {
      imsak: kayit.fajr,
      gunes: kayit.sunrise,
      ogle: kayit.dhuhr,
      ikindi: kayit.asr,
      aksam: kayit.maghrib,
      yatsi: kayit.isha,
    })
    if (eslesen) sonuc.push(eslesen)
  }
  return sonuc
}

export class DiyanetSinirHatasi extends Error {
  constructor() {
    super(`Diyanet günlük istek sınırına ulaşıldı (${GUNLUK_DIYANET_ISTEK})`)
    this.name = 'DiyanetSinirHatasi'
  }
}

export type DiyanetSecenekleri = {
  /** Belirteç ömrü ve günlük sayaç için "şimdi" (`now.ts`'ten gelir; testte verilir). */
  simdi: () => Date
  /** Sayaç gününü İstanbul gününe çeviren fonksiyon. */
  gun: (an: Date) => string
  fetchFn?: typeof fetch
  taban?: string
}

export type DiyanetIstemcisi = {
  aylik: (sehirKimligi: number) => Promise<GunVakti[]>
  /** Bugün için kalan istek hakkı. */
  kalanIstek: () => number
}

export function diyanetIstemcisi(ayar: DiyanetAyari, secenek: DiyanetSecenekleri): DiyanetIstemcisi {
  const fetchFn = secenek.fetchFn ?? fetch
  const taban = secenek.taban ?? TABAN
  let belirtec: { deger: string; bitis: number } | null = null
  let sayacGunu = ''
  let sayac = 0

  function sayaciGuncelle(): void {
    const gun = secenek.gun(secenek.simdi())
    if (gun !== sayacGunu) {
      sayacGunu = gun
      sayac = 0
    }
  }

  async function giris(): Promise<string> {
    const yanit = await fetchFn(`${taban}/Auth/Login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: ayar.email, password: ayar.password }),
      signal: AbortSignal.timeout(ZAMAN_ASIMI_MS),
      cache: 'no-store',
    })
    if (!yanit.ok) throw new Error(`Diyanet girişi ${yanit.status} döndürdü`)
    const deger = nesne(nesne(await yanit.json())?.data)?.accessToken
    if (typeof deger !== 'string' || deger === '') throw new Error('Diyanet girişi belirteç döndürmedi')
    belirtec = { deger, bitis: secenek.simdi().getTime() + BELIRTEC_OMRU_MS }
    return deger
  }

  async function gecerliBelirtec(): Promise<string> {
    return belirtec && belirtec.bitis > secenek.simdi().getTime() ? belirtec.deger : giris()
  }

  async function aylikIstegi(sehirKimligi: number, deger: string): Promise<Response> {
    sayaciGuncelle()
    if (sayac >= GUNLUK_DIYANET_ISTEK) throw new DiyanetSinirHatasi()
    sayac += 1
    return fetchFn(`${taban}/api/PrayerTime/Monthly/${encodeURIComponent(String(sehirKimligi))}`, {
      headers: { Authorization: `Bearer ${deger}` },
      signal: AbortSignal.timeout(ZAMAN_ASIMI_MS),
      cache: 'no-store',
    })
  }

  return {
    async aylik(sehirKimligi) {
      let yanit = await aylikIstegi(sehirKimligi, await gecerliBelirtec())
      if (yanit.status === 401) {
        belirtec = null
        yanit = await aylikIstegi(sehirKimligi, await giris())
      }
      if (!yanit.ok) throw new Error(`Diyanet ${yanit.status} döndürdü`)
      return diyanetEsle(await yanit.json())
    },
    kalanIstek() {
      sayaciGuncelle()
      return Math.max(0, GUNLUK_DIYANET_ISTEK - sayac)
    },
  }
}
