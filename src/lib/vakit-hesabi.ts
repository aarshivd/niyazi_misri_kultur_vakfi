// Namaz vakti hesapları: saf ve istemciden de kullanılabilir (veritabanına dokunmaz). "Şimdi" çağıranın verdiği andır (`now.ts`).
// Tüm hesaplar `Europe/Istanbul` saatindedir. Sıradaki vakit istemcide `useEffect` sonrası hesaplanır (hidrasyon uyuşmazlığı olmasın).
import { istanbulGunu } from './tarih'
import type { PublicVakitGunu } from './public-dto'

export const VAKIT_ADLARI = ['imsak', 'gunes', 'ogle', 'ikindi', 'aksam', 'yatsi'] as const
export type VakitAdi = (typeof VAKIT_ADLARI)[number]

export type SiradakiVakit = { ad: VakitAdi; saat: string; yarin: boolean }

const ISTANBUL_SAAT = new Intl.DateTimeFormat('en-GB', { timeZone: 'Europe/Istanbul', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' })

function dakika(saat: string): number {
  const [s = '0', d = '0'] = saat.split(':')
  return Number(s) * 60 + Number(d)
}

/** Verilen anın İstanbul'daki gün başından beri dakikası. */
export function istanbulDakikasi(an: Date): number {
  return dakika(ISTANBUL_SAAT.format(an))
}

/** Verilen İstanbul gününün ertesi günü (`YYYY-MM-DD`). Öğlen UTC üzerinden gidilir, gün kayması olmaz. */
export function ertesiGun(gun: string): string {
  return istanbulGunu(new Date(new Date(`${gun}T12:00:00Z`).getTime() + 24 * 60 * 60 * 1000))
}

/** Bugün için verilen vakitler arasından `an`'dan sonraki ilk vakit; gün bittiyse yarının imsakı (varsa). Veri yoksa null. */
export function siradakiVakit(gunler: readonly PublicVakitGunu[], an: Date): SiradakiVakit | null {
  const bugun = istanbulGunu(an)
  const simdi = istanbulDakikasi(an)
  const bugunVeri = gunler.find((g) => g.date === bugun)
  if (bugunVeri) {
    for (const ad of VAKIT_ADLARI) {
      if (dakika(bugunVeri.times[ad]) > simdi) return { ad, saat: bugunVeri.times[ad], yarin: false }
    }
  }
  const yarinVeri = gunler.find((g) => g.date === ertesiGun(bugun))
  return yarinVeri ? { ad: 'imsak', saat: yarinVeri.times.imsak, yarin: true } : null
}
