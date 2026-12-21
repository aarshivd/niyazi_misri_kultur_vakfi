import { gorselAlani, iliskiAlani } from '@/fields/alanlar'
import { metin, phoneField, uzunMetin } from '@/fields/ortak'
import { bildirimIsaretiniKoru } from '@/hooks/bildirim-isareti'
import { diziSiniri } from '@/lib/icerik-sinirlari'
import { icerikKoleksiyonu } from './icerik-koleksiyonu'

// docs/06 → `announcements` · Duyurular
export const Announcements = icerikKoleksiyonu({
  slug: 'announcements',
  etiket: { tekil: 'Duyuru', cogul: 'Duyurular' },
  grup: 'İçerik',
  baslikAlani: 'title',
  varsayilanSutunlar: ['title', 'category', 'publishedAt', '_status', 'pinned', 'translationStatus'],
  etkiHedefi: 'announcements',
  kullanimKutusu: true,
  kisaAd: { kaynak: 'title', oncekiler: true },
  aramaMetni: (b) => [b.title, b.excerpt],
  yayinTarihi: true,
  bildirim: true,
  alanlar: [
    metin('announcements.title', { name: 'title', label: 'Başlık', required: true, localized: true }),
    {
      name: 'category',
      label: 'Kategori',
      type: 'select',
      required: true,
      defaultValue: 'duyuru',
      options: [
        { label: 'Duyuru', value: 'duyuru' },
        { label: 'Kayıt', value: 'kayit' },
        { label: 'Etkinlik', value: 'etkinlik' },
        { label: 'Haber', value: 'haber' },
        { label: 'Faaliyet', value: 'faaliyet' },
      ],
      admin: { description: 'Duyurunun türü; listede ve süzgeçte bu adla görünür.' },
    },
    {
      name: 'publishedAt',
      label: 'Yayın tarihi',
      type: 'date',
      admin: {
        position: 'sidebar',
        date: { pickerAppearance: 'dayOnly', displayFormat: 'dd.MM.yyyy' },
        description: 'Listede ve duyuru sayfasında görünen tarih. Boş bırakılırsa yayınlandığı gün yazılır.',
      },
    },
    gorselAlani('kart', {
      name: 'coverImage',
      label: 'Kapak görseli',
      description: 'Boşsa duyuru desenli metin kartı olarak görünür. Kart görseli: önerilen 1200 × 900, en az 800 piksel genişlik.',
    }),
    uzunMetin('announcements.excerpt', { name: 'excerpt', label: 'Özet', localized: true }),
    { name: 'content', label: 'Duyuru metni', type: 'richText', localized: true, admin: { description: 'Duyurunun tam metni. Başlık ve özet ayrıca yazılır; buraya yalnızca ayrıntıyı yazın.' } },
    {
      name: 'pinned',
      label: 'Sabitle',
      type: 'checkbox',
      defaultValue: false,
      admin: { position: 'sidebar', description: 'Sabitlenen duyuru listenin başında ve ana sayfada öne çıkar.' },
    },
    {
      name: 'summary',
      label: 'Özet bilgi kutusu',
      type: 'group',
      admin: { description: 'Duyuru sayfasında yan kutuda görünür (kayıt duyurularında son başvuru, dönem, yer).' },
      fields: [
        {
          name: 'deadline',
          label: 'Son başvuru',
          type: 'date',
          admin: { description: 'Kayıt duyurularında son başvuru günü ve saati. Boş bırakılırsa gösterilmez.', date: { pickerAppearance: 'dayAndTime', displayFormat: 'dd.MM.yyyy HH:mm' } },
        },
        metin('announcements.summary.term', { name: 'term', label: 'Dönem', localized: true }),
        metin('announcements.summary.place', { name: 'place', label: 'Yer', localized: true }),
        phoneField({ name: 'phone', label: 'Telefon' }),
      ],
    },
    iliskiAlani({
      name: 'program',
      label: 'Kayıt programı',
      relationTo: 'registration-programs',
      adi: 'kayıt programı',
      description: 'Kayıt duyurusunda WhatsApp düğmesinin hangi programa gideceğini belirler.',
    }),
    iliskiAlani({ name: 'madrasa', label: 'Medrese', relationTo: 'madrasas', adi: 'medrese', description: 'İsteğe bağlı.' }),
    gorselAlani('kart', { name: 'gallery', label: 'Galeri', hasMany: true, maxRows: diziSiniri('announcements.gallery').enFazla }),
    {
      name: 'sendNotification',
      label: 'Yayınlanınca bildirim gönder',
      type: 'checkbox',
      defaultValue: false,
      admin: {
        position: 'sidebar',
        description: 'İşaretliyse duyuru yayınlanınca telefon bildirimi gönderilir (duyuru başına yalnızca bir kez).',
      },
    },
    {
      name: 'notificationSentAt',
      label: 'Bildirim gönderildi',
      type: 'date',
      access: { create: () => false, update: () => false },
      hooks: { beforeChange: [bildirimIsaretiniKoru] },
      admin: { description: 'Bildirimin ne zaman gönderildiğini gösterir; elle değiştirilmez.', position: 'sidebar', readOnly: true, date: { pickerAppearance: 'dayAndTime' } },
    },
    {
      name: 'whatsappMetni',
      type: 'ui',
      admin: { components: { Field: '/panel/bilesenler/WhatsappMetniKopyala#WhatsappMetniKopyala' } },
    },
  ],
})
