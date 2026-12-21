import { metin } from '@/fields/ortak'
import { icerikKoleksiyonu } from './icerik-koleksiyonu'

// docs/06 → `calendar-notes` · Takvim notları (Programlar takviminde ilgili günün başlığına not kutusu ekler)
export const CalendarNotes = icerikKoleksiyonu({
  slug: 'calendar-notes',
  etiket: { tekil: 'Takvim notu', cogul: 'Takvim notları' },
  grup: 'İçerik',
  baslikAlani: 'title',
  varsayilanSutunlar: ['title', 'date', '_status', 'translationStatus'],
  etkiHedefi: 'calendar-notes',
  seedKey: true,
  ceviriDurumu: false,
  alanlar: [
    {
      name: 'date',
      label: 'Tarih',
      type: 'date',
      required: true,
      admin: { date: { pickerAppearance: 'dayOnly', displayFormat: 'dd.MM.yyyy' }, description: 'Notun gösterileceği gün.' },
    },
    metin('calendar-notes.title', { name: 'title', label: 'Başlık', required: true, localized: true }),
    metin('calendar-notes.description', { name: 'description', label: 'Açıklama', localized: true }),
  ],
})
