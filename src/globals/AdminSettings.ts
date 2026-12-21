import { yoneticiYazarErisimi } from '@/access/icerik'
import { tekilKayit } from './tekil-kayit'

// docs/06 → `admin-settings` · Diller ve yasal metinler (yalnızca yönetici yazar; editör okur; çevirmen göremez)
export const AdminSettings = tekilKayit({
  slug: 'admin-settings',
  etiket: 'Diller ve yasal metinler',
  grup: 'Site',
  erisim: yoneticiYazarErisimi,
  etkiHedefi: 'admin-settings',
  alanlar: [
    {
      name: 'languages',
      label: 'Yayındaki diller',
      type: 'group',
      admin: {
        description:
          'Türkçe her zaman açıktır. Bir dil, anadil kontrolü bitmeden açılmamalıdır; kapalı dilin adresi Türkçe karşılığına yönlenir.',
      },
      fields: [
        { name: 'en', label: 'English', type: 'checkbox', defaultValue: true, admin: { description: 'İşaretliyse dil sitede yayındadır ve dil menüsünde görünür.' } },
        { name: 'ar', label: 'العربية', type: 'checkbox', defaultValue: true, admin: { description: 'İşaretliyse dil sitede yayındadır ve dil menüsünde görünür.' } },
        { name: 'ku', label: 'Kurdî', type: 'checkbox', defaultValue: true, admin: { description: 'İşaretliyse dil sitede yayındadır ve dil menüsünde görünür.' } },
        { name: 'zza', label: 'Zazakî', type: 'checkbox', defaultValue: true, admin: { description: 'İşaretliyse dil sitede yayındadır ve dil menüsünde görünür.' } },
      ],
    },
    {
      name: 'legal',
      label: 'Yasal metinler',
      type: 'group',
      admin: { description: 'Yayından önce hukukçu kontrolünden geçirilmelidir.' },
      fields: [
        { name: 'kvkk', label: 'KVKK aydınlatma metni', type: 'richText', localized: true, admin: { description: 'Alt bilgideki KVKK bağlantısının açtığı sayfanın metni.' } },
        { name: 'cookies', label: 'Çerez politikası', type: 'richText', localized: true, admin: { description: 'Alt bilgideki çerez politikası bağlantısının açtığı sayfanın metni.' } },
        { name: 'imprint', label: 'Künye', type: 'richText', localized: true, admin: { description: 'Alt bilgideki künye bağlantısının açtığı sayfanın metni.' } },
        {
          name: 'updatedAt',
          label: 'Son güncelleme tarihi',
          type: 'date',
          admin: { description: 'Yasal metinlerin sayfada yazan son güncelleme tarihi.', date: { pickerAppearance: 'dayOnly', displayFormat: 'dd.MM.yyyy' } },
        },
      ],
    },
  ],
})
