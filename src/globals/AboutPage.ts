import type { Field } from 'payload'
import { tekilIcerikErisimi } from '@/access/icerik'
import { gorselAlani, icAdresAlani } from '@/fields/alanlar'
import { dizi, metin, uzunMetin } from '@/fields/ortak'
import { SIMGE_SECENEKLERI, type SimgeAdi } from '@/lib/simgeler'
import { tekilKayit } from './tekil-kayit'

// docs/06 → simge seti (principles ve risale topics aynı listeyi kullanır; liste `lib/simgeler.ts`'te)

const SIMGE_ETIKETLERI: Record<SimgeAdi, string> = {
  book: 'Kitap',
  lamp: 'Kandil',
  mosque: 'Cami',
  users: 'Topluluk',
  star: 'Yıldız',
  mushaf: 'Mushaf',
  sun: 'Güneş',
  shield: 'Kalkan',
  grad: 'Öğrenci',
  user: 'Kişi',
  cal: 'Takvim',
  pin: 'Konum',
  globe: 'Küre',
}

type SimgeAlaniAyari = { ad?: string; etiket?: string; zorunlu?: boolean; aciklama?: string; kosul?: (veri: unknown, kardes: unknown) => boolean }

// `zorunlu: false` iken alan isteğe bağlıdır; boşsa bileşen kendi öntanımlı simgesini kullanır.
export function simgeAlani(ayar: SimgeAlaniAyari = {}): Field {
  const { ad = 'icon', etiket = 'Simge', zorunlu = true, aciklama = 'Sitenin simge setinden bir simge.', kosul } = ayar
  return {
    name: ad,
    label: etiket,
    type: 'select',
    required: zorunlu,
    options: SIMGE_SECENEKLERI.map((v) => ({ label: SIMGE_ETIKETLERI[v], value: v })),
    admin: { description: aciklama, ...(kosul ? { condition: kosul } : {}) },
  }
}

// docs/06 → `about-page` · Vakfımız sayfası (tarihçe, kilometre taşları, ilkeler, hizmetler). Bölüm başlıkları arayüz metnidir.
export const AboutPage = tekilKayit({
  slug: 'about-page',
  etiket: 'Vakfımız sayfası',
  grup: 'Vakıf',
  erisim: tekilIcerikErisimi,
  etkiHedefi: 'about-page',
  alanlar: [
    { name: 'history', label: 'Tarihçe', type: 'richText', localized: true, admin: { description: 'Vakfın kısa tarihçesi; Vakfımız sayfasında görünür.' } },
    dizi('about-page.milestones', {
      name: 'milestones',
      label: 'Kilometre taşları',
      fields: [
        metin('about-page.milestones.yearLabel', { name: 'yearLabel', label: 'Yıl', required: true, localized: true, admin: { placeholder: '1618' } }),
        metin('about-page.milestones.text', { name: 'text', label: 'Metin', required: true, localized: true }),
      ],
    }),
    dizi('about-page.principles', {
      name: 'principles',
      label: 'İlkeler',
      fields: [
        simgeAlani(),
        metin('about-page.principles.title', { name: 'title', label: 'Başlık', required: true, localized: true }),
        uzunMetin('about-page.principles.text', { name: 'text', label: 'Metin', required: true, localized: true }),
      ],
    }),
    dizi('about-page.services', {
      name: 'services',
      label: 'Hizmetler',
      admin: { description: 'Hizmetler üçlü satırlarda görünür; 3 veya 6 hizmet düzeni tam doldurur.' },
      fields: [
        metin('about-page.services.title', { name: 'title', label: 'Başlık', required: true, localized: true }),
        metin('about-page.services.shortTitle', { name: 'shortTitle', label: 'Kısa başlık (ana sayfa kartı)', localized: true }),
        uzunMetin('about-page.services.description', { name: 'description', label: 'Açıklama', required: true, localized: true }),
        uzunMetin('about-page.services.shortDescription', { name: 'shortDescription', label: 'Kısa açıklama (ana sayfa kartı)', localized: true }),
        gorselAlani('kart', { name: 'image', label: 'Görsel' }),
        metin('about-page.services.linkLabel', { name: 'linkLabel', label: 'Bağlantı yazısı', localized: true }),
        icAdresAlani({ name: 'href', label: 'Bağlantı adresi', description: 'Dil öneki otomatik eklenir (örn. /programlar).' }),
        { name: 'showOnHome', label: 'Ana sayfada göster', type: 'checkbox', defaultValue: false, admin: { description: 'İşaretlenirse hizmet ana sayfadaki hizmetler bölümünde de gösterilir.' } },
      ],
    }),
  ],
})
