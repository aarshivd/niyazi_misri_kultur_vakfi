// Konum hesapları (docs/08-entegrasyonlar.md → "3. Bana en yakın"). Saf fonksiyonlar; veri okumaz, günlüğe yazmaz.

export type Nokta = { lat: number; lng: number }

const DUNYA_YARICAPI_KM = 6371.0088
const radyan = (derece: number) => (derece * Math.PI) / 180

// İki nokta arasındaki büyük daire mesafesi (kilometre, ondalıklı).
export function haversineKm(a: Nokta, b: Nokta): number {
  const dLat = radyan(b.lat - a.lat)
  const dLng = radyan(b.lng - a.lng)
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(radyan(a.lat)) * Math.cos(radyan(b.lat)) * Math.sin(dLng / 2) ** 2
  // Kayan nokta hatası h'yi 1'in azıcık üstüne taşıyabilir (karşıt noktalar).
  return 2 * DUNYA_YARICAPI_KM * Math.asin(Math.min(1, Math.sqrt(h)))
}

// Arayüze giden değer: tam sayı; 1 km'den yakınsa 0 ("1 km'den yakın").
export function kmYuvarla(km: number): number {
  return km < 1 ? 0 : Math.round(km)
}

// Türkiye'yi kaba saran kutu: ziyaretçi konumu bunun dışındaysa istek reddedilir (docs/08 §3).
export const TURKIYE_KUTUSU = { enAz: { lat: 35.5, lng: 25.5 }, enFazla: { lat: 42.5, lng: 45.0 } } as const

export function kutudaMi(n: Nokta): boolean {
  const { enAz, enFazla } = TURKIYE_KUTUSU
  return Number.isFinite(n.lat) && Number.isFinite(n.lng) && n.lat >= enAz.lat && n.lat <= enFazla.lat && n.lng >= enAz.lng && n.lng <= enFazla.lng
}
