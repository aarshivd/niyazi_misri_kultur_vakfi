// Duyuru tarih metinleri: `YYYY-MM-DD` İstanbul günü → "26 Ekim" (kart) ve "24 Ekim 2026" (sabitlenmiş duyuru, ayrıntı başlığı).
import type { Dil } from '@/lib/diller'
import { formatDate, tarihParcalari } from '@/lib/intl'

/** İstanbul gününün öğlen anı: hangi saat dilimiyle biçimlenirse biçimlensin aynı takvim gününe düşer. */
export function gunTarihi(gun: string): Date {
  return new Date(`${gun}T12:00:00Z`)
}

export function kisaTarih(gun: string, dil: Dil): string {
  return formatDate(gunTarihi(gun), dil, 'kisa')
}

export function tamTarih(gun: string, dil: Dil): string {
  const p = tarihParcalari(gunTarihi(gun), dil)
  return `${p.gun} ${p.ay} ${p.yil}`
}

/** Arşiv ayı: `2026-10` → "Ekim 2026". */
export function arsivAyiMetni(ay: string, dil: Dil): string {
  const p = tarihParcalari(gunTarihi(`${ay}-15`), dil)
  return `${p.ay} ${p.yil}`
}

/** Yaklaşan etkinlik rozeti: gün ve ay adı. */
export function rozetParcalari(gun: string, dil: Dil): { gun: string; ay: string } {
  const p = tarihParcalari(gunTarihi(gun), dil)
  return { gun: p.gun, ay: p.ay }
}
