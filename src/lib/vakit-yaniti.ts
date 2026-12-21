// `/api/vakitler` yanıtını sayfanın kullandığı `PublicVakitGunu` listesine çevirir (istemciden de çağrılır; zod yok, paket küçük kalsın).
// Beklenen biçim (docs/08): { yer, kaynak, bugun: { tarih, imsak…yatsi }, yarin: {…} }. Biçim bozuksa null döner.
import type { PublicVakitGunu } from './public-dto'
import { VAKIT_ADLARI } from './vakit-hesabi'

const SAAT = /^([01]\d|2[0-3]):[0-5]\d$/
const GUN = /^\d{4}-\d{2}-\d{2}$/

type Kayit = Record<string, unknown>

function nesne(deger: unknown): Kayit | null {
  return deger !== null && typeof deger === 'object' && !Array.isArray(deger) ? (deger as Kayit) : null
}

function gunuCevir(ham: unknown, yer: string, source: 'diyanet' | 'aladhan'): PublicVakitGunu | null {
  const gun = nesne(ham)
  if (!gun || typeof gun.tarih !== 'string' || !GUN.test(gun.tarih)) return null
  const saatler: Partial<Record<(typeof VAKIT_ADLARI)[number], string>> = {}
  for (const ad of VAKIT_ADLARI) {
    const saat = gun[ad]
    if (typeof saat !== 'string' || !SAAT.test(saat)) return null
    saatler[ad] = saat
  }
  return { place: yer, date: gun.tarih, source, times: saatler as PublicVakitGunu['times'] }
}

export function vakitYanitiniCevir(govde: unknown, yer: string): PublicVakitGunu[] | null {
  const kok = nesne(govde)
  if (!kok || kok.yer !== yer || (kok.kaynak !== 'diyanet' && kok.kaynak !== 'aladhan')) return null
  const bugun = gunuCevir(kok.bugun, yer, kok.kaynak)
  const yarin = gunuCevir(kok.yarin, yer, kok.kaynak)
  return bugun && yarin ? [bugun, yarin] : null
}
