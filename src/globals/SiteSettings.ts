import { tekilIcerikErisimi } from '@/access/icerik'
import { disAdresAlani, iliskiAlani, icAdresAlani } from '@/fields/alanlar'
import { dizi, emailMetinField, metin, phoneField, uzunMetin } from '@/fields/ortak'
import { tekilKayit } from './tekil-kayit'

// docs/06 → `site-settings` · Site ayarları (editör düzenler ve yayınlar). Görseller Görünüm ve düzen'dedir; diller ve yasal metinler
// Diller ve yasal metinler'dedir.
export const SiteSettings = tekilKayit({
  slug: 'site-settings',
  etiket: 'Site ayarları',
  grup: 'Site',
  erisim: tekilIcerikErisimi,
  etkiHedefi: 'site-settings',
  alanlar: [
    {
      name: 'contact',
      label: 'İletişim',
      type: 'group',
      fields: [
        phoneField({ name: 'phone', label: 'Genel telefon' }),
        phoneField({ name: 'whatsapp', label: 'Genel WhatsApp hattı' }),
        emailMetinField({ name: 'email', label: 'E-posta' }),
      ],
    },
    iliskiAlani({
      name: 'headquarters',
      label: 'Vakıf merkezi',
      relationTo: 'madrasas',
      adi: 'medrese',
      description: 'Vakıf merkezi olan medrese; alt bilgideki ilçe-mahalle ve "Haritada aç" buradan gelir. Konumu sayfalarda gösterilmez.',
    }),
    dizi('site-settings.visitingHours', {
      name: 'visitingHours',
      label: 'Ziyaret saatleri',
      fields: [
        metin('site-settings.visitingHours.label', { name: 'label', label: 'Gün', required: true, localized: true }),
        metin('site-settings.visitingHours.hours', { name: 'hours', label: 'Saat', required: true, localized: true }),
      ],
    }),
    {
      name: 'social',
      label: 'Sosyal medya',
      type: 'group',
      admin: { description: 'Boş bırakılanlar sitede gösterilmez. Adresler https:// ile başlamalı.' },
      fields: [
        disAdresAlani({ name: 'youtube', label: 'YouTube' }),
        disAdresAlani({ name: 'instagram', label: 'Instagram' }),
        disAdresAlani({ name: 'x', label: 'X' }),
        disAdresAlani({ name: 'facebook', label: 'Facebook' }),
      ],
    },
    disAdresAlani({ name: 'whatsappChannel', label: 'WhatsApp kanalı', description: 'Kanal bağlantısı. Boşsa "WhatsApp Kanalına Katıl" düğmesi gizlenir.' }),
    {
      name: 'topStrip',
      label: 'Üst şerit',
      type: 'group',
      admin: { description: 'Sayfaların en üstünde görünen duyuru şeridi.' },
      fields: [
        { name: 'active', label: 'Şerit açık', type: 'checkbox', defaultValue: false, admin: { description: 'İşaretlenirse üst şerit sitenin en üstünde görünür.' } },
        metin('site-settings.topStrip.text', { name: 'text', label: 'Şerit yazısı', localized: true }),
        metin('site-settings.topStrip.linkText', { name: 'linkText', label: 'Bağlantı yazısı', localized: true }),
        icAdresAlani({ name: 'link', label: 'Bağlantı adresi' }),
        {
          name: 'endDate',
          label: 'Bitiş tarihi',
          type: 'date',
          admin: {
            date: { pickerAppearance: 'dayOnly', displayFormat: 'dd.MM.yyyy' },
            description: 'Bu günden sonra şerit kendiliğinden kalkar.',
          },
        },
      ],
    },
    disAdresAlani({ name: 'promoVideo', label: 'Tanıtım filmi (YouTube adresi)', description: 'https://www.youtube.com/watch?v=… biçiminde. Boşsa film kartı gizlenir.' }),
    metin('site-settings.educationTerm', { name: 'educationTerm', label: 'Eğitim dönemi', admin: { placeholder: '2026–2027' } }),
    dizi('site-settings.faq', {
      name: 'faq',
      label: 'Sık sorulan sorular',
      fields: [
        metin('site-settings.faq.question', { name: 'question', label: 'Soru', required: true, localized: true }),
        uzunMetin('site-settings.faq.answer', { name: 'answer', label: 'Cevap', required: true, localized: true }),
      ],
    }),
    {
      name: 'meta',
      label: 'Arama motoru',
      type: 'group',
      fields: [
        uzunMetin('seo.description', {
          name: 'description',
          label: 'Varsayılan sayfa açıklaması',
          localized: true,
          admin: { rows: 3 },
        }),
      ],
    },
  ],
})
