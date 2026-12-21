import type { Block } from 'payload'
import { metin } from '@/fields/ortak'
import { aciklama, sayiSiniri } from '@/lib/icerik-sinirlari'

// Ders listesi (ana sayfa ders kartları düzeni).
export const LessonList: Block = {
  slug: 'lessonList',
  labels: { singular: 'Ders listesi', plural: 'Ders listeleri' },
  fields: [
    metin('pages.lessonList.title', { name: 'title', label: 'Başlık', localized: true }),
    {
      name: 'type',
      label: 'Ders türü',
      type: 'select',
      options: [
        { label: 'Umumi ders', value: 'umumi' },
        { label: 'Mahalle / cemaat dersi', value: 'mahalle' },
        { label: 'Gençlik / öğrenci', value: 'genclik' },
        { label: "Kur'an-ı Kerim", value: 'kuran' },
      ],
      admin: { description: 'Boşsa bütün dersler.' },
    },
    {
      name: 'period',
      label: 'Dönem',
      type: 'select',
      options: [
        { label: 'Haftalık', value: 'haftalik' },
        { label: 'Aylık', value: 'aylik' },
        { label: 'Dönemlik', value: 'donemlik' },
      ],
      admin: { description: 'Boşsa bütün dönemler.' },
    },
    {
      name: 'limit',
      label: 'Gösterilecek ders sayısı',
      type: 'number',
      defaultValue: 3,
      min: sayiSiniri('pages.lessonList.limit').enAz,
      max: sayiSiniri('pages.lessonList.limit').enFazla,
      admin: { description: aciklama('pages.lessonList.limit') },
    },
  ],
}
