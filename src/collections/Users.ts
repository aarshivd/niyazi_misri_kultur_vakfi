import type { CollectionConfig } from 'payload'
import { alanYalnizcaYonetici, kullaniciErisimi } from '@/access/icerik'
import { ilkKullaniciYonetici } from '@/hooks/ilk-kullanici'

// docs/06 → `users` · Kullanıcılar. Kullanıcıları yalnızca yönetici yönetir; herkes kendi kaydını görür.
export const Users: CollectionConfig = {
  slug: 'users',
  labels: { singular: 'Kullanıcı', plural: 'Kullanıcılar' },
  access: kullaniciErisimi,
  admin: {
    group: 'Sistem',
    useAsTitle: 'name',
    defaultColumns: ['name', 'email', 'role', 'languages'],
  },
  auth: {
    maxLoginAttempts: 5,
    lockTime: 10 * 60 * 1000,
  },
  hooks: { beforeChange: [ilkKullaniciYonetici] },
  fields: [
    { name: 'name', label: 'Ad soyad', type: 'text', required: true, admin: { description: 'Panelde ve değişiklik günlüğünde görünen ad.' } },
    {
      name: 'role',
      label: 'Rol',
      type: 'select',
      required: true,
      defaultValue: 'editor',
      saveToJWT: true,
      access: alanYalnizcaYonetici,
      options: [
        { label: 'Yönetici', value: 'admin' },
        { label: 'Editör', value: 'editor' },
        { label: 'Çevirmen', value: 'translator' },
      ],
      admin: {
        description:
          'Yönetici her şeyi yapar. Editör içeriği düzenler ve yayınlar. Çevirmen yalnızca seçili dillerde çeviri taslağı yazar.',
      },
    },
    {
      name: 'languages',
      label: 'Çevirebileceği diller',
      type: 'select',
      hasMany: true,
      saveToJWT: true,
      access: alanYalnizcaYonetici,
      options: [
        { label: 'English', value: 'en' },
        { label: 'العربية', value: 'ar' },
        { label: 'Kurdî', value: 'ku' },
        { label: 'Zazakî', value: 'zza' },
      ],
      admin: {
        condition: (_, kardes) => (kardes as { role?: string }).role === 'translator',
        description: 'Çevirmen yalnızca bu dillerde taslak yazabilir.',
      },
    },
  ],
}
