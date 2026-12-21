import type { Block } from 'payload'
import { dizi, metin, uzunMetin } from '@/fields/ortak'

// Adımlar (kayıt adımları).
export const Steps: Block = {
  slug: 'steps',
  labels: { singular: 'Adımlar', plural: 'Adımlar' },
  fields: [
    metin('pages.steps.title', { name: 'title', label: 'Başlık', localized: true }),
    dizi('pages.steps.items', {
      name: 'items',
      label: 'Adımlar',
      fields: [
        metin('pages.steps.items.title', { name: 'title', label: 'Başlık', required: true, localized: true }),
        uzunMetin('pages.steps.items.text', { name: 'text', label: 'Metin', localized: true }),
      ],
    }),
  ],
}
