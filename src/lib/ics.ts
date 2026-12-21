// Takvim (.ics) üretimi: RFC 5545, saf ve bağımlılıksız (docs/08-entegrasyonlar.md → "7. Takvim"). Sunucu tarafında `/api/takvim/*` kullanır.
// "Şimdi" (`DTSTAMP`, hafta penceresi) çağıranın verdiği andır (`now.ts`); ortam değeri (alan adı) `siteUrl` olarak gelir.
//
// KONUM GİZLİLİĞİ: `LOCATION` yalnızca `placeLabel` çıktısıdır ("Medrese adı · İlçe" ya da dersin `placeText`'i). Açık adres ve koordinat
// girdi türlerinde yoktur; `GEO` özelliği asla yazılmaz (docs/00 → karar 13).
//
// Zamanlar UTC (`...Z`) yazılır: Türkiye UTC+3 sabit, yaz saati yok (`tarih.ts → istanbulAni`), bu yüzden `VTIMEZONE` gerekmez.
import { GUN_ANAHTARLARI, haftaAraligi, oturumlar, donemlikProgramlar, saatiCoz, type GunAnahtari, type Oturum } from './ders-takvimi'
import type { Dil } from './dil-kodlari'
import type { PublicDers } from './public-dto'
import { gunEkle, gunKismi, haftaninGunu, istanbulAni } from './tarih'
import { placeLabel } from './yer'

export const TAKVIM_ADI = 'Niyazi Mısri Kültür Vakfı · Ders Programı'
// PRODID yalnızca ASCII (eski istemcilerle uyum).
export const PRODID = '-//Niyazi Misri Kultur Vakfi//Ders Programi//TR'
/** Saatli oturumun süresi (dakika); derste süre alanı yoktur. */
export const VARSAYILAN_SURE_DK = 90

const BYDAY: Record<GunAnahtari, string> = { pzt: 'MO', sal: 'TU', car: 'WE', per: 'TH', cum: 'FR', cmt: 'SA', paz: 'SU' }
// `getUTCDay()` (0 = pazar) → RRULE gün kodu: `BYDAY`, `DTSTART`'ın UTC günüyle aynı olmalı (İstanbul 00.00–02.59 UTC'de önceki güne düşer).
const BYDAY_UTC = ['SU', 'MO', 'TU', 'WE', 'TH', 'FR', 'SA'] as const
// `getUTCDay()` (0 = pazar) → gün anahtarı (`ders-takvimi.ts`'teki ile aynı sıra).
const HAFTA_GUNU_ANAHTARI: readonly GunAnahtari[] = ['paz', 'pzt', 'sal', 'car', 'per', 'cum', 'cmt']

// --- Düşük düzey: kaçış, katlama, zaman biçimleri ------------------------------------------------------------------------------

/** TEXT değer kaçışı (RFC 5545 §3.3.11): `\` `;` `,` ve satır sonu → `\n`. Denetim karakterleri atılır. */
export function metinKacis(metin: string): string {
  return metin
    .replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f]/g, '')
    .replace(/\\/g, '\\\\')
    .replace(/;/g, '\\;')
    .replace(/,/g, '\\,')
    .replace(/\r\n|\r|\n/g, '\\n')
}

function oktet(kod: number): number {
  return kod < 0x80 ? 1 : kod < 0x800 ? 2 : kod < 0x10000 ? 3 : 4
}

/**
 * İçerik satırı katlama (RFC 5545 §3.1): fiziksel satır en çok 75 oktet (CRLF hariç). Devam satırı tek boşlukla başlar (boşluk da sayılır).
 * UTF-8 çok baytlı karakter (ş, ğ, İ, Arapça, emoji) hiçbir zaman bölünmez: karakter karakter (kod noktası) ilerlenir.
 */
