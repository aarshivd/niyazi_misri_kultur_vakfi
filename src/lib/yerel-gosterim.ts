// Sayfa ve bölümlerin ortak gösterim yardımcıları: dil yedeği işareti ve panelden gelen iç adresin denetimi.
import { adresDenetle } from './adresler'
import type { Dil } from './diller'

// Türkçeye düşen metin `lang="tr"` ile işaretlenir (Arapça sayfada ayrıca `dir="ltr"`); docs/07.
export function dilOznitelikleri(metin: { lang: Dil }, dil: Dil): { lang?: Dil; dir?: 'ltr' } {
  if (metin.lang === dil) return {}
  return { lang: metin.lang, ...(dil === 'ar' ? { dir: 'ltr' as const } : {}) }
}

// İç adres olmalı ve adres denetiminden engelsiz geçmeli; aksi hâlde bağlantı çizilmez.
export function icAdres(d: unknown): string | null {
  if (typeof d !== 'string' || !d.startsWith('/')) return null
  return adresDenetle(d).some((b) => b.seviye === 'engel') ? null : d
}
