import type { CollectionConfig } from 'payload'
import { sistemOkumaErisimi } from '@/access/icerik'
import { EYLEM_ETIKETLERI, GUNLUK_EYLEMLERI } from '@/lib/gunluk'

// docs/06 → `audit-logs` · Değişiklik günlüğü. Yalnızca kancalar yazar (`hooks/gunluk.ts`, `overrideAccess`); yönetici ve editör okur, kimse değiştiremez veya silemez
// (kalıcı silme gece denetimi içindir: 365 günden eskileri görev 19). Satırda DEĞER değil yalnızca değişen alan ADLARI durur (kişisel veri kopyalanmaz). Taslaksızdır.
export const AuditLogs: CollectionConfig = {
  slug: 'audit-logs',
  labels: { singular: 'Değişiklik günlüğü satırı', plural: 'Değişiklik günlüğü' },
  access: sistemOkumaErisimi('editor-ve-yonetici'),
  // Günlük satırları belge kilidi almaz (kimse düzenleyemez).
  lockDocuments: false,
  defaultSort: '-createdAt',
  admin: {
    group: 'Sistem',
    useAsTitle: 'docTitle',
    defaultColumns: ['createdAt', 'action', 'entity', 'docTitle', 'locale', 'userName', 'versionId'],
    description: 'Kimin neyi ne zaman değiştirdiği. Satırlar kendiliğinden yazılır; değerler değil yalnızca değişen alanların adları tutulur. Bir yıl saklanır.',
  },
  indexes: [{ fields: ['entity', 'docId'] }],
  fields: [
    {
      name: 'action',
      label: 'Eylem',
      type: 'select',
      required: true,
      index: true,
      options: GUNLUK_EYLEMLERI.map((e) => ({ label: EYLEM_ETIKETLERI[e], value: e })),
    },
    {
      name: 'entityType',
      label: 'Kayıt türü',
      type: 'select',
      defaultValue: 'collection',
      options: [
        { label: 'Koleksiyon', value: 'collection' },
        { label: 'Tekil kayıt', value: 'global' },
      ],
      admin: { hidden: true },
    },
    { name: 'entity', label: 'Kayıt', type: 'text', required: true, index: true },
    { name: 'docId', label: 'Kayıt kimliği', type: 'text', index: true },
    { name: 'docTitle', label: 'Başlık', type: 'text' },
    { name: 'locale', label: 'Dil', type: 'text' },
    { name: 'changedFields', label: 'Değişen alanlar', type: 'json' },
    { name: 'user', label: 'Kullanıcı', type: 'relationship', relationTo: 'users' },
    { name: 'userName', label: 'Kullanıcı adı', type: 'text' },
    {
      name: 'versionId',
      label: 'Sürüm',
      type: 'text',
      admin: { components: { Cell: '/panel/bilesenler/SurumHucresi#SurumHucresi' } },
    },
  ],
}