export function satirKatla(satir: string): string {
  let sonuc = ''
  let mevcut = ''
  let sayi = 0
  for (const harf of satir) {
    const b = oktet(harf.codePointAt(0) ?? 0)
    if (sayi + b > 75) {
      sonuc += `${mevcut}\r\n`
      mevcut = ' '
      sayi = 1
    }
    mevcut += harf
    sayi += b
  }
  return sonuc + mevcut
}

/** `2026-10-29T16:30:00.000Z` → `20261029T163000Z`. */
export function utcBicimi(an: Date): string {
  return an.toISOString().replace(/[-:]/g, '').replace(/\.\d{3}/, '')
}

/** `2026-10-29` → `20261029`. */
function gunBicimi(gun: string): string {
  return gunKismi(gun).replace(/-/g, '')
}

// --- Olay modeli ---------------------------------------------------------------------------------------------------------------

/** Saatli (`an`) ya da tüm gün (`gun`, İstanbul günü `YYYY-MM-DD`) zaman. */
export type Zaman = { tur: 'an'; an: Date } | { tur: 'gun'; gun: string }

export type IcsOlay = {
  uid: string
  ozet: string
  baslangic: Zaman
  bitis: Zaman
  /** Haftalık kural; `haric` = `EXDATE` günleri (başlangıçla aynı türde). */
  tekrar: { byday: string; haric: Zaman[] } | null
  yer: string | null
  aciklama: string | null
  url: string
}

export type IcsSecenek = {
  dil: Dil
  /** Site adresi (`config.ts → siteUrl()`); alan adı `UID`'e, tam adres `URL`/`DESCRIPTION`'a girer. */
  siteUrl: string
  /** "Şimdi" (`now()`): `DTSTAMP` ve haftalık dersin ilk günü için. */
  an: Date
  /** `programs.panel.bookPrefix` ("Okunan eser: {book}"); arayüz metni koda yazılmaz, çağıran verir. */
  kitapSablonu: string
}

/** `programs.panel.bookPrefix` şablonuna eseri yerleştirir. */
function kitapMetni(sablon: string, kitap: string): string {
  // Fonksiyon yerine koyucu: eser adındaki `  return sablon.replace('{book}', kitap)` gibi kalıplar yorumlanmasın.
  return sablon.replace('{book}', () => kitap)
}

function alanAdi(siteUrl: string): string {
  try {
    return new URL(siteUrl).hostname
  } catch {
    return 'localhost'
  }
}

function panelAdresi(ders: PublicDers, secenek: IcsSecenek): string {
  return `${secenek.siteUrl}/${secenek.dil}/programlar?ders=${encodeURIComponent(ders.slug)}`
}

function uid(ders: PublicDers, parca: string, secenek: IcsSecenek): string {
  return `${ders.id}-${parca}@${alanAdi(secenek.siteUrl)}`
}

function zamanOlustur(gun: string, saat: string | null): { baslangic: Zaman; bitis: Zaman } {
  if (!saat) return { baslangic: { tur: 'gun', gun }, bitis: { tur: 'gun', gun: gunEkle(gun, 1) } }
  const bas = istanbulAni(gun, saat.replace('.', ':'))
  return { baslangic: { tur: 'an', an: bas }, bitis: { tur: 'an', an: new Date(bas.getTime() + VARSAYILAN_SURE_DK * 60_000) } }
}

function aciklamaOlustur(ders: PublicDers, secenek: IcsSecenek, not: string | null): string {
  const satirlar: string[] = []
  // Dönemlik programda saat/süre metni ("Hafta sonları · 12 hafta") açıklamaya girer (tüm gün etkinliğinde saat yoktur).
  if (ders.period === 'donemlik') {
    const zaman = [ders.timeText?.text, ders.durationText?.text].map((p) => p?.trim()).filter((p): p is string => Boolean(p))
    if (zaman.length > 0) satirlar.push(zaman.join(' · '))
  }
  const kitap = ders.book?.text.trim()
  if (kitap) satirlar.push(kitapMetni(secenek.kitapSablonu, kitap))
  // İstisna notu ("29 Ekim yerine") başlığa değil yalnızca açıklamaya girer.
  if (not?.trim()) satirlar.push(not.trim())
  satirlar.push(panelAdresi(ders, secenek))
  return satirlar.join('\n')
}

