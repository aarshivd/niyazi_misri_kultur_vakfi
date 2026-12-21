import { metin, uzunMetin } from '@/fields/ortak'
import { simgeAlani } from '@/globals/AboutPage'
import { icerikKoleksiyonu } from './icerik-koleksiyonu'

// docs/06 → `works` · Eser tanıtımları (yalnızca eser tanıtımı; Risale-i Nur metni yayımlanmaz — docs/05)
export const Works = icerikKoleksiyonu({
  slug: 'works',
  etiket: { tekil: 'Eser tanıtımı', cogul: 'Eser tanıtımları' },
  grup: 'İçerik',
  baslikAlani: 'name',
  varsayilanSutunlar: ['name', 'kind', 'showOnHome', 'order', '_status', 'translationStatus'],
  etkiHedefi: 'works',
  aramaMetni: (b) => [b.name, b.placeInCollection],
  seedKey: true,
  alanlar: [
    metin('works.name', { name: 'name', label: 'Eser adı', required: true, localized: true }),
    {
      name: 'kind',
      label: 'Tür',
      type: 'select',
      required: true,
      defaultValue: 'eser',
      options: [
        { label: 'Eser (Eserler bölümü)', value: 'eser' },
        { label: 'Başlangıç önerisi (Nereden başlamalı?)', value: 'baslangic' },
      ],
      admin: { description: 'Eserin türü; Risale-i Nur sayfasındaki gruplama bu seçime göre yapılır.' },
    },
    metin('works.placeInCollection', { name: 'placeInCollection', label: 'Külliyattaki yeri', localized: true }),
    uzunMetin('works.description', { name: 'description', label: 'Açıklama', localized: true }),
    metin('works.audience', {
      name: 'audience',
      label: 'Kime yönelik',
      localized: true,
      admin: { condition: (_, kardes) => (kardes as { kind?: string }).kind === 'baslangic' },
    }),
    simgeAlani({
      ad: 'audienceIcon',
      etiket: 'Kime yönelik simgesi',
      zorunlu: false,
      aciklama: 'Boşsa sıraya göre öntanımlı simge kullanılır.',
      kosul: (_, kardes) => (kardes as { kind?: string }).kind === 'baslangic',
    }),
    {
      name: 'coverColor',
      label: 'Kapak rengi',
      type: 'select',
      defaultValue: 'c1',
      options: ['c1', 'c2', 'c3', 'c4', 'c5', 'c6', 'c7', 'c8', 'c9'].map((v, i) => ({ label: `Renk ${i + 1}`, value: v })),
      admin: { description: 'Eser kapağının degrade rengi (onaylı tasarımdaki dokuz renkten biri).' },
    },
    {
      name: 'highlight',
      label: 'Öne çıkar',
      type: 'checkbox',
      defaultValue: false,
      admin: { description: 'Başlangıç önerilerinde büyük kart olarak görünür.' },
    },
    {
      name: 'showOnHome',
      label: 'Ana sayfada göster',
      type: 'checkbox',
      defaultValue: false,
      admin: { description: 'Ana sayfadaki eser ciltleri arasında yer alır (en fazla 5 eser).' },
    },
    { name: 'order', label: 'Sıra', type: 'number', admin: { description: 'Liste sırası (küçük olan önce).', position: 'sidebar' } },
  ],
})
