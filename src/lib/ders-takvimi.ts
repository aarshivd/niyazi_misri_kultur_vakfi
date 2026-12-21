// Ders oturumları: tek kaynak (docs/04-sayfalar/04-programlar.md → "Oturum hesabı"). Saf ve istemciden de kullanılabilir; "şimdi" çağıranın
// verdiği andır (`now.ts`). Tüm hesaplar `Europe/Istanbul` takvim gününe göredir (UTC+3 sabit).
import { gunEkle, gunKismi, haftaninGunu, istanbulAni, istanbulGunu } from './tarih'

export const GUN_ANAHTARLARI = ['pzt', 'sal', 'car', 'per', 'cum', 'cmt', 'paz'] as const
export type GunAnahtari = (typeof GUN_ANAHTARLARI)[number]

// `getUTCDay()` (0 = pazar) → gün anahtarı.
const HAFTA_GUNU_ANAHTARI: readonly GunAnahtari[] = ['paz', 'pzt', 'sal', 'car', 'per', 'cum', 'cmt']

type YerelMetin = { text: string; lang: string }

export type DersIstisnasi = {
  date: string
  status: 'cancelled' | 'moved'
  newDate: string | null
  newTime: string | null
  note: YerelMetin | null
}

// Hesabın ihtiyaç duyduğu alanlar; `PublicDers` bunu karşılar (genel tür: çağıranın ders türü korunur).
export type DersGirdisi = {
  title: { text: string }
  type: string
  period: string
  day: string | null
  time: string | null
  date: string | null
  startDate: string | null
  endDate: string | null
  exceptions: readonly DersIstisnasi[]
}

export type Oturum<D extends DersGirdisi = DersGirdisi> = {
  ders: D
  /** İstanbul günü `YYYY-MM-DD`. */
  gun: string
  /** `HH.MM` (ders biçimi); dönemlik programda ve saati okunamayan derste null. */
  saat: string | null
  /** Oturumun anı; saat yoksa o günün 23.59'u (geçmiş elemesi için). */
  baslangic: Date
  /** İstisna notu ("29 Ekim yerine"): yalnızca ders panelinin Tarih satırında gösterilir. */
  degisiklikNotu: YerelMetin | null
}

export type Donem = 'haftalik' | 'aylik' | 'donemlik'

export type HaftaAraligi = { baslangic: string; bitis: string; gunler: string[] }

/** Anın İstanbul haftası: pazartesi 00.00 – pazar 23.59. */
export function haftaAraligi(an: Date): HaftaAraligi {
  const bugun = istanbulGunu(an)
  const baslangic = gunEkle(bugun, -((haftaninGunu(bugun) + 6) % 7))
  const gunler = Array.from({ length: 7 }, (_, i) => gunEkle(baslangic, i))
  return { baslangic, bitis: gunler[6] ?? baslangic, gunler }
}

/** `19.30` veya `19:30` → `HH.MM`; okunamıyorsa null. */
export function saatiCoz(deger: string | null | undefined): string | null {
  const m = /^(\d{1,2})[.:](\d{2})$/.exec((deger ?? '').trim())
  if (!m) return null
  if (Number(m[1]) > 23 || Number(m[2]) > 59) return null
  return `${String(Number(m[1])).padStart(2, '0')}.${m[2]}`
}

const kolacilayici = new Intl.Collator('tr')

// Sıralama: tarih → saat → başlık.
function sirala<D extends DersGirdisi>(liste: Oturum<D>[]): Oturum<D>[] {
  return liste.sort(
    (a, b) =>
      a.gun.localeCompare(b.gun) ||
      (a.saat ?? '').localeCompare(b.saat ?? '') ||
      kolacilayici.compare(a.ders.title.text, b.ders.title.text),
  )
}

function oturumKur<D extends DersGirdisi>(ders: D, gun: string, saat: string | null, not: YerelMetin | null): Oturum<D> {
  return { ders, gun, saat, baslangic: istanbulAni(gun, saat ? saat.replace('.', ':') : '23:59'), degisiklikNotu: not }
}

