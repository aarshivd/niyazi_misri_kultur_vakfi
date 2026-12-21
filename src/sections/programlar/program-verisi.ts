// Programlar sayfasının istemciye giden DAR verisi (ders + takvim notu). `PublicDers` istemciye olduğu gibi gitmez: yalnızca sayfanın çizdiği
// alanlar izin listesiyle geçer. Ana sayfa kartından farkı: istisna notu (`note`) burada KALIR — yalnızca ders panelinin Tarih satırında çizilir
// (docs/04-sayfalar/04-programlar.md → "Oturum hesabı" madde 3); ayrıca okunan eser, hoca ve eylemler için medrese bilgisi.
// KONUM GİZLİLİĞİ: koordinat ve açık adres yok; yalnızca `haritaVar` (Haritada aç eylemi çizilsin mi).
import type { DersIstisnasi, SuzulenDers } from '@/lib/ders-takvimi'
import { numaraGirildiMi, waNumarasi } from '@/lib/telefon'
import type { PublicAyarlar, PublicDers, PublicMedrese, PublicTakvimNotu } from '@/lib/public-dto'
import { placeLabel } from '@/lib/yer'

/** Metin parçası: `lang` verilmişse ve sayfa dilinden farklıysa (Türkçeye düşen çeviri) `lang`/`dir` ile işaretlenir. */
export type YerelParca = { text: string; lang?: string }

export type ProgramGorseli = { url: string; alt: string; focalX: number; focalY: number; blurDataURL?: string }

export type ProgramDersi = SuzulenDers & {
  slug: string
  /** Panel adresinde geçerli adlar: güncel kısa ad + eski kısa adlar (eski bağlantılar çalışır). */
  slugAdlari: string[]
  /** Başlığın gösterilen dili (Türkçeye düşen başlık `lang="tr"` ile sarılır). */
  baslikDili: string
  /** Yalnızca metin (`placeLabel` çıktısı); panelin Yer satırı ve kartlar. */
  yerEtiketi: string | null
  timeText: string | null
  durationText: string | null
  /** `timeText` / `durationText` gösterilen dilleri (Türkçeye düşmüşse `tr`). */
  timeTextLang: string | null
  durationTextLang: string | null
  /** Dersin görseli; yoksa medresenin ilk fotoğrafı; ikisi de yoksa null (desenli zemin). */
  gorsel: ProgramGorseli | null
  madrasaSlug: string | null
  kitap: { text: string; lang: string } | null
  /** Panelin "Dersi veren" satırı: yalnızca alan doluysa. */
  hoca: string | null
  /** Panel "Haritada aç" eylemi: medresenin konumu varsa (`/api/harita/<slug>`). */
  haritaVar: boolean
  /** WhatsApp'tan sor numarası: medresenin (yayın onaylı) numarası, geçerli değilse genel hat; ham değer (bağlantıyı istemci kurar). */
  waNumara: string | null
  /** Numara alanı dolu (yer tutucu dahil): eylem çizilir, geçerli numara yoksa bağlantısız. Hiç numara yoksa false: eylem gizli. */
  waVar: boolean
}

export type ProgramNotu = {
  date: string
  title: { text: string; lang: string }
  description: { text: string; lang: string } | null
}

export type MedreseEkBilgisi = Pick<PublicMedrese, 'slug' | 'hasLocation' | 'whatsapp'>

export function programDersi(
  ders: PublicDers,
  medreseler: ReadonlyMap<string, MedreseEkBilgisi>,
  ayarlar: Pick<PublicAyarlar, 'contact'>,
): ProgramDersi {
  const gorsel = ders.image ?? ders.madrasa?.photo ?? null
  const medrese = ders.madrasa ? (medreseler.get(ders.madrasa.slug) ?? null) : null
  const adaylar = [medrese?.whatsapp, ayarlar.contact.whatsapp]
  const waNumara =
    adaylar.find((n) => waNumarasi(n) !== null) ?? adaylar.find((n) => numaraGirildiMi(n)) ?? null
  return {
    slug: ders.slug,
    slugAdlari: [ders.slug, ...ders.previousSlugs],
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
    timeTextLang: ders.timeText?.lang ?? null,
    durationTextLang: ders.durationText?.lang ?? null,
    exceptions: ders.exceptions.map((i): DersIstisnasi => ({
      date: i.date,
      status: i.status,
      newDate: i.newDate,
      newTime: i.newTime,
      note: i.note,
    })),
    ilce: ders.madrasa?.district ?? null,
    yerEtiketi: placeLabel(ders),
    gorsel: gorsel
      ? { url: gorsel.url, alt: gorsel.alt, focalX: gorsel.focalX, focalY: gorsel.focalY, blurDataURL: gorsel.blurDataURL }
      : null,
    madrasaSlug: ders.madrasa?.slug ?? null,
    kitap: ders.book ? { text: ders.book.text, lang: ders.book.lang } : null,
    hoca: ders.teacher?.trim() ? ders.teacher.trim() : null,
    haritaVar: medrese?.hasLocation === true,
    waNumara,
    waVar: numaraGirildiMi(waNumara),
  }
}

export function programNotu(not: PublicTakvimNotu): ProgramNotu {
  return {
    date: not.date,
    title: { text: not.title.text, lang: not.title.lang },
    description: not.description
      ? { text: not.description.text, lang: not.description.lang }
      : null,
  }
}

/** Dönemlikte "Hafta sonları · 12 hafta": boş parçalar atlanır, her parça kendi diliyle. */
export function zamanParcalari(
  ders: Pick<ProgramDersi, 'timeText' | 'durationText' | 'timeTextLang' | 'durationTextLang'>,
): YerelParca[] {
  return [
    { text: ders.timeText?.trim() ?? '', lang: ders.timeTextLang ?? undefined },
    { text: ders.durationText?.trim() ?? '', lang: ders.durationTextLang ?? undefined },
  ].filter((p) => p.text !== '')
}
