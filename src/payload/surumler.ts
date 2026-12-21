// Taslak ve sürüm ayarı (docs/12 → "Taslak, sürüm ve otomatik kayıt"): içerik koleksiyonları ve tekil kayıtlar bunu kullanır.
import type { CollectionConfig, GlobalConfig } from 'payload'

const taslak = {
  autosave: { interval: 2000 }, // önizleme her otomatik kayıtta tazelenir
  schedulePublish: { timeFormat: 'HH:mm', timeIntervals: 15 }, // 24 saat, 15 dk aralık
  validate: false, // taslak yarım olabilir; engeller yayında denetlenir (hooks/yayin-denetimi.ts)
} as const

export const koleksiyonSurumleri: NonNullable<CollectionConfig['versions']> = { drafts: taslak, maxPerDoc: 50 }
export const tekilSurumleri: NonNullable<GlobalConfig['versions']> = { drafts: taslak, max: 50 }
