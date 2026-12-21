import type { Block } from 'payload'
import { metin } from '@/fields/ortak'

// İletişim kutusu: içerik (telefon, WhatsApp, ziyaret saatleri) Site ayarları'ndan gelir.
export const ContactBox: Block = {
  slug: 'contactBox',
  labels: { singular: 'İletişim kutusu', plural: 'İletişim kutuları' },
  fields: [metin('pages.contactBox.title', { name: 'title', label: 'Başlık', localized: true })],
}
