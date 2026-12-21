import { gorselAlani } from '@/fields/alanlar'
import { metin } from '@/fields/ortak'
import { icerikKoleksiyonu } from './icerik-koleksiyonu'

// docs/06 → `board-members` · Yönetim kurulu
export const BoardMembers = icerikKoleksiyonu({
  slug: 'board-members',
  etiket: { tekil: 'Yönetim kurulu üyesi', cogul: 'Yönetim kurulu' },
  grup: 'Vakıf',
  baslikAlani: 'name',
  varsayilanSutunlar: ['name', 'role', 'order', '_status'],
  etkiHedefi: 'board-members',
  seedKey: true,
  ceviriDurumu: false,
  alanlar: [
    metin('board-members.name', { name: 'name', label: 'Ad soyad', required: true }),
    metin('board-members.role', { name: 'role', label: 'Görev', localized: true }),
    gorselAlani('yonetimKurulu', { name: 'photo', label: 'Fotoğraf', description: 'İsteğe bağlı. Hanım görünen fotoğraf kullanılmaz. Önerilen 600 × 600, en az 400 piksel genişlik.' }),
    { name: 'order', label: 'Sıra', type: 'number', admin: { description: 'Liste sırası (küçük olan önce).', position: 'sidebar' } },
  ],
})
