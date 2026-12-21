import { kosulluZorunlu } from '@/fields/alanlar'
import { metin, uzunMetin } from '@/fields/ortak'
import { icerikKoleksiyonu } from './icerik-koleksiyonu'

type Veri = Record<string, unknown>
const arapcaGerekli = (v: Veri) => v.kind === 'ayet' || v.kind === 'hadis'

// docs/06 → `daily-quotes` · Günün sözleri. Seçim kuralı: tür başına `date = bugün` olan kayıt; yoksa o türün en son eklenen kaydı.
export const DailyQuotes = icerikKoleksiyonu({
  slug: 'daily-quotes',
  etiket: { tekil: 'Günün sözü', cogul: 'Günün sözleri' },
  grup: 'İçerik',
  baslikAlani: 'text',
  varsayilanSutunlar: ['text', 'kind', 'date', 'showInHero', '_status'],
  etkiHedefi: 'daily-quotes',
  seedKey: true,
  ceviriDurumu: false,
  alanlar: [
    {
      name: 'kind',
      label: 'Tür',
      type: 'select',
      required: true,
      options: [
        { label: 'Ayet', value: 'ayet' },
        { label: 'Hadis', value: 'hadis' },
        { label: 'Vecize', value: 'vecize' },
      ],
      admin: { description: 'Sözün türü; sitede rozet olarak görünür.' },
    },
    uzunMetin('daily-quotes.arabicText', {
      name: 'arabicText',
      label: 'Arapça metin',
      admin: {
        condition: (_, kardes) => (kardes as Veri).kind === 'ayet' || (kardes as Veri).kind === 'hadis',
        description: 'Ayet ve hadiste zorunludur; her dilde aynıdır. Önerilen 400, en fazla 600 karakter.',
      },
      validate: kosulluZorunlu(arapcaGerekli, 'Ayet ve hadiste Arapça metin yazılmalı.'),
    }),
    uzunMetin('daily-quotes.text', { name: 'text', label: 'Meal / vecize', required: true, localized: true }),
    metin('daily-quotes.source', { name: 'source', label: 'Kaynak', localized: true }),
    metin('daily-quotes.translationSource', { name: 'translationSource', label: 'Meal kaynağı' }),
    {
      name: 'date',
      label: 'Gösterileceği gün',
      type: 'date',
      admin: {
        date: { pickerAppearance: 'dayOnly', displayFormat: 'dd.MM.yyyy' },
        description: 'Boşsa söz havuzdan seçilir (türün en son eklenen kaydı).',
      },
    },
    {
      name: 'showInHero',
      label: 'Ana gösterimde göster',
      type: 'checkbox',
      defaultValue: false,
      admin: { description: 'Ana gösterimdeki "Günün vecizesi" kartı adayı.' },
    },
  ],
})
