import type { Block } from 'payload'
import { metin, uzunMetin } from '@/fields/ortak'

// Söz kartı. Risale-i Nur'dan uzun alıntı yapılmaz; vecize en fazla iki cümle ve kaynaklıdır (docs/05).
export const QuoteBlock: Block = {
  slug: 'quote',
  labels: { singular: 'Söz', plural: 'Sözler' },
  fields: [
    uzunMetin('pages.quote.text', { name: 'text', label: 'Söz', required: true, localized: true }),
    metin('pages.quote.source', { name: 'source', label: 'Kaynak', localized: true }),
  ],
}
