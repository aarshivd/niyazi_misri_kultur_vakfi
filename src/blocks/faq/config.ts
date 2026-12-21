import type { Block } from 'payload'
import { dizi, metin, uzunMetin } from '@/fields/ortak'

// Sık sorulanlar (sayfaya FAQPage yapısal verisi de eklenir).
export const Faq: Block = {
  slug: 'faq',
  labels: { singular: 'Sık sorulanlar', plural: 'Sık sorulanlar' },
  fields: [
    metin('pages.faq.title', { name: 'title', label: 'Başlık', localized: true }),
    dizi('pages.faq.items', {
      name: 'items',
      label: 'Sorular',
      fields: [
        metin('pages.faq.items.question', { name: 'question', label: 'Soru', required: true, localized: true }),
        uzunMetin('pages.faq.items.answer', { name: 'answer', label: 'Cevap', required: true, localized: true }),
      ],
    }),
  ],
}
