// Ana sayfa "Haftalık program" bölümünün istemciye giden dar ders verisi ve saf yardımcıları (sunucu ve istemci ortak kullanır).
// `PublicDers` istemciye olduğu gibi gitmez: yalnızca kartın çizdiği alanlar, izin listesiyle geçer. İstisna notu (`note`) taşınmaz —
// yalnızca ders panelinin Tarih satırında görünür (docs/04-sayfalar/04-programlar.md → "Oturum hesabı" madde 3).
import { GUN_ANAHTARLARI, type DersGirdisi, type GunAnahtari, type Oturum } from '@/lib/ders-takvimi'
import { tarihParcalari } from '@/lib/intl'
import { placeLabel } from '@/lib/yer'
import type { Dil } from '@/lib/diller'
import type { PublicDers } from '@/lib/public-dto'
import { gunKismi, haftaninGunu, istanbulAni } from '@/lib/tarih'

export type DersKartiGorseli = { url: string; alt: string; focalX: number; focalY: number; blurDataURL?: string }

/** İstemci bileşenine giden ders: `DersGirdisi`'ni (oturum hesabı) karşılar, kartın metin ve görsel alanlarını ekler. */
export type DersKartiVerisi = DersGirdisi & {
  slug: string
  /** Başlığın gösterilen dili (Türkçeye düşen başlık `lang="tr"` ile sarılır). */
  baslikDili: string
  /** Yalnızca metin (`placeLabel` çıktısı): medrese adı + ilçe ya da dersin `placeText`'i. */
  yerEtiketi: string | null
  timeText: string | null
  durationText: string | null
  /** Dersin görseli; yoksa medresenin ilk fotoğrafı; ikisi de yoksa null (desenli zemin). */
  gorsel: DersKartiGorseli | null
  madrasaSlug: string | null
}

export function dersKartiVerisi(ders: PublicDers): DersKartiVerisi {
  const gorsel = ders.image ?? ders.madrasa?.photo ?? null
  return {
    slug: ders.slug,
    title: { text: ders.title.text },
    baslikDili: ders.title.lang,
    type: ders.type,
    period: ders.period,
    day: ders.day,
    time: ders.time,
    date: ders.date,
    startDate: ders.startDate,
    endDate: ders.endDate,
    timeText: ders.timeText?.text ?? null,
    durationText: ders.durationText?.text ?? null,
    exceptions: ders.exceptions.map((i) => ({ date: i.date, status: i.status, newDate: i.newDate, newTime: i.newTime, note: null })),
    yerEtiketi: placeLabel(ders),
    gorsel: gorsel ? { url: gorsel.url, alt: gorsel.alt, focalX: gorsel.focalX, focalY: gorsel.focalY, blurDataURL: gorsel.blurDataURL } : null,
    madrasaSlug: ders.madrasa?.slug ?? null,
  }
}

/** Oturumun günü için gün anahtarı (`pzt` … `paz`); `days.long.<anahtar>` mesajına gider. */
export function oturumGunAnahtari(gun: string): GunAnahtari {
  return GUN_ANAHTARLARI[(haftaninGunu(gun) + 6) % 7] as GunAnahtari
}

/** Rozet için gün ve ay adı (öğlen anı üzerinden: gün kayması olmaz). */
export function rozetParcalari(gun: string, dil: Dil): { gun: string; ay: string } {
  const { gun: g, ay } = tarihParcalari(istanbulAni(gun, '12:00'), dil)
  return { gun: g, ay }
}

/** "26 Ekim – 1 Kasım 2026" (haftalık bilgi satırındaki aralık). Ay aynıysa ay bir kez yazılır. */
export function haftaAraligiMetni(baslangic: string, bitis: string, dil: Dil): string {
  const b = tarihParcalari(istanbulAni(baslangic, '12:00'), dil)
  const s = tarihParcalari(istanbulAni(bitis, '12:00'), dil)
  if (b.yil !== s.yil) return `${b.gun} ${b.ay} ${b.yil} – ${s.gun} ${s.ay} ${s.yil}`
  if (b.ay !== s.ay) return `${b.gun} ${b.ay} – ${s.gun} ${s.ay} ${s.yil}`
  return `${b.gun} – ${s.gun} ${s.ay} ${s.yil}`
}

/**
 * Aylık bilgi satırındaki ay(lar): gösterilen oturumların ilk ve son ayı ("Kasım 2026", "Kasım – Aralık 2026", "Aralık 2026 – Ocak 2027");
 * oturum yoksa anın ayı.
 */
export function ayAraligiMetni(gunler: readonly string[], an: Date, dil: Dil): string {
  const sirali = gunler.map(gunKismi).sort()
  const ilk = tarihParcalari(sirali.length > 0 ? istanbulAni(sirali[0] as string, '12:00') : an, dil)
  const son = tarihParcalari(sirali.length > 0 ? istanbulAni(sirali[sirali.length - 1] as string, '12:00') : an, dil)
  if (ilk.yil !== son.yil) return `${ilk.ay} ${ilk.yil} – ${son.ay} ${son.yil}`
  if (ilk.ay !== son.ay) return `${ilk.ay} – ${son.ay} ${son.yil}`
  return `${ilk.ay} ${ilk.yil}`
}

/** `/api/takvim/ders-<kısa-ad>.ics[?tarih=YYYY-MM-DD]`: dönemlik programda tarih parametresi yoktur. */
export function dersTakvimAdresi(oturum: Pick<Oturum<DersKartiVerisi>, 'gun'> & { ders: Pick<DersKartiVerisi, 'slug' | 'period'> }, dil?: Dil): string {
  const temel = `/api/takvim/ders-${encodeURIComponent(oturum.ders.slug)}.ics`
  const sorgu = [oturum.ders.period === 'donemlik' ? null : `tarih=${oturum.gun}`, dilSorgusu(dil)].filter((p): p is string => p !== null)
  return sorgu.length > 0 ? `${temel}?${sorgu.join('&')}` : temel
}

/** Türkçe dışındaki dilde `.ics` o dilde (başlık, eser etiketi, panel bağlantısı) istenir: `?dil=<kod>`; Türkçe öntanımlıdır, yazılmaz. */
function dilSorgusu(dil?: Dil): string | null {
  return dil && dil !== 'tr' ? `dil=${dil}` : null
}

/** `/api/takvim/tumu.ics[?dil=…]` (abone ol ve bağlantıyı kopyala). */
export function tumuTakvimYolu(dil?: Dil): string {
  const sorgu = dilSorgusu(dil)
  return sorgu ? `/api/takvim/tumu.ics?${sorgu}` : '/api/takvim/tumu.ics'
}

/** Dönemlikte "Hafta sonları · 12 hafta" (boş olan atlanır); diğerlerinde null (gün · saat ayrı çizilir). */
export function donemlikZamanMetni(ders: Pick<DersKartiVerisi, 'timeText' | 'durationText'>): string | null {
  const parcalar = [ders.timeText, ders.durationText].map((p) => p?.trim()).filter((p): p is string => Boolean(p))
  return parcalar.length > 0 ? parcalar.join(' · ') : null
}
