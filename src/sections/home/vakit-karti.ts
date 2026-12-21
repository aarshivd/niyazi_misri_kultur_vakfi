// Ana sayfa "Ayet, hadis, vecize ve namaz vakitleri" bölümünün saf yardımcıları (docs/04-sayfalar/01-ana-sayfa.md → bölüm 8).
// Sunucudan ve istemciden çağrılabilir; veritabanına ve "şimdi"ye dokunmaz (an dışarıdan verilir).
import { istanbulDakikasi, type SiradakiVakit, type VakitAdi } from '@/lib/vakit-hesabi'

/** "HH:MM" → gün başından beri dakika. */
export function saatDakika(saat: string): number {
  const [s = '0', d = '0'] = saat.split(':')
  return Number(s) * 60 + Number(d)
}

/** Sıradaki vakte kalan tam dakika (İstanbul saatiyle; yarının imsakı dahil). En az 1. */
export function kalanDakika(siradaki: SiradakiVakit, an: Date): number {
  const fark = saatDakika(siradaki.saat) + (siradaki.yarin ? 24 * 60 : 0) - istanbulDakikasi(an)
  return Math.max(1, fark)
}

export type KalanSure = {
  /** `prayer.*` altındaki ileti anahtarı. */
  anahtar: 'remaining' | 'remainingMinutes' | 'remainingImsak' | 'remainingImsakMinutes' | 'remainingSunrise' | 'remainingSunriseMinutes'
  vakit: VakitAdi
  hours: number
  minutes: number
}

/**
 * "Akşam namazına 1 sa 12 dk kaldı" metninin anahtarı ve değişkenleri. İmsak ve Güneş kendi iletilerini kullanır;
 * diğer vakitlerde bir saatten az kaldıysa yalnızca dakika iletisi seçilir.
 */
export function kalanSure(siradaki: SiradakiVakit, an: Date): KalanSure {
  const toplam = kalanDakika(siradaki, an)
  const hours = Math.floor(toplam / 60)
  const minutes = toplam % 60
  const vakit = siradaki.ad
  if (vakit === 'imsak') return { anahtar: hours === 0 ? 'remainingImsakMinutes' : 'remainingImsak', vakit, hours, minutes }
  if (vakit === 'gunes') return { anahtar: hours === 0 ? 'remainingSunriseMinutes' : 'remainingSunrise', vakit, hours, minutes }
  return { anahtar: hours === 0 ? 'remainingMinutes' : 'remaining', vakit, hours, minutes }
}

/** Gün alanı (`YYYY-MM-DD`) → öğlen UTC (İstanbul'da da aynı takvim günü): tarih biçimleyicisine verilir. */
export function gunOgleni(gun: string): Date {
  return new Date(`${gun}T12:00:00Z`)
}

/**
 * Kaynak satırını tasarımdaki gibi ikiye böler: koyu başlık + kalan metin (`<b>Tâhâ Sûresi</b>, 114. âyet`).
 * Ayırıcı bulunamazsa tamamı koyu başlık olur.
 */
export function kaynakBol(kaynak: string, ayirac: ',' | '·'): { baslik: string; kalan: string } {
  const i = ayirac === ',' ? kaynak.search(/[,،]/) : kaynak.indexOf(ayirac)
  if (i <= 0) return { baslik: kaynak.trim(), kalan: '' }
  return { baslik: kaynak.slice(0, i).trim(), kalan: ayirac === ',' ? kaynak.slice(i) : ` ${kaynak.slice(i)}` }
}