/** Tek oturum → tek etkinlik (tekrarsız): `ders-<slug>.ics`, aylık ders, dönemlik program, taşınan oturum. */
export function oturumOlayi(oturum: Oturum<PublicDers>, secenek: IcsSecenek): IcsOlay {
  const ders = oturum.ders
  return {
    uid: uid(ders, gunBicimi(oturum.gun), secenek),
    ozet: ders.title.text,
    ...zamanOlustur(oturum.gun, oturum.saat),
    tekrar: null,
    yer: placeLabel(ders),
    aciklama: aciklamaOlustur(ders, secenek, oturum.degisiklikNotu?.text ?? null),
    url: panelAdresi(ders, secenek),
  }
}

function kuralGunuMu(ders: PublicDers, gun: string): boolean {
  return ders.period === 'haftalik' && HAFTA_GUNU_ANAHTARI[haftaninGunu(gun)] === ders.day
}

/**
 * Bir dersin takvimdeki tüm etkinlikleri (`tumu.ics`, `medrese-<slug>.ics`).
 *
 * Pencere: bu haftanın pazartesisi ve sonrası. Geçmişe taşan hiçbir şey yazılmaz; haftalık dersin `DTSTART`'ı da bu haftanın kural günüdür
 * (dersin gerçek başlangıç tarihi bilinmez; ilk günü geriye çekmek takvimleri geçmiş etkinliklerle doldururdu).
 *  - Haftalık: tek `VEVENT` + `RRULE:FREQ=WEEKLY;BYDAY=..`. İptal ve taşınan ASIL gün (ve taşınanın düştüğü kural günü) `EXDATE`; taşınan oturum
 *    kendi `UID`'iyle ayrı `VEVENT`.
 *  - Aylık: tek etkinlik (taşınmışsa yeni gününde, iptalse hiç).
 *  - Dönemlik: bitmemişse başlangıç gününde tüm gün etkinliği.
 */
export function dersOlaylari(ders: PublicDers, secenek: IcsSecenek): IcsOlay[] {
  const hafta = haftaAraligi(secenek.an)

  if (ders.period === 'donemlik') {
    const o = donemlikProgramlar([ders], secenek.an)[0]
    return o ? [oturumOlayi(o, secenek)] : []
  }

  if (ders.period === 'aylik') {
    if (!ders.date) return []
    const gunler = [gunKismi(ders.date), ...ders.exceptions.flatMap((i) => (i.status === 'moved' && i.newDate ? [gunKismi(i.newDate)] : []))].sort()
    const ilk = gunler[0] as string
    const son = gunler[gunler.length - 1] as string
    return oturumlar([ders], ilk, son)
      .filter((o) => o.gun >= hafta.baslangic)
      .map((o) => oturumOlayi(o, secenek))
  }

  if (ders.period !== 'haftalik') return []
  const anahtar = GUN_ANAHTARLARI.find((g) => g === ders.day)
  if (!anahtar) return []

  const saat = saatiCoz(ders.time)
  const ilkGun = hafta.gunler[GUN_ANAHTARLARI.indexOf(anahtar)] as string
  const zaman = (gun: string): Zaman => (saat ? { tur: 'an', an: istanbulAni(gun, saat.replace('.', ':')) } : { tur: 'gun', gun })

  const haric = new Set<string>()
  // Aynı yeni güne taşınan birden çok istisna tek oturum verir (ders-takvimi.ts: bir ders bir günde en fazla bir oturum); UID çiftlenmesin.
  const tasinanlar = new Map<string, IcsOlay>()
  for (const i of ders.exceptions) {
    const eski = gunKismi(i.date)
    // Kural günü olmayan gün için girilmiş istisna yok sayılır (ders-takvimi.ts ile aynı kural).
    if (!kuralGunuMu(ders, eski)) continue
    if (i.status === 'cancelled') {
      if (eski >= ilkGun) haric.add(eski)
    } else if (i.newDate) {
      if (eski >= ilkGun) haric.add(eski)
      const yeni = gunKismi(i.newDate)
      // Taşınan oturum, düştüğü kural gününün yerine geçer: o günkü tekrar da dışarıda kalır.
      if (kuralGunuMu(ders, yeni) && yeni >= ilkGun) haric.add(yeni)
      if (yeni >= hafta.baslangic) {
        const o = oturumlar([ders], yeni, yeni)[0]
        if (o) tasinanlar.set(yeni, oturumOlayi(o, secenek))
      }
    }
  }

  const tekrarli: IcsOlay = {
    uid: uid(ders, 'haftalik', secenek),
    ozet: ders.title.text,
    baslangic: zaman(ilkGun),
    bitis: zamanOlustur(ilkGun, saat).bitis,
    tekrar: { byday: saat ? (BYDAY_UTC[istanbulAni(ilkGun, saat.replace('.', ':')).getUTCDay()] ?? BYDAY[anahtar]) : BYDAY[anahtar], haric: [...haric].sort().map(zaman) },
    yer: placeLabel(ders),
    aciklama: aciklamaOlustur(ders, secenek, null),
    url: panelAdresi(ders, secenek),
  }
  return [tekrarli, ...tasinanlar.values()]
}

