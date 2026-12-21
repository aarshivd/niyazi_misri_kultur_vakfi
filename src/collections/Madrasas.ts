import { alanYalnizcaYonetici, alanYalnizcaYoneticiVeEditor } from '@/access/icerik'
import { gorselAlani } from '@/fields/alanlar'
import { dizi, metin, phoneField, uzunMetin } from '@/fields/ortak'
import { diziSiniri } from '@/lib/icerik-sinirlari'
import { ILCELER } from '@/lib/ilceler'
import { icerikKoleksiyonu } from './icerik-koleksiyonu'

// docs/06 → `madrasas` · Medreseler. Konum (`location`) GİZLİ alandır: yalnızca yönetici ve editör okur ve yazar, hiçbir DTO'ya girmez;
// `point` alanı ve PostGIS kullanılmaz (Payload'ın Postgres adaptörü bunun için PostGIS ister), mesafe uygulamada hesaplanır.
export const Madrasas = icerikKoleksiyonu({
  slug: 'madrasas',
  etiket: { tekil: 'Medrese', cogul: 'Medreseler' },
  grup: 'Medreseler ve kayıt',
  baslikAlani: 'name',
  varsayilanSutunlar: ['name', 'district', 'neighborhood', '_status', 'order', 'translationStatus'],
  etkiHedefi: 'madrasas',
  kullanimKutusu: true,
  kisaAd: { kaynak: 'name', oncekiler: true },
  aramaMetni: (b) => [b.name, b.neighborhood, b.cardTag],
  alanlar: [
    metin('madrasas.name', { name: 'name', label: 'Medrese adı', required: true, localized: true }),
    {
      name: 'district',
      label: 'İlçe',
      type: 'select',
      required: true,
      options: ILCELER.map((i) => ({ label: i.label, value: i.value })),
      admin: { description: 'Medresenin bulunduğu ilçe; kartlarda ve ilçe süzgecinde görünür.' },
    },
    metin('madrasas.neighborhood', { name: 'neighborhood', label: 'Mahalle', required: true }),
    {
      name: 'location',
      label: 'Konum (gizli)',
      type: 'group',
      access: alanYalnizcaYoneticiVeEditor,
      admin: {
        description:
          'Yalnızca yönetici ve editör görür. Sitede ve sayfa kaynağında hiçbir yerde görünmez; ziyaretçi yalnızca "Haritada aç" düğmesiyle haritalar uygulamasına yönlendirilir.',
      },
      fields: [
        {
          type: 'row',
          fields: [
            { name: 'lat', label: 'Enlem', type: 'number', min: -90, max: 90, admin: { description: 'Enlem (örn. 38.123456). Sitede hiçbir yerde görünmez.', step: 0.000001, placeholder: '38.123456' } },
            { name: 'lng', label: 'Boylam', type: 'number', min: -180, max: 180, admin: { description: 'Boylam (örn. 38.123456). Sitede hiçbir yerde görünmez.', step: 0.000001, placeholder: '38.123456' } },
          ],
        },
      ],
    },
    gorselAlani('kart', {
      name: 'photos',
      label: 'Fotoğraflar',
      required: true,
      hasMany: true,
      minRows: diziSiniri('madrasas.photos').enAz,
      maxRows: diziSiniri('madrasas.photos').enFazla,
      description:
        'İlk fotoğraf kartın ve panelin kapağı olur. 1–8 fotoğraf; kart görseli: önerilen 1200 × 900, en az 800 piksel genişlik. Hanım görünen fotoğraf kullanılmaz.',
    }),
    uzunMetin('madrasas.about', { name: 'about', label: 'Tanıtım', localized: true }),
    metin('madrasas.cardTag', { name: 'cardTag', label: 'Kart etiketi', localized: true }),
    metin('madrasas.cardTime', { name: 'cardTime', label: 'Kart zamanı', localized: true }),
    dizi('madrasas.services', {
      name: 'services',
      label: 'Bu medresede yapılan hizmetler',
      admin: { description: 'Boşsa hizmetler derslerden türetilir. En fazla 8 hizmet.' },
      fields: [
        metin('madrasas.services.name', { name: 'name', label: 'Hizmet adı', required: true, localized: true }),
        metin('madrasas.services.time', { name: 'time', label: 'Zamanı', localized: true }),
      ],
    }),
    metin('madrasas.contactName', { name: 'contactName', label: 'Sorumlu' }),
    {
      name: 'contactConsent',
      label: 'Sorumlunun adı ve numarası yayınlansın',
      type: 'checkbox',
      defaultValue: false,
      access: alanYalnizcaYonetici,
      admin: {
        position: 'sidebar',
        description:
          'Yalnızca yönetici değiştirir. İşaretli değilse sorumlunun adı ve numarası sitede gösterilmez (ilgili satır ve Ara / WhatsApp düğmeleri gizlenir).',
      },
    },
    phoneField({ name: 'phone', label: 'Telefon' }),
    phoneField({ name: 'whatsapp', label: 'WhatsApp' }),
    metin('madrasas.visitingHours', { name: 'visitingHours', label: 'Ziyaret saatleri', localized: true }),
    { name: 'order', label: 'Sıra', type: 'number', admin: { position: 'sidebar', description: 'Liste sırası (küçük olan önce).' } },
  ],
  ek: {
    // İkinci güvenlik katmanı: ders, duyuru veya Site ayarları bir medreseyi ilişkiden doldurduğunda yalnızca bu alanlar gelir;
    // `location` hiçbir doldurmada yer almaz.
    defaultPopulate: { slug: true, name: true, district: true, neighborhood: true },
  },
})
