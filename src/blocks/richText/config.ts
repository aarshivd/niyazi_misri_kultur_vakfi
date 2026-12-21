import type { Block } from 'payload'

// Uzun metin (.prose): başlık (h2–h3), paragraf, kalın, italik, bağlantı, liste. Görsel ve başka blok içermez.
export const RichTextBlock: Block = {
  slug: 'richText',
  labels: { singular: 'Metin', plural: 'Metinler' },
  fields: [{ name: 'content', label: 'Metin', type: 'richText', localized: true, admin: { description: 'Sayfaya eklenen metin; başlık, liste, kalın ve bağlantı kullanılabilir.' } }],
}