// --- Serileştirme --------------------------------------------------------------------------------------------------------------

function zamanSatiri(ad: string, z: Zaman): string {
  return z.tur === 'an' ? `${ad}:${utcBicimi(z.an)}` : `${ad};VALUE=DATE:${gunBicimi(z.gun)}`
}

function zamanDegeri(z: Zaman): string {
  return z.tur === 'an' ? utcBicimi(z.an) : gunBicimi(z.gun)
}

function olaySatirlari(olay: IcsOlay, damga: string): string[] {
  const satirlar = ['BEGIN:VEVENT', `UID:${olay.uid}`, `DTSTAMP:${damga}`, zamanSatiri('DTSTART', olay.baslangic), zamanSatiri('DTEND', olay.bitis)]
  if (olay.tekrar) {
    satirlar.push(`RRULE:FREQ=WEEKLY;BYDAY=${olay.tekrar.byday}`)
    const ilk = olay.tekrar.haric[0]
    if (ilk) satirlar.push(`${ilk.tur === 'an' ? 'EXDATE' : 'EXDATE;VALUE=DATE'}:${olay.tekrar.haric.map(zamanDegeri).join(',')}`)
  }
  satirlar.push(`SUMMARY:${metinKacis(olay.ozet)}`)
  if (olay.yer) satirlar.push(`LOCATION:${metinKacis(olay.yer)}`)
  if (olay.aciklama) satirlar.push(`DESCRIPTION:${metinKacis(olay.aciklama)}`)
  satirlar.push(`URL:${olay.url}`, 'END:VEVENT')
  return satirlar
}

/** VCALENDAR gövdesi: CRLF satır sonu, her satır 75 oktete katlanmış, sonunda CRLF. */
export function takvimMetni(olaylar: readonly IcsOlay[], an: Date, ad: string = TAKVIM_ADI): string {
  const damga = utcBicimi(an)
  const satirlar = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    `PRODID:${PRODID}`,
    'CALSCALE:GREGORIAN',
    'METHOD:PUBLISH',
    `X-WR-CALNAME:${metinKacis(ad)}`,
    // Abone takvimlerin yenilenme sıklığı (RFC 7986 + eski X- karşılığı).
    'REFRESH-INTERVAL;VALUE=DURATION:PT12H',
    'X-PUBLISHED-TTL:PT12H',
    ...olaylar.flatMap((o) => olaySatirlari(o, damga)),
    'END:VCALENDAR',
  ]
  return `${satirlar.map(satirKatla).join('\r\n')}\r\n`
}
