import type { Block } from 'payload'
import { gorselAlani, icAdresAlani } from '@/fields/alanlar'
import { dizi, metin, uzunMetin } from '@/fields/ortak'

// Kartlar (hizmet kartları).
export const Cards: Block = {
  slug: 'cards',
  labels: { singular: 'Kartlar', plural: 'Kartlar' },
  fields: [
    metin('pages.cards.title', { name: 'title', label: 'Başlık', localized: true }),
    uzunMetin('pages.cards.lead', { name: 'lead', label: 'Giriş metni', localized: true }),
    dizi('pages.cards.items', {
      name: 'items',
      label: 'Kartlar',
      fields: [
        gorselAlani('kart', { name: 'image', label: 'Görsel' }),
        metin('pages.cards.items.title', { name: 'title', label: 'Başlık', required: true, localized: true }),
        uzunMetin('pages.cards.items.text', { name: 'text', label: 'Metin', localized: true }),
        icAdresAlani({ name: 'href', label: 'Bağlantı (isteğe bağlı)' }),
      ],
    }),
  ],
}
