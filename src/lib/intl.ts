import type { Dil } from './diller'

// docs/07 → ilk tablo ve docs/04-sayfalar/00 → "Tarih ve saat". Tüm hesaplar Europe/Istanbul'dadır
// (sunucu UTC olsa bile). Zazaca için tarayıcıda tarih verisi yok: Türkçe kalıp. Arapçada rakamlar Latin.
export const SAAT_DILIMI = 'Europe/Istanbul'

const YEREL: Record<Dil, string> = {
  tr: 'tr-TR',
  en: 'en-GB',
  ar: 'ar-u-nu-latn',
  ku: 'ku',
  zza: 'tr-TR',
}

export function intlYereli(dil: Dil): string {
  return YEREL[dil]
}

export type TarihBicimi = 'uzun' | 'kisa' | 'rozet'

type TarihParcalari = { gun: string; ay: string; yil: string; haftaGunu: string }

function parcalar(tarih: Date, dil: Dil): TarihParcalari {
  const parcaListesi = new Intl.DateTimeFormat(intlYereli(dil), {
    timeZone: SAAT_DILIMI,
    day: 'numeric',
    month: 'long',
    year: 'numeric',
    weekday: 'long',
  }).formatToParts(tarih)
  const al = (tur: Intl.DateTimeFormatPartTypes) => parcaListesi.find((p) => p.type === tur)?.value ?? ''
  return { gun: al('day'), ay: al('month'), yil: al('year'), haftaGunu: al('weekday') }
}

export function tarihParcalari(tarih: Date, dil: Dil): TarihParcalari {
  return parcalar(tarih, dil)
}

export function gunAdi(tarih: Date, dil: Dil): string {
  return parcalar(tarih, dil).haftaGunu
}

export function ayAdi(tarih: Date, dil: Dil): string {
  return parcalar(tarih, dil).ay
}

// uzun: "27 Ekim 2026, Salı" · kisa: "27 Ekim" · rozet: "27 / Ekim"
export function formatDate(tarih: Date, dil: Dil, bicim: TarihBicimi = 'uzun'): string {
  const { gun, ay, yil, haftaGunu } = parcalar(tarih, dil)
  if (bicim === 'kisa') return `${gun} ${ay}`
  if (bicim === 'rozet') return `${gun} / ${ay}`
  return `${gun} ${ay} ${yil}${dil === 'ar' ? '، ' : ', '}${haftaGunu}`
}

// Saat dilden bağımsızdır: her dilde Latin rakam, 24 saat.
function saatParcalari(tarih: Date): { saat: string; dakika: string } {
  const parcaListesi = new Intl.DateTimeFormat('en-GB', {
    timeZone: SAAT_DILIMI,
    hour: '2-digit',
    minute: '2-digit',
    hourCycle: 'h23',
  }).formatToParts(tarih)
  const al = (tur: Intl.DateTimeFormatPartTypes) => parcaListesi.find((p) => p.type === tur)?.value ?? ''
  return { saat: al('hour'), dakika: al('minute') }
}

// Derslerde "19.30" (nokta)
export function dersSaati(tarih: Date): string {
  const { saat, dakika } = saatParcalari(tarih)
  return `${saat}.${dakika}`
}

// Namaz vakitlerinde "17:40" (iki nokta)
export function vakitSaati(tarih: Date): string {
  const { saat, dakika } = saatParcalari(tarih)
  return `${saat}:${dakika}`
}