// Dersin taşınmamış (kural gereği) oturum günleri aralıkta.
function kuralGunleri(ders: DersGirdisi, baslangic: string, bitis: string): string[] {
  if (ders.period === 'aylik' && ders.date) {
    const gun = gunKismi(ders.date)
    return gun >= baslangic && gun <= bitis ? [gun] : []
  }
  if (ders.period === 'haftalik' && ders.day) {
    const gunler: string[] = []
    for (let gun = baslangic; gun <= bitis; gun = gunEkle(gun, 1)) {
      if (HAFTA_GUNU_ANAHTARI[haftaninGunu(gun)] === ders.day) gunler.push(gun)
    }
    return gunler
  }
  return []
}

// Bu gün dersin gerçek bir oturum günü mü? (Gerçek olmayan gün için girilmiş istisna yok sayılır.)
function kuralGunuMu(ders: DersGirdisi, gun: string): boolean {
  if (ders.period === 'aylik') return ders.date !== null && gunKismi(ders.date) === gun
  return ders.period === 'haftalik' && HAFTA_GUNU_ANAHTARI[haftaninGunu(gun)] === ders.day
}

/**
 * Aralıktaki (dahil, `YYYY-MM-DD`) haftalık ve aylık oturumlar; istisnalar uygulanmış: iptal çıkar, taşınan oturum yeni gününde görünür
 * (başka haftaya geçebilir). Geçmiş oturumlar elenmez (haftalık takvimin parçasıdır). Dönemlik programlar oturum üretmez.
 */
export function oturumlar<D extends DersGirdisi>(dersler: readonly D[], baslangic: string, bitis: string): Oturum<D>[] {
  const sonuc: Oturum<D>[] = []
  for (const ders of dersler) {
    // Bir ders bir günde en fazla bir oturum verir: taşınan oturum aynı güne düşen kural oturumunun yerine geçer (yeni saati ve notuyla).
    const gunluk = new Map<string, Oturum<D>>()
    const saat = saatiCoz(ders.time)
    const istisnalar = new Map(ders.exceptions.map((i) => [gunKismi(i.date), i] as const))

    for (const gun of kuralGunleri(ders, baslangic, bitis)) {
      // İptal olan da, taşınan da kendi gününde görünmez; taşınan aşağıda yeni gününde eklenir (yeni günü olmayan "taşındı" yok sayılır).
      const istisna = istisnalar.get(gun)
      if (istisna?.status === 'cancelled' || (istisna?.status === 'moved' && istisna.newDate)) continue
      gunluk.set(gun, oturumKur(ders, gun, saat, null))
    }
    for (const [eskiGun, istisna] of istisnalar) {
      if (istisna.status !== 'moved' || !istisna.newDate || !kuralGunuMu(ders, eskiGun)) continue
      const yeniGun = gunKismi(istisna.newDate)
      if (yeniGun < baslangic || yeniGun > bitis) continue
      gunluk.set(yeniGun, oturumKur(ders, yeniGun, saatiCoz(istisna.newTime) ?? saat, istisna.note))
    }
    sonuc.push(...gunluk.values())
  }
  return sirala(sonuc)
}

/** Haftalık takvim: anın haftasındaki tüm oturumlar (geçmiş dahil). */
export function haftaninOturumlari<D extends DersGirdisi>(dersler: readonly D[], an: Date): Oturum<D>[] {
  const { baslangic, bitis } = haftaAraligi(an)
  return oturumlar(dersler, baslangic, bitis)
}

/** Bitmemiş dönemlik programlar (bitiş tarihi yoksa sürüyor sayılır), başlangıç tarihine göre. */
export function donemlikProgramlar<D extends DersGirdisi>(dersler: readonly D[], an: Date): Oturum<D>[] {
  const bugun = istanbulGunu(an)
  const sonuc: Oturum<D>[] = []
  for (const ders of dersler) {
    if (ders.period !== 'donemlik' || !ders.startDate) continue
    if (ders.endDate && gunKismi(ders.endDate) < bugun) continue
    sonuc.push(oturumKur(ders, gunKismi(ders.startDate), null, null))
  }
  return sirala(sonuc)
}

/** Aylık derslerin "sıradaki" penceresi (Programlar: bugünden itibaren 60 gün). */
export const AYLIK_PENCERE_GUN = 60

export type SiradakiSecenekleri = { donem?: Donem; tur?: string; adet?: number }

/**
 * "Sıradaki" listeleri (ana sayfa, Medreseler "Bu hafta", Sayfalar ders listesi bloğu): geçmiş saatler elenir. Haftalıkta bu haftanın,
 * aylıkta bugünden itibaren 60 günün oturumları, dönemlikte bitmemiş programlar. `donem` verilmezse (Sayfalar bloğu "tüm dönemler"):
 * bugünden itibaren 60 günün haftalık ve aylık oturumları tarih sırasıyla, ardından bitmemiş dönemlik programlar (hafta sonunda boş kalmaz).
 * `tur`: `tumu` (öntanımlı) veya ders türü.
 */
