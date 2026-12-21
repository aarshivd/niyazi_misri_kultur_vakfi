// Medrese panelinin saf türetmeleri (docs/04-sayfalar/05-medreseler.md → "Medrese paneli"): haftalık program (7 satır, bu haftanın istisnaları
// uygulanmış), "Bu medresede" hizmetleri (alan ya da derslerden türetilmiş), aylık ve dönemlik liste, eylem bağlantıları.
// KONUM GİZLİLİĞİ: koordinat/açık adres yok; "Haritada aç" yalnızca sunucu yönlendirmesine (`/api/harita/<slug>`) gider.
import {
  GUN_ANAHTARLARI,
  donemlikProgramlar,
  haftaAraligi,
  oturumlar,
  saatiCoz,
  siradakiOturumlar,
  type GunAnahtari,
} from '@/lib/ders-takvimi'
import { DIZI_SINIRLARI } from '@/lib/icerik-sinirlari'
import { oturumGunAnahtari } from '@/sections/home/ders-verisi'
import { zamanParcalari, type ProgramDersi, type YerelParca } from '@/sections/programlar/program-verisi'
import type { MedreseKarti } from './medrese-verisi'

/** Paneldeki "Aylık ve dönemlik" listesinde gösterilen en çok satır (sabit: liste uzayıp paneli taşırmaz). */
export const AYLIK_DONEMLIK_EN_FAZLA = 6

/** Medresenin dersleri (kısa adla eşleşir). */
export function medreseDersleri(dersler: readonly ProgramDersi[], slug: string): ProgramDersi[] {
  return dersler.filter((d) => d.madrasaSlug === slug)
}

const yerelParca = (m: { text: string; lang: string }): YerelParca => ({ text: m.text, lang: m.lang })

// --- Haftalık program --------------------------------------------------------------------------------------------------------------

export type HaftalikOturum = {
  anahtar: string
  saat: string | null
  baslik: YerelParca
  kitap: YerelParca | null
}

export type HaftalikSatir = { gun: GunAnahtari; oturumlar: HaftalikOturum[] }

/**
 * Pazartesi…Pazar, her zaman 7 satır. Bu haftanın haftalık oturumları (iptal çıkar, taşınan yeni gününde ve saatinde görünür);
 * aylık dersler "Aylık ve dönemlik" bölümüne aittir. Oturumsuz gün: boş dizi ("Ders yok").
 */
export function haftalikSatirlar(dersler: readonly ProgramDersi[], an: Date): HaftalikSatir[] {
  const hafta = haftaAraligi(an)
  const liste = oturumlar(
    dersler.filter((d) => d.period === 'haftalik'),
    hafta.baslangic,
    hafta.bitis,
  )
  return GUN_ANAHTARLARI.map((gun, i) => ({
    gun,
    oturumlar: liste
      .filter((o) => o.gun === hafta.gunler[i])
      .map((o) => ({
        anahtar: `${o.ders.slug}-${o.gun}`,
        saat: o.saat,
        baslik: { text: o.ders.title.text, lang: o.ders.baslikDili },
        kitap: o.ders.kitap ? yerelParca(o.ders.kitap) : null,
      })),
  }))
}

// --- Bu medresede ------------------------------------------------------------------------------------------------------------------

export type HizmetSatiri = { ad: YerelParca; zaman: YerelParca | null }

export type HizmetMetinleri = {
  /** `lessonTypes.label.<tür>`; bilinmeyen türde null (ders başlığı kullanılır). */
  turAdi: (tur: string) => string | null
  /** `days.long.<anahtar>` */
  gunAdi: (gun: GunAnahtari) => string
  /** `madrasas.panel.visitService` ("Sohbet ve ziyaret"). */
  ziyaretAdi: string
}

/**
 * Hizmetler: `services` alanı doluysa o; boşsa medresenin haftalık derslerinden ("Mahalle Dersi · Çarşamba 19.30", tekrarlar atılır)
 * ve sona "Sohbet ve ziyaret · <ziyaret saatleri>" (ziyaret saati yoksa o satır yok).
 */
