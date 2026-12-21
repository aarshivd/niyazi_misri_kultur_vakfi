// Sayfalar blokları: zemin tonu blok türünden gelir (docs/12 → "Yeni sayfalar ve bloklar" tablosu). Saf modül: kural fonksiyonları
// (`denetim/kurallar/pages.ts`) ve bileşenler aynı tabloyu okur.
export type Ton = 'koyu' | 'acik'

export const BLOK_TONU: Record<string, Ton> = {
  pageHero: 'koyu',
  richText: 'acik',
  imageText: 'acik',
  cards: 'acik',
  steps: 'acik',
  faq: 'acik',
  // Bant açık bölümün içinde durur (tasarımdaki `.band` kalıbı).
  callToAction: 'acik',
  quote: 'koyu',
  contactBox: 'koyu',
  lessonList: 'koyu',
  announcementList: 'acik',
}

// Bilinmeyen blok türü açık sayılır (bileşen de onu çizmez).
export function blokTonu(blockType: string | undefined): Ton {
  return (blockType !== undefined ? BLOK_TONU[blockType] : undefined) ?? 'acik'
}
