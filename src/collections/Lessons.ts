import { gorselAlani, iliskiAlani, kosulluZorunlu } from '@/fields/alanlar'
import { metin, dizi, timeField } from '@/fields/ortak'
import { icerikKoleksiyonu } from './icerik-koleksiyonu'

type Veri = Record<string, unknown>
const haftalik = (v: Veri) => v.period === 'haftalik'
const aylik = (v: Veri) => v.period === 'aylik'
const donemlik = (v: Veri) => v.period === 'donemlik'

// docs/06 → `lessons` · Dersler
export const Lessons = icerikKoleksiyonu({
  slug: 'lessons',
  etiket: { tekil: 'Ders', cogul: 'Dersler' },
  grup: 'İçerik',
  baslikAlani: 'title',
  varsayilanSutunlar: ['title', 'type', 'period', 'madrasa', '_status', 'active', 'translationStatus'],
  etkiHedefi: 'lessons',
  kisaAd: { kaynak: 'title', oncekiler: true },
  aramaMetni: (b) => [b.title, b.book],
  alanlar: [
    metin('lessons.title', { name: 'title', label: 'Ders adı', required: true, localized: true }),
    {
      name: 'type',
      label: 'Ders türü',
      type: 'select',
      required: true,
      options: [
        { label: 'Umumi ders', value: 'umumi' },
        { label: 'Mahalle / cemaat dersi', value: 'mahalle' },
        { label: 'Gençlik / öğrenci', value: 'genclik' },
        { label: "Kur'an-ı Kerim", value: 'kuran' },
      ],
      admin: { description: 'Dersin türü; Programlar sayfasındaki süzgeç ve rozet bu seçime göre belirlenir.' },
    },
    {
      name: 'period',
      label: 'Dönem',
      type: 'select',
      required: true,
      defaultValue: 'haftalik',
      options: [
        { label: 'Haftalık (her hafta)', value: 'haftalik' },
        { label: 'Aylık (belirli bir güne bağlı)', value: 'aylik' },
        { label: 'Dönemlik (birkaç haftalık program)', value: 'donemlik' },
      ],
      admin: { description: 'Haftalık: her hafta aynı gün. Aylık: ayın belirli bir günü. Dönemlik: başlangıç ve bitiş tarihli birkaç haftalık program.' },
    },
    {
      name: 'day',
      label: 'Gün',
      type: 'select',
      options: [
        { label: 'Pazartesi', value: 'pzt' },
        { label: 'Salı', value: 'sal' },
        { label: 'Çarşamba', value: 'car' },
        { label: 'Perşembe', value: 'per' },
        { label: 'Cuma', value: 'cum' },
        { label: 'Cumartesi', value: 'cmt' },
        { label: 'Pazar', value: 'paz' },
      ],
      admin: { condition: (_, kardes) => (kardes as Veri).period === 'haftalik', description: 'Haftalık derste dersin yapıldığı gün.' },
      validate: kosulluZorunlu(haftalik, 'Haftalık derste gün seçilmeli.'),
    },
    timeField({
      name: 'time',
      label: 'Saat',
      admin: {
        condition: (_, kardes) => (kardes as Veri).period === 'haftalik' || (kardes as Veri).period === 'aylik',
        description: 'Haftalık ve aylık derste başlangıç saati (örn. 19.30).',
      },
      zorunluKosulu: (v) => haftalik(v) || aylik(v),
      zorunluMesaj: 'Haftalık ve aylık derste saat yazılmalı.',
    }),
    {
      name: 'date',
      label: 'Tarih',
      type: 'date',
      admin: {
        condition: (_, kardes) => (kardes as Veri).period === 'aylik',
        date: { pickerAppearance: 'dayOnly', displayFormat: 'dd.MM.yyyy' },
        description: 'Aylık dersin bu ayki tarihi.',
      },
      validate: kosulluZorunlu(aylik, 'Aylık derste tarih seçilmeli.'),
    },
    {
      type: 'row',
      fields: [
        {
          name: 'startDate',
          label: 'Başlangıç tarihi',
          type: 'date',
          admin: { description: 'Dönemlik programın ilk günü.', condition: (_, kardes) => (kardes as Veri).period === 'donemlik', date: { pickerAppearance: 'dayOnly', displayFormat: 'dd.MM.yyyy' } },
          validate: kosulluZorunlu(donemlik, 'Dönemlik derste başlangıç tarihi seçilmeli.'),
        },
        {
          name: 'endDate',
          label: 'Bitiş tarihi',
          type: 'date',
          admin: { description: 'Dönemlik programın son günü. Boş bırakılırsa açık uçlu sayılır.', condition: (_, kardes) => (kardes as Veri).period === 'donemlik', date: { pickerAppearance: 'dayOnly', displayFormat: 'dd.MM.yyyy' } },
        },
      ],
    },
    metin('lessons.timeText', {
      name: 'timeText',
      label: 'Zaman metni',
      localized: true,
      admin: { condition: (_, kardes) => (kardes as Veri).period === 'donemlik' },
    }),
    metin('lessons.durationText', {
      name: 'durationText',
      label: 'Süre metni',
      localized: true,
      admin: { condition: (_, kardes) => (kardes as Veri).period === 'donemlik' },
    }),
    iliskiAlani({
      name: 'madrasa',
      label: 'Medrese',
      relationTo: 'madrasas',
      adi: 'medrese',
      description: 'Dersin yapıldığı medrese. Dönemlik derste isteğe bağlıdır.',
    }),
    metin('lessons.placeText', { name: 'placeText', label: 'Yer metni', localized: true }),
    metin('lessons.book', { name: 'book', label: 'Okunan eser', localized: true }),
    metin('lessons.teacher', { name: 'teacher', label: 'Dersi veren' }),
    dizi('lessons.exceptions', {
      name: 'exceptions',
      label: 'İptal ve taşımalar',
      fields: [
        {
          name: 'date',
          label: 'Tarih',
          type: 'date',
          required: true,
          admin: { description: 'İptal edilen veya başka güne taşınan dersin asıl tarihi.', date: { pickerAppearance: 'dayOnly', displayFormat: 'dd.MM.yyyy' } },
        },
        {
          name: 'status',
          label: 'Durum',
          type: 'select',
          required: true,
          options: [
            { label: 'İptal', value: 'cancelled' },
            { label: 'Taşındı', value: 'moved' },
          ],
      admin: { description: 'Ders o gün yapılmayacaksa İptal, başka güne alındıysa Taşındı seçin.' },
        },
        {
          name: 'newDate',
          label: 'Yeni tarih',
          type: 'date',
          admin: { description: 'Taşınan dersin yapılacağı yeni gün.', condition: (_, kardes) => (kardes as Veri).status === 'moved', date: { pickerAppearance: 'dayOnly', displayFormat: 'dd.MM.yyyy' } },
          validate: kosulluZorunlu((v) => v.status === 'moved', 'Taşınan derste yeni tarih seçilmeli.'),
        },
        timeField({
          name: 'newTime',
          label: 'Yeni saat',
          admin: { description: 'Taşınan dersin yeni başlangıç saati (örn. 19.30). Boş bırakılırsa eski saat korunur.', condition: (_, kardes) => (kardes as Veri).status === 'moved' },
        }),
        metin('lessons.exceptions.note', { name: 'note', label: 'Not', localized: true }),
      ],
    }),
    gorselAlani('kart', {
      name: 'image',
      label: 'Ders görseli',
      description: 'Boşsa medresenin ilk fotoğrafı kullanılır. Kart görseli: önerilen 1200 × 900, en az 800 piksel genişlik.',
    }),
    {
      name: 'featuredEvent',
      label: 'Yaklaşan etkinliklerde göster',
      type: 'checkbox',
      defaultValue: false,
      admin: { description: 'Duyurular sayfasının yan sütunundaki "Yaklaşan etkinlikler" listesinde görünür.' },
    },
    {
      name: 'active',
      label: 'Aktif',
      type: 'checkbox',
      defaultValue: true,
      admin: { position: 'sidebar', description: 'Pasif ders sitede hiçbir yerde görünmez.' },
    },
  ],
})
