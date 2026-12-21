// Kaynak servislerden dönen vakitlerin ortak biçimi (`prayer-times` kaydının saat alanlarıyla aynı adlar).
export type VakitSaatleri = {
  imsak: string
  gunes: string
  ogle: string
  ikindi: string
  aksam: string
  yatsi: string
}

export type GunVakti = { date: string; times: VakitSaatleri }

export type VakitKaynagi = 'diyanet' | 'aladhan'

const SAAT = /^([01]\d|2[0-3]):[0-5]\d$/
const GUN = /^\d{4}-\d{2}-\d{2}$/

/** "6:11", "06:11", "04:54 (+03)" → "06:11"; saat biçiminde değilse null. */
export function saatiTemizle(ham: unknown): string | null {
  if (typeof ham !== 'string') return null
  const eslesme = /^\s*(\d{1,2}):(\d{2})(?!\d)/.exec(ham)
  if (!eslesme) return null
  const saat = `${eslesme[1]!.padStart(2, '0')}:${eslesme[2]}`
  return SAAT.test(saat) ? saat : null
}

export function gunGecerliMi(gun: string): boolean {
  return GUN.test(gun) && !Number.isNaN(new Date(`${gun}T12:00:00Z`).getTime())
}

/** Altı saatin hepsi geçerliyse `GunVakti`, değilse null (bozuk gün tüm ayı düşürmez). */
export function gunVakti(gun: string, ham: Record<keyof VakitSaatleri, unknown>): GunVakti | null {
  if (!gunGecerliMi(gun)) return null
  const imsak = saatiTemizle(ham.imsak)
  const gunes = saatiTemizle(ham.gunes)
  const ogle = saatiTemizle(ham.ogle)
  const ikindi = saatiTemizle(ham.ikindi)
  const aksam = saatiTemizle(ham.aksam)
  const yatsi = saatiTemizle(ham.yatsi)
  if (!imsak || !gunes || !ogle || !ikindi || !aksam || !yatsi) return null
  return { date: gun, times: { imsak, gunes, ogle, ikindi, aksam, yatsi } }
}
