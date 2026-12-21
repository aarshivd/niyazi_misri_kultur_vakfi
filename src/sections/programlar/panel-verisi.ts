// Ders panelinin saf mantığı (docs/04-sayfalar/04-programlar.md → "Ders paneli"): Tarih satırı, eylem bağlantıları, WhatsApp mesajı.
// KONUM GİZLİLİĞİ: koordinat/açık adres yok; "Haritada aç" yalnızca sunucu yönlendirmesine (`/api/harita/<slug>`) gider.
import {
  dersTakvimAdresi,
  donemlikZamanMetni,
  oturumGunAnahtari,
} from '@/sections/home/ders-verisi'
import { siradakiOturum, type GunAnahtari, type Oturum } from '@/lib/ders-takvimi'
import type { Dil } from '@/lib/diller'
import { tarihParcalari } from '@/lib/intl'
import { istanbulAni } from '@/lib/tarih'
import { whatsappBaglantisi } from '@/lib/whatsapp'
import { zamanParcalari, type ProgramDersi, type YerelParca } from './program-verisi'

export type PanelTarihi = {
  /** "27 Ekim · Salı · 20.00" (dönemlikte "27 Ekim · Hafta sonları · 12 hafta"); değişiklik notu YOK. */
  metin: string
  /** "29 Ekim yerine": yalnızca bu satırda görünür (docs/04 → "Oturum hesabı" madde 3). */
  not: string | null
  /** Satırın çizimi: her parça kendi diliyle (Türkçeye düşen dönemlik metin ve değişiklik notu `lang`/`dir` ile ayrılır); not en sonda. */
  parcalar: YerelParca[]
  oturum: Oturum<ProgramDersi>
}

/** Panelin Tarih satırı: dersin sıradaki oturumu; oturum yoksa (iptal, bitmiş dönem) null ve satır gizlenir. */
export function panelTarihi(
  ders: ProgramDersi,
  an: Date,
  dil: Dil,
  /** `days.long.<anahtar>` çevirisi. */
  gunAdi: (anahtar: GunAnahtari) => string,
): PanelTarihi | null {
  const oturum = siradakiOturum(ders, an)
  if (!oturum) return null
  const { gun, ay } = tarihParcalari(istanbulAni(oturum.gun, '12:00'), dil)
  const tarih = `${gun} ${ay}`
  const parcalar =
    ders.period === 'donemlik'
      ? [tarih, donemlikZamanMetni(ders)]
      : [tarih, gunAdi(oturumGunAnahtari(oturum.gun)), oturum.saat]
  const metin = parcalar.filter((p): p is string => Boolean(p?.trim())).join(' · ')
  const not = oturum.degisiklikNotu?.text.trim() || null
  const dilli: YerelParca[] =
    ders.period === 'donemlik'
      ? [{ text: tarih }, ...zamanParcalari(ders)]
      : [tarih, gunAdi(oturumGunAnahtari(oturum.gun)), oturum.saat]
          .filter((p): p is string => Boolean(p?.trim()))
          .map((text) => ({ text }))
  if (not && oturum.degisiklikNotu) dilli.push({ text: not, lang: oturum.degisiklikNotu.lang })
  return { metin, not, parcalar: dilli, oturum }
}

/** Tarih satırı tek metin olarak: "27 Ekim · Salı · 20.00 · 29 Ekim yerine". */
export function panelTarihiTam(tarih: PanelTarihi): string {
  return tarih.not ? `${tarih.metin} · ${tarih.not}` : tarih.metin
}

export type PanelEylemleri = {
  /** `/api/takvim/ders-<slug>.ics[?tarih=]`; oturum yoksa null (eylem gizli). */
  takvimHref: string | null
  /** `/api/harita/<medrese-slug>`: yalnızca medresenin konumu varsa. */
  haritaHref: string | null
  /** WhatsApp eylemi çizilsin mi (numara alanı dolu; yer tutucu dahil). */
  waVar: boolean
  /** `https://wa.me/…?text=…`; geçerli numara yoksa null (eylem bağlantısız ama görünür). */
  waHref: string | null
}

/** "Merhaba, {lesson} ({when}) hakkında…" mesajı: zaman bilinmiyorsa boş parantez temizlenir. */
export function dersWhatsappMesaji(
  sablon: (degerler: { lesson: string; when: string }) => string,
  ders: Pick<ProgramDersi, 'title' | 'timeText' | 'durationText'>,
  tarih: PanelTarihi | null,
): string {
  const zaman = tarih?.metin ?? donemlikZamanMetni(ders) ?? ''
  return sablon({ lesson: ders.title.text, when: zaman }).replace(/\s*\(\s*\)/, '')
}

export function panelEylemleri(
  ders: ProgramDersi,
  tarih: PanelTarihi | null,
  waMesaji: string,
  dil?: Dil,
): PanelEylemleri {
  return {
    takvimHref: tarih ? dersTakvimAdresi(tarih.oturum, dil) : null,
    haritaHref:
      ders.haritaVar && ders.madrasaSlug
        ? `/api/harita/${encodeURIComponent(ders.madrasaSlug)}`
        : null,
    waVar: ders.waVar,
    waHref: whatsappBaglantisi(ders.waNumara, waMesaji),
  }
}
