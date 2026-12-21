import type { Block } from 'payload'
import { icAdresAlani, kosulluZorunlu } from '@/fields/alanlar'
import { metin, uzunMetin } from '@/fields/ortak'

// Çağrı bandı (.band): WhatsApp (genel hat), telefon veya iç adres.
const adresAlani = icAdresAlani({ name: 'href', label: 'Adres' }) as ReturnType<typeof icAdresAlani> & { admin?: Record<string, unknown> }

export const CallToAction: Block = {
  slug: 'callToAction',
  labels: { singular: 'Çağrı bandı', plural: 'Çağrı bantları' },
  fields: [
    metin('pages.callToAction.title', { name: 'title', label: 'Başlık', required: true, localized: true }),
    uzunMetin('pages.callToAction.text', { name: 'text', label: 'Metin', localized: true }),
    {
      name: 'action',
      label: 'Düğme ne yapsın?',
      type: 'select',
      required: true,
      defaultValue: 'whatsapp',
      options: [
        { label: "WhatsApp'tan yazdırsın (genel hat)", value: 'whatsapp' },
        { label: 'Telefonla aratsın (genel hat)', value: 'phone' },
        { label: 'Sitedeki bir sayfaya gitsin', value: 'link' },
      ],
      admin: { description: 'Düğme sayfaya mı gitsin, WhatsApp veya telefon görüşmesini mi başlatsın?' },
    },
    metin('pages.callToAction.buttonLabel', { name: 'buttonLabel', label: 'Düğme yazısı', required: true, localized: true }),
    {
      ...adresAlani,
      // Yardımcının admin ayarları (açıklama, adres işareti) korunur; yalnızca koşul eklenir.
      admin: { ...adresAlani.admin, condition: (_: unknown, kardes: unknown) => (kardes as { action?: string }).action === 'link' },
      validate: kosulluZorunlu((v) => v.action === 'link', 'Sayfaya giden düğmede adres yazılmalı.'),
    } as never,
  ],
}
