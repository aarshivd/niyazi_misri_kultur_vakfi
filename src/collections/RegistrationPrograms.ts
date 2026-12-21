import { gorselAlani, iliskiAlani } from '@/fields/alanlar'
import { metin, uzunMetin } from '@/fields/ortak'
import { icerikKoleksiyonu } from './icerik-koleksiyonu'

// docs/06 → `registration-programs` · Kayıt programları (Kur'an-ı Kerim, Üniversite, Lise)
export const RegistrationPrograms = icerikKoleksiyonu({
  slug: 'registration-programs',
  etiket: { tekil: 'Kayıt programı', cogul: 'Kayıt programları' },
  grup: 'Medreseler ve kayıt',
  baslikAlani: 'title',
  varsayilanSutunlar: ['title', 'key', 'status', 'deadline', '_status', 'order'],
  etkiHedefi: 'registration-programs',
  kullanimKutusu: true,
  ceviriDurumu: false,
  alanlar: [
    {
      name: 'key',
      label: 'Program anahtarı',
      type: 'select',
      required: true,
      unique: true,
      index: true,
      options: [
        { label: "Kur'an-ı Kerim", value: 'kuran' },
        { label: 'Üniversite', value: 'universite' },
        { label: 'Lise', value: 'lise' },
      ],
      admin: { description: 'Sitede adres parametresi olarak kullanılır (?program=kuran).' },
    },
    metin('registration-programs.tabLabel', { name: 'tabLabel', label: 'Sekme adı', required: true, localized: true }),
    metin('registration-programs.title', { name: 'title', label: 'Başlık', required: true, localized: true }),
    metin('registration-programs.subtitle', { name: 'subtitle', label: 'Alt başlık', localized: true }),
    {
      name: 'status',
      label: 'Kayıt durumu',
      type: 'select',
      // `status` alanının enum adı taslak sistemin `_status` enum'uyla çakışırdı (enum_registration_programs_status).
      enumName: 'enum_registration_programs_kayit_durumu',
      required: true,
      defaultValue: 'open',
      options: [
        { label: 'Açık', value: 'open' },
        { label: 'Kapalı', value: 'closed' },
      ],
      admin: { description: 'Kayıt açıksa başvuru bilgileri gösterilir; kapalıysa yalnızca durum rozeti görünür.' },
    },
    metin('registration-programs.statusText', { name: 'statusText', label: 'Durum yazısı', localized: true }),
    {
      name: 'statusTone',
      label: 'Rozet rengi',
      type: 'select',
      defaultValue: 'green',
      options: [
        { label: 'Yeşil', value: 'green' },
        { label: 'Sıcak (turuncu)', value: 'warm' },
      ],
      admin: { description: 'Durum rozetinin rengi (yeşil: açık, sarı: yakında, gri: kapalı).' },
    },
    {
      name: 'deadline',
      label: 'Son başvuru',
      type: 'date',
      admin: {
        date: { pickerAppearance: 'dayAndTime', displayFormat: 'dd.MM.yyyy HH:mm' },
        description: 'Geri sayım ve "Son başvuru" metni buradan biçimlenir (Europe/Istanbul saati).',
      },
    },
    metin('registration-programs.stamp', { name: 'stamp', label: 'Damga', localized: true }),
    gorselAlani('kart', { name: 'image', label: 'Kart görseli' }),
    {
      name: 'showHousingItem',
      label: '"Barınma ihtiyacınız varsa" maddesini göster',
      type: 'checkbox',
      defaultValue: false,
      admin: { description: 'Üniversite programında görüşmede barınma ihtiyacının belirtilebileceğini hatırlatır; barınma vaadi yazılmaz.' },
    },
    {
      name: 'showParentItem',
      label: '"Veli bilgisi" maddesini göster',
      type: 'checkbox',
      defaultValue: false,
      admin: { description: 'Lise programında görüşmeyi velinin yaptığını hatırlatır.' },
    },
    uzunMetin('registration-programs.registrationNote', { name: 'registrationNote', label: 'Kayıt notu', localized: true }),
    iliskiAlani({
      name: 'defaultContact',
      label: 'Varsayılan iletişim noktası',
      relationTo: 'contact-points',
      adi: 'iletişim noktası',
      description: 'Ana sayfa kayıt kartındaki düğmelerin gideceği sorumlu.',
    }),
    { name: 'order', label: 'Sıra', type: 'number', admin: { position: 'sidebar', description: 'Sekme sırası (küçük olan önce).' } },
  ],
})
