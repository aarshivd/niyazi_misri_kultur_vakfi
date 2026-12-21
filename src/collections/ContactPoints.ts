import { alanYalnizcaYonetici } from '@/access/icerik'
import { iliskiAlani } from '@/fields/alanlar'
import { metin, phoneField, uzunMetin } from '@/fields/ortak'
import { KAYIT_BOLGELERI } from '@/lib/ilceler'
import { icerikKoleksiyonu } from './icerik-koleksiyonu'

// docs/06 → `contact-points` · İletişim noktaları (bir program + bölge için kayıt sorumlusu)
export const ContactPoints = icerikKoleksiyonu({
  slug: 'contact-points',
  etiket: { tekil: 'İletişim noktası', cogul: 'İletişim noktaları' },
  grup: 'Medreseler ve kayıt',
  baslikAlani: 'role',
  varsayilanSutunlar: ['role', 'programs', 'regions', '_status', 'order'],
  etkiHedefi: 'contact-points',
  kullanimKutusu: true,
  seedKey: true,
  ceviriDurumu: false,
  alanlar: [
    metin('contact-points.role', { name: 'role', label: 'Görev', required: true, localized: true }),
    metin('contact-points.personName', { name: 'personName', label: 'Ad soyad' }),
    {
      name: 'publishConsent',
      label: 'Adı ve numarası yayınlansın',
      type: 'checkbox',
      defaultValue: false,
      access: alanYalnizcaYonetici,
      admin: {
        position: 'sidebar',
        description: 'Yalnızca yönetici değiştirir. İşaretli değilse ad ve kişisel numara gösterilmez; genel hat kullanılır.',
      },
    },
    iliskiAlani({ name: 'programs', label: 'Programlar', relationTo: 'registration-programs', adi: 'kayıt programı', hasMany: true, description: 'Bu kişinin kayıt görüşmesini yürüttüğü programlar; ziyaretçi programı seçince bu kişi gösterilir.' }),
    {
      name: 'regions',
      label: 'Bölgeler',
      type: 'select',
      hasMany: true,
      options: KAYIT_BOLGELERI.map((b) => ({ label: b.label, value: b.value })),
      admin: { description: 'Bu kişinin kayıt görüşmesini yürüttüğü bölgeler; ziyaretçi bölgesini seçince bu kişi gösterilir.' },
    },
    metin('contact-points.areaText', { name: 'areaText', label: 'Bölge metni', localized: true }),
    phoneField({ name: 'phone', label: 'Telefon' }),
    phoneField({ name: 'whatsapp', label: 'WhatsApp' }),
    metin('contact-points.hours', { name: 'hours', label: 'Görüşme saatleri', localized: true }),
    uzunMetin('contact-points.messageTemplate', {
      name: 'messageTemplate',
      label: 'Hazır WhatsApp mesajı',
      localized: true,
      admin: {
        description:
          'WhatsApp düğmesine basınca açılan hazır mesaj. {program} ve {bolge} yer tutucuları kullanılabilir; boşsa öntanımlı mesaj gönderilir. Önerilen 240, en fazla 300 karakter.',
      },
    }),
    { name: 'order', label: 'Sıra', type: 'number', admin: { description: 'Liste sırası (küçük olan önce).', position: 'sidebar' } },
  ],
})