export function hizmetSatirlari(
  kart: Pick<MedreseKarti, 'hizmetler' | 'iletisim'>,
  medreseninDersleri: readonly ProgramDersi[],
  m: HizmetMetinleri,
): HizmetSatiri[] {
  if (kart.hizmetler.length > 0) {
    return kart.hizmetler.map((h) => ({ ad: yerelParca(h.ad), zaman: h.zaman ? yerelParca(h.zaman) : null }))
  }
  const haftalik = medreseninDersleri
    .filter((d) => d.period === 'haftalik' && d.day !== null && (GUN_ANAHTARLARI as readonly string[]).includes(d.day))
    .sort((a, b) => GUN_ANAHTARLARI.indexOf(a.day as GunAnahtari) - GUN_ANAHTARLARI.indexOf(b.day as GunAnahtari) || (a.time ?? '').localeCompare(b.time ?? ''))
  const gorulen = new Set<string>()
  const satirlar: HizmetSatiri[] = []
  for (const d of haftalik) {
    const tur = m.turAdi(d.type)
    const ad: YerelParca = tur ? { text: tur } : { text: d.title.text, lang: d.baslikDili }
    const saat = saatiCoz(d.time) ?? d.time?.trim() ?? ''
    const zaman = [m.gunAdi(d.day as GunAnahtari), saat].filter(Boolean).join(' ')
    const anahtar = `${ad.text}|${zaman}`
    if (gorulen.has(anahtar)) continue
    gorulen.add(anahtar)
    satirlar.push({ ad, zaman: zaman ? { text: zaman } : null })
  }
  const sinir = DIZI_SINIRLARI['madrasas.services'].enFazla
  const sonuc = satirlar.slice(0, sinir)
  if (kart.iletisim.ziyaret) sonuc.push({ ad: { text: m.ziyaretAdi }, zaman: yerelParca(kart.iletisim.ziyaret) })
  return sonuc
}

// --- Aylık ve dönemlik -------------------------------------------------------------------------------------------------------------

export type AylikOge = {
  anahtar: string
  /** Rozet günü (`YYYY-MM-DD`). */
  gun: string
  baslik: YerelParca
  /** "Pazar · 14.00" (dönemlikte "Hafta sonları · 12 hafta"); her parça kendi diliyle. */
  parcalar: YerelParca[]
}

/**
 * Medresenin yaklaşan aylık dersleri (bugünden itibaren 60 gün) ve bitmemiş dönemlik programları, tarihe göre; en çok
 * `AYLIK_DONEMLIK_EN_FAZLA` satır. Hiç yoksa boş dizi (bölüm çizilmez).
 */
export function aylikDonemlikListe(
  medreseninDersleri: readonly ProgramDersi[],
  an: Date,
  gunAdi: (gun: GunAnahtari) => string,
): AylikOge[] {
  const aylik: AylikOge[] = siradakiOturumlar(medreseninDersleri, an, { donem: 'aylik' }).map((o) => ({
    anahtar: `${o.ders.slug}-${o.gun}`,
    gun: o.gun,
    baslik: { text: o.ders.title.text, lang: o.ders.baslikDili },
    parcalar: [{ text: gunAdi(oturumGunAnahtari(o.gun)) }, ...(o.saat ? [{ text: o.saat }] : [])],
  }))
  const donemlik: AylikOge[] = donemlikProgramlar(medreseninDersleri, an).map((o) => {
    const zaman = zamanParcalari(o.ders)
    return {
      anahtar: `${o.ders.slug}-donemlik`,
      gun: o.gun,
      baslik: { text: o.ders.title.text, lang: o.ders.baslikDili },
      // Tasarım: "Cumartesi · Hafta sonları" (başlangıç günü + zaman metni; süre bilgisi Programlar kartındadır)
      parcalar: [{ text: gunAdi(oturumGunAnahtari(o.gun)) }, ...zaman.slice(0, 1)],
    }
  })
  return [...aylik, ...donemlik].sort((a, b) => a.gun.localeCompare(b.gun)).slice(0, AYLIK_DONEMLIK_EN_FAZLA)
}

// --- Eylemler ----------------------------------------------------------------------------------------------------------------------

export type PanelEylemleri = {
  /** `/api/harita/<slug>`; konum yoksa null (eylem gizli). */
  haritaHref: string | null
  /** WhatsApp eylemi çizilsin mi (medresenin kendi numarası dolu); genel hatta düşülmez. */
  waVar: boolean
  waHref: string | null
  /** Ara eylemi çizilsin mi (medresenin kendi numarası dolu); genel hatta düşülmez. */
  telVar: boolean
  telHref: string | null
}

export function panelEylemleri(kart: Pick<MedreseKarti, 'slug' | 'haritaVar' | 'iletisim'>): PanelEylemleri {
  return {
    haritaHref: kart.haritaVar ? `/api/harita/${encodeURIComponent(kart.slug)}` : null,
    waVar: kart.iletisim.waVar,
    waHref: kart.iletisim.waHref,
    telVar: kart.iletisim.telVar,
    telHref: kart.iletisim.telHref,
  }
}

/** Paylaş metni: "<Medrese adı> · <vakıf adı>" (`meta.siteName`; vakıf adı koda yazılmaz). */
export function paylasimBasligi(medreseAdi: string, siteAdi: string): string {
  return `${medreseAdi} · ${siteAdi}`
}

/** Fotoğraf bölümü: en az 2 fotoğraf varsa çizilir (tek fotoğraf zaten kapakta). */
export function galeriVarMi(fotoSayisi: number): boolean {
  return fotoSayisi >= 2
}

/** İletişim bölümünde gösterilecek satır var mı? (hiçbiri yoksa bölüm çizilmez) */
export function iletisimVarMi(i: Pick<MedreseKarti['iletisim'], 'ad' | 'telefon' | 'ziyaret'>): boolean {
  return i.ad !== '' || i.telefon !== null || i.ziyaret !== null
}
