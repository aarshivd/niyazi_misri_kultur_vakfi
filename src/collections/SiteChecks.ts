import type { CollectionConfig } from 'payload'
import { sistemOkumaErisimi } from '@/access/icerik'

// docs/06 → `site-checks` · Denetim sonuçları. Yalnızca `siteDenetimi` işi yazar (`overrideAccess`); yönetici ve editör okur, kimse değiştiremez.
// Son 60 çalışma tutulur (iş temizler). Bulgularda kişisel veri ve koordinat değeri yoktur: yalnızca adres, kısa ad ve düzeltme bağlantısı.
export const SiteChecks: CollectionConfig = {
  slug: 'site-checks',
  labels: { singular: 'Denetim sonucu', plural: 'Denetim sonuçları' },
  access: sistemOkumaErisimi('editor-ve-yonetici'),
  lockDocuments: false,
  defaultSort: '-startedAt',
  admin: {
    group: 'Sistem',
    useAsTitle: 'startedAt',
    defaultColumns: ['startedAt', 'result', 'finishedAt'],
    description: 'Her gece siteyi kendi içinden tarayan denetimin sonuçları. Son 60 çalışma tutulur; bulguların düzeltme yolları Site durumu ekranındadır.',
  },
  fields: [
    { name: 'startedAt', label: 'Başlangıç', type: 'date', required: true, index: true, admin: { description: 'Gece denetiminin başladığı an.' } },
    { name: 'finishedAt', label: 'Bitiş', type: 'date', admin: { description: 'Gece denetiminin bittiği an.' } },
    {
      name: 'result',
      label: 'Sonuç',
      type: 'select',
      required: true,
      index: true,
      admin: { description: 'Temiz: hata yok (uyarı ve bilgi olabilir). Tarama eksik kaldı: sayfa veya bulgu sınırı aşıldı. Hata var: en az bir hata bulundu.' },
      options: [
        { label: 'Temiz', value: 'clean' },
        { label: 'Tarama eksik kaldı', value: 'warning' },
        { label: 'Hata var', value: 'error' },
      ],
    },
    {
      name: 'findings',
      label: 'Bulgular',
      type: 'array',
      admin: { description: 'Denetimde bulunan sorunlar; her satırda ne bulunduğu, nasıl düzeltileceği ve düzeltme bağlantısı vardır.' },
      fields: [
        { name: 'check', label: 'Kontrol', type: 'text', required: true, admin: { description: 'Bulguyu üreten kontrolün adı (tarama bulguları "tarama-" ile başlar).' } },
        {
          name: 'level',
          label: 'Seviye',
          type: 'select',
          required: true,
          admin: { description: 'Bulgunun önemi: hata, uyarı veya bilgi.' },
          options: [
            { label: 'Hata', value: 'error' },
            { label: 'Uyarı', value: 'warning' },
            { label: 'Bilgi', value: 'info' },
          ],
        },
        { name: 'message', label: 'Ne bulundu', type: 'text', required: true, admin: { description: 'Sorunun kısa açıklaması.' } },
        { name: 'url', label: 'Adres', type: 'text', admin: { description: 'Sorunun görüldüğü sayfa adresi (koordinat veya kişisel veri içermez).' } },
        { name: 'fix', label: 'Nasıl düzeltilir', type: 'text', admin: { description: 'Önerilen çözüm.' } },
        { name: 'adminUrl', label: 'Düzeltme bağlantısı', type: 'text', admin: { description: 'Sorunu düzeltmek için açılacak panel adresi.' } },
      ],
    },
    { name: 'stats', label: 'Sayılar', type: 'json', admin: { description: 'Taranan sayfa, bağlantı ve görsel sayıları ile bulgu sayıları.' } },
  ],
}
