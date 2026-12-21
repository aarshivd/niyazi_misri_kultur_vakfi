import type { CollectionConfig } from 'payload'
import { sistemOkumaErisimi } from '@/access/icerik'

// docs/06 → `push-subscriptions` · Bildirim abonelikleri. Ziyaretçi uç noktası (/api/bildirim, görev 16) ekler ve siler; panelde
// yalnızca yönetici sayıyı görür. Taslaksızdır.
export const PushSubscriptions: CollectionConfig = {
  slug: 'push-subscriptions',
  labels: { singular: 'Bildirim aboneliği', plural: 'Bildirim abonelikleri' },
  access: sistemOkumaErisimi('yonetici'),
  admin: { group: 'Sistem', useAsTitle: 'locale', defaultColumns: ['locale', 'failures', 'lastSuccessAt', 'createdAt'] },
  fields: [
    { name: 'endpoint', label: 'Abonelik adresi', type: 'text', required: true, unique: true, index: true, admin: { hidden: true } },
    { name: 'keys', label: 'Anahtarlar', type: 'json', required: true, admin: { hidden: true } },
    {
      name: 'locale',
      label: 'Dil',
      type: 'select',
      defaultValue: 'tr',
      options: ['tr', 'en', 'ar', 'ku', 'zza'].map((v) => ({ label: v, value: v })),
    },
    { name: 'failures', label: 'Başarısız gönderim sayısı', type: 'number', defaultValue: 0 },
    { name: 'lastSuccessAt', label: 'Son başarılı gönderim', type: 'date' },
  ],
}
