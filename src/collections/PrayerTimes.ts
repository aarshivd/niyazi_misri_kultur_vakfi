import type { CollectionConfig } from 'payload'
import { sistemOkumaErisimi } from '@/access/icerik'
import { ILCELER } from '@/lib/ilceler'

const VAKIT_DESENI = /^([01]\d|2[0-3]):[0-5]\d$/

function vakitAlani(name: string, label: string): CollectionConfig['fields'][number] {
  return {
    name,
    label,
    type: 'text',
    required: true,
    validate: (deger: unknown) => (typeof deger === 'string' && VAKIT_DESENI.test(deger)) || 'Vakit "17:40" biçiminde olmalı.',
  }
}

// docs/06 → `prayer-times` · Namaz vakitleri. Yalnızca işler yazar (`overrideAccess`); panelde salt okunur. Taslaksızdır.
export const PrayerTimes: CollectionConfig = {
  slug: 'prayer-times',
  labels: { singular: 'Namaz vakti', plural: 'Namaz vakitleri' },
  access: sistemOkumaErisimi('editor-ve-yonetici'),
  admin: { group: 'Sistem', useAsTitle: 'date', defaultColumns: ['place', 'date', 'imsak', 'aksam', 'source'] },
  indexes: [{ fields: ['place', 'date'], unique: true }],
  fields: [
    {
      name: 'place',
      label: 'Yer',
      type: 'select',
      required: true,
      // Battalgazi ve Yeşilyurt tek yer olarak "Merkez" gösterilir (docs/07 → "İlçe ve yer kodları"); toplam 12 yer.
      options: [{ label: 'Merkez (Battalgazi · Yeşilyurt)', value: 'merkez' }, ...ILCELER.filter((i) => i.value !== 'battalgazi' && i.value !== 'yesilyurt')],
    },
    { name: 'date', label: 'Tarih (YYYY-MM-DD)', type: 'text', required: true, index: true },
    vakitAlani('imsak', 'İmsak'),
    vakitAlani('gunes', 'Güneş'),
    vakitAlani('ogle', 'Öğle'),
    vakitAlani('ikindi', 'İkindi'),
    vakitAlani('aksam', 'Akşam'),
    vakitAlani('yatsi', 'Yatsı'),
    {
      name: 'source',
      label: 'Kaynak',
      type: 'select',
      required: true,
      options: [
        { label: 'Diyanet', value: 'diyanet' },
        { label: 'Aladhan', value: 'aladhan' },
      ],
    },
  ],
}
