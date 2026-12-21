import type { Block } from 'payload'
import { metin } from '@/fields/ortak'
import { aciklama, sayiSiniri } from '@/lib/icerik-sinirlari'

// Duyuru listesi (duyuru kartları).
export const AnnouncementList: Block = {
  slug: 'announcementList',
  labels: { singular: 'Duyuru listesi', plural: 'Duyuru listeleri' },
  fields: [
    metin('pages.announcementList.title', { name: 'title', label: 'Başlık', localized: true }),
    {
      name: 'category',
      label: 'Kategori',
      type: 'select',
      options: [
        { label: 'Duyuru', value: 'duyuru' },
        { label: 'Kayıt', value: 'kayit' },
        { label: 'Etkinlik', value: 'etkinlik' },
        { label: 'Haber', value: 'haber' },
        { label: 'Faaliyet', value: 'faaliyet' },
      ],
      admin: { description: 'Boşsa bütün kategoriler.' },
    },
    {
      name: 'limit',
      label: 'Gösterilecek duyuru sayısı',
      type: 'number',
      defaultValue: 4,
      min: sayiSiniri('pages.announcementList.limit').enAz,
      max: sayiSiniri('pages.announcementList.limit').enFazla,
      admin: { description: aciklama('pages.announcementList.limit') },
    },
  ],
}
