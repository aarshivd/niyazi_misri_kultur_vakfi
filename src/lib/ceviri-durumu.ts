// İçeriklerin dil bazında çeviri durumu (docs/06 `translationStatus`; docs/07 → "Çeviri politikası"). Saf modül: `scripts/ceviri-durumu.ts`
// (`pnpm ceviri:durum`) ve ileride site haritası / Site durumu kullanır.
//
// ÖNEMLİ: `translationStatus` yerel bir alandır ve `localization.fallback` açıkken boş dil Türkçenin değerine (`tamam`) düşer. Bu yüzden durum
// `locale: 'all'` + `fallbackLocale: false` ile okunur ve boş değer `eksik` sayılır; aksi hâlde çevrilmemiş dil bitmiş görünürdü.
import { DILLER, type Dil } from './dil-kodlari'

export type CeviriDurumu = 'eksik' | 'taslak' | 'tamam'

export function ceviriDurumlari(translationStatus: unknown): Record<Dil, CeviriDurumu> {
  const harita = typeof translationStatus === 'object' && translationStatus !== null ? (translationStatus as Record<string, unknown>) : {}
  return Object.fromEntries(
    DILLER.map((dil) => {
      const d = harita[dil]
      return [dil, d === 'tamam' || d === 'taslak' ? d : 'eksik']
    }),
  ) as Record<Dil, CeviriDurumu>
}

// `tamam` olan diller (hreflang ve site haritası; docs/07). Okuma `locale: 'all'` + `fallbackLocale: false` olmalı (yukarıdaki not).
export function tamamDiller(translationStatus: unknown): Dil[] {
  const d = ceviriDurumlari(translationStatus)
  return DILLER.filter((dil) => d[dil] === 'tamam')
}

// `tamam` olmayan diller (Türkçe dahil).
export function tamamOlmayanDiller(translationStatus: unknown): Dil[] {
  const d = ceviriDurumlari(translationStatus)
  return DILLER.filter((dil) => d[dil] !== 'tamam')
}
