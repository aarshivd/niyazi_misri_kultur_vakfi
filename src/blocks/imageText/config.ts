import type { Block } from 'payload'
import { gorselAlani } from '@/fields/alanlar'
import { metin } from '@/fields/ortak'

// Görsel ve metin (Vakfımız tarihçe düzeni).
export const ImageText: Block = {
  slug: 'imageText',
  labels: { singular: 'Görsel ve metin', plural: 'Görsel ve metinler' },
  fields: [
    metin('pages.imageText.title', { name: 'title', label: 'Başlık', localized: true }),
    { name: 'content', label: 'Metin', type: 'richText', localized: true, admin: { description: 'Görselin yanında görünen metin.' } },
    gorselAlani('kart', { name: 'image', label: 'Görsel', required: true }),
    {
      name: 'imageSide',
      label: 'Görselin yanı',
      type: 'select',
      defaultValue: 'end',
      options: [
        { label: 'Başta', value: 'start' },
        { label: 'Sonda', value: 'end' },
      ],
      admin: { description: 'Görselin metnin hangi yanında duracağı (başlangıç / bitiş; Arapçada otomatik aynalanır).' },
    },
  ],
}
