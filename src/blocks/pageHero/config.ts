import type { Block } from 'payload'
import { gorselAlani, icAdresAlani, kosulluZorunlu } from '@/fields/alanlar'
import { dizi, metin, uzunMetin } from '@/fields/ortak'

// Sayfa başlığı (.phero / .patx): fotoğraflı veya desenli. İlk blok bu olmalıdır.
const zeminGorseli = gorselAlani('sayfaBasligi', { name: 'image', label: 'Görsel' }) as ReturnType<typeof gorselAlani> & { admin?: Record<string, unknown> }

export const PageHero: Block = {
  slug: 'pageHero',
  labels: { singular: 'Sayfa başlığı', plural: 'Sayfa başlıkları' },
  fields: [
    metin('pages.pageHero.eyebrow', { name: 'eyebrow', label: 'Üst başlık', localized: true }),
    metin('pages.pageHero.title', { name: 'title', label: 'Başlık', required: true, localized: true }),
    uzunMetin('pages.pageHero.lead', { name: 'lead', label: 'Giriş metni', localized: true }),
    {
      name: 'background',
      label: 'Zemin',
      type: 'select',
      defaultValue: 'pattern',
      options: [
        { label: 'Desenli', value: 'pattern' },
        { label: 'Fotoğraflı', value: 'photo' },
      ],
      admin: { description: 'Başlık bandının zemini: desen ya da fotoğraf.' },
    },
    {
      ...zeminGorseli,
      // Yardımcının admin ayarları (açıklama) korunur; yalnızca koşul eklenir.
      admin: { ...zeminGorseli.admin, condition: (_: unknown, kardes: unknown) => (kardes as { background?: string }).background === 'photo' },
      validate: kosulluZorunlu((v) => v.background === 'photo', 'Fotoğraflı başlıkta görsel seçilmeli.'),
    } as never,
    dizi('pages.pageHero.buttons', {
      name: 'buttons',
      label: 'Düğmeler',
      fields: [
        metin('pages.pageHero.buttons.label', { name: 'label', label: 'Düğme yazısı', required: true, localized: true }),
        icAdresAlani({ name: 'href', label: 'Adres', required: true }),
      ],
    }),
  ],
}
