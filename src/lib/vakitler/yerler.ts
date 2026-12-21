// Namaz vakti yerlerinin hesap koordinatları ve Diyanet yer kimlikleri (docs/08 → "Namaz vakitleri"). YALNIZCA sunucudan içe aktarılır:
// koordinatlar kamuya açık ilçe merkezleridir (medrese konumu değil) ama istemci paketine de girmesin (`pnpm denetle:konum`).
import { VAKIT_YERLERI, type VakitYeri } from '../ilceler'

export type VakitKonumu = {
  lat: number
  lng: number
  /**
   * Diyanet `Place/Cities/{stateId}` listesindeki ilçe kimliği. Hesap açıldıktan sonra bir kez bulunup buraya yazılır; `null` iken o yer yalnızca Aladhan'dan alınır.
   */
  diyanetId: number | null
}

export const VAKIT_KONUMLARI: Readonly<Record<VakitYeri, VakitKonumu>> = {
  merkez: { lat: 38.3554, lng: 38.3335, diyanetId: 9703 },
  akcadag: { lat: 38.3383, lng: 37.9708, diyanetId: 9694 },
  arapgir: { lat: 39.0414, lng: 38.4942, diyanetId: 9695 },
  arguvan: { lat: 38.7814, lng: 38.2639, diyanetId: 9696 },
  darende: { lat: 38.5469, lng: 37.5061, diyanetId: 9697 },
  dogansehir: { lat: 38.0931, lng: 37.8786, diyanetId: 9698 },
  doganyol: { lat: 38.3075, lng: 39.0347, diyanetId: 9699 },
  hekimhan: { lat: 38.8158, lng: 37.93, diyanetId: 9700 },
  kale: { lat: 38.4022, lng: 38.7542, diyanetId: 9701 },
  kuluncak: { lat: 38.88, lng: 37.6736, diyanetId: 9702 },
  puturge: { lat: 38.1964, lng: 38.8714, diyanetId: 9704 },
  yazihan: { lat: 38.5947, lng: 38.1767, diyanetId: 9705 },
}

export type DiyanetYeri = { yer: VakitYeri; diyanetId: number | null }

/** Yerler `VAKIT_YERLERI` sırasındadır; sıra her gün aynıdır (Diyanet isteklerinin hangi yerlere gideceği buna göre belirlenir). */
export function diyanetYerleri(konumlar: Readonly<Record<VakitYeri, VakitKonumu>> = VAKIT_KONUMLARI): DiyanetYeri[] {
  return VAKIT_YERLERI.map((yer) => ({ yer, diyanetId: konumlar[yer].diyanetId }))
}