export function siradakiOturumlar<D extends DersGirdisi>(dersler: readonly D[], an: Date, secenek: SiradakiSecenekleri): Oturum<D>[] {
  const tur = secenek.tur ?? 'tumu'
  const uygun = dersler.filter((d) => tur === 'tumu' || d.type === tur)
  let liste: Oturum<D>[]
  if (secenek.donem === undefined) {
    const bugun = istanbulGunu(an)
    const yaklasan = oturumlar(uygun, bugun, gunEkle(bugun, AYLIK_PENCERE_GUN)).filter((o) => o.baslangic.getTime() >= an.getTime())
    liste = [...yaklasan, ...donemlikProgramlar(uygun, an)]
  } else if (secenek.donem === 'donemlik') {
    liste = donemlikProgramlar(uygun, an)
  } else if (secenek.donem === 'haftalik') {
    liste = haftaninOturumlari(uygun, an).filter((o) => o.baslangic.getTime() >= an.getTime())
  } else {
    const bugun = istanbulGunu(an)
    liste = oturumlar(uygun, bugun, gunEkle(bugun, AYLIK_PENCERE_GUN)).filter(
      (o) => o.ders.period === 'aylik' && o.baslangic.getTime() >= an.getTime(),
    )
  }
  return secenek.adet === undefined ? liste : liste.slice(0, secenek.adet)
}

export type TakvimNotuGirdisi = { date: string; title: { text: string } }

/** Takvim notları gün anahtarına göre: o günün başlığına not kutusu ekler, dersleri kendisi silmez. */
export function takvimNotlariGunlere<N extends TakvimNotuGirdisi>(notlar: readonly N[]): Map<string, N[]> {
  const harita = new Map<string, N[]>()
  for (const not of notlar) {
    const gun = gunKismi(not.date)
    const liste = harita.get(gun)
    if (liste) liste.push(not)
    else harita.set(gun, [not])
  }
  return harita
}

/** Dersin istisnasız, kurala göre oturum günü mü? (`?tarih=` doğrulaması için; iptal ve taşınan günler dahil değil, gerçek oturum günleri.) */
export function oturumTarihte<D extends DersGirdisi>(ders: D, gun: string): Oturum<D> | null {
  return oturumlar([ders], gun, gun)[0] ?? null
}

// Sıradaki oturum aranırken bakılan en uzun pencere: aylık ders için 60 günden uzun, taşınan oturumu da kapsar.
const SIRADAKI_ARAMA_GUN = 400

/**
 * Tek dersin sıradaki oturumu (panelin Tarih satırı, tarihsiz `ders-<slug>.ics`): geçmiş saatler elenir; haftalık/aylıkta ilk oturum,
 * dönemlikte (oturumu olmayan) başlangıç günü bitmemişse o gün. Yoksa null.
 */
export function siradakiOturum<D extends DersGirdisi>(ders: D, an: Date): Oturum<D> | null {
  if (ders.period === 'donemlik') return donemlikProgramlar([ders], an)[0] ?? null
  const bugun = istanbulGunu(an)
  return oturumlar([ders], bugun, gunEkle(bugun, SIRADAKI_ARAMA_GUN)).find((o) => o.baslangic.getTime() >= an.getTime()) ?? null
}

export type ProgramSuzgeci = { tur: string; ilce: string }

/** Süzgece giren ders alanları: `ilce` dersin medresesinin ilçe kodu (medresesiz ders: null). */
export type SuzulenDers = DersGirdisi & { ilce: string | null }

/**
 * Tür ve ilçe süzgeci (`tur`/`ilce` = `tumu` hepsi). İlçe dersin medresesine göre uygulanır (`placeText` bunu değiştirmez);
 * medresesi boş ders yalnızca "Tüm ilçeler"de görünür.
 */
export function dersSuz<D extends SuzulenDers>(dersler: readonly D[], suzgec: ProgramSuzgeci): D[] {
  return dersler.filter(
    (d) => (suzgec.tur === 'tumu' || d.type === suzgec.tur) && (suzgec.ilce === 'tumu' || d.ilce === suzgec.ilce),
  )
}
