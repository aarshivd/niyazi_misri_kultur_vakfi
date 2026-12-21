// Tarih yardımcıları: tüm tarih hesapları `Europe/Istanbul`'a göre yapılır (docs/02). "Şimdi" `now.ts`'ten gelir.
const ISTANBUL_GUN = new Intl.DateTimeFormat('en-CA', { timeZone: 'Europe/Istanbul', year: 'numeric', month: '2-digit', day: '2-digit' })

// İstanbul gününü `YYYY-MM-DD` olarak verir.
export function istanbulGunu(an: Date): string {
  return ISTANBUL_GUN.format(an)
}

// Gün alanları (`pickerAppearance: 'dayOnly'`) öğlen UTC olarak saklanır; İstanbul'da da aynı takvim gününe düşer.
export function gunDegeri(gun: string): string {
  return `${gun}T12:00:00.000Z`
}

// Gün alanı değerinin İstanbul takvim günü. Düz `YYYY-MM-DD` olduğu gibi döner; saatli değer (panelden öğlen, seed'den İstanbul gece yarısı =
// önceki günün 21.00 UTC'si) İstanbul gününe çevrilir: UTC'de kesmek seed değerinde bir gün geri kayardı.
export function gunKismi(deger: string): string {
  if (/^\d{4}-\d{2}-\d{2}$/.test(deger)) return deger
  const an = new Date(deger)
  return Number.isNaN(an.getTime()) ? deger.slice(0, 10) : istanbulGunu(an)
}

// Gün ekler; öğlen UTC üzerinden gidildiği için gün kayması olmaz (Türkiye UTC+3 sabit, yaz saati yok).
export function gunEkle(gun: string, adet: number): string {
  return new Date(new Date(`${gunKismi(gun)}T12:00:00Z`).getTime() + adet * 24 * 60 * 60 * 1000).toISOString().slice(0, 10)
}

// İki takvim günü arasındaki gün sayısı (`b - a`).
export function gunFarki(a: string, b: string): number {
  return Math.round((new Date(`${gunKismi(b)}T12:00:00Z`).getTime() - new Date(`${gunKismi(a)}T12:00:00Z`).getTime()) / (24 * 60 * 60 * 1000))
}

// 0 = pazar … 6 = cumartesi.
export function haftaninGunu(gun: string): number {
  return new Date(`${gunKismi(gun)}T12:00:00Z`).getUTCDay()
}

// İstanbul duvar saati (gün + `HH:MM`) → an. Türkiye UTC+3 sabittir.
export function istanbulAni(gun: string, saat: string): Date {
  return new Date(`${gunKismi(gun)}T${saat}:00+03:00`)
}
