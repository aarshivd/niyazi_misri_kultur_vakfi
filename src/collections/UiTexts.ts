import { yoneticiErisimi } from '@/access/icerik'
import { varsayilanKaydiKancasi } from '@/hooks/arayuz-metni'
import { arayuzAnahtariVarMi } from '@/lib/arayuz-anahtarlari'
import { icerikKoleksiyonu } from './icerik-koleksiyonu'

// docs/06 → `ui-texts` · Arayüz metinleri: dil dosyalarındaki (src/messages/*.json) öntanımlı metinlerin panelden DEĞİŞTİRİLEN hâlleri.
// Yalnızca yönetici. Okurken dil yedeği KAPALIDIR (`fallbackLocale: false`): İngilizce değişiklik yoksa İngilizce öntanımlı metin
// kullanılır, Türkçe değişiklik değil. Doğrulama (ICU, yer tutucu, etiket, uzunluk): `lib/arayuz-dogrulama.ts` (kural `arayuzMetniKurallari`); gezgin: `UiTextExplorer`.
export const UiTexts = icerikKoleksiyonu({
  slug: 'ui-texts',
  etiket: { tekil: 'Arayüz metni', cogul: 'Arayüz metinleri' },
  grup: 'Site',
  baslikAlani: 'key',
  varsayilanSutunlar: ['key', 'value', 'note', '_status'],
  etkiHedefi: 'ui-texts',
  ceviriDurumu: false,
  alanlar: [
    {
      name: 'key',
      label: 'Metin anahtarı',
      type: 'text',
      required: true,
      unique: true,
      index: true,
      // Oluşturulduktan sonra salt okunur.
      access: { update: () => false },
      validate: (deger: unknown) => {
        if (typeof deger !== 'string' || deger === '') return 'Metin anahtarı seçilmeli.'
        return arayuzAnahtariVarMi(deger) || 'Bu anahtar sitedeki arayüz metinleri arasında yok.'
      },
      admin: {
        description: 'Değiştirilecek metnin anahtarı (örn. home.hero.lead). Oluşturulduktan sonra değiştirilemez.',
        components: { Field: '/panel/bilesenler/UiTextKeyField#UiTextKeyField' },
      },
    },
    {
      name: 'value',
      label: 'Yeni metin',
      type: 'textarea',
      localized: true,
      admin: {
        description: 'Sitede görünecek metin. Bir dilde boş bırakılırsa o dilin öntanımlı metni kullanılır.',
        components: { Description: '/panel/bilesenler/UiTextHint#UiTextHint' },
      },
    },
    { name: 'note', label: 'Neden değiştirildi?', type: 'text', admin: { description: 'İsteğe bağlı not.' } },
    {
      name: 'defaultAtSave',
      label: 'Kaydedildiği andaki öntanımlı metin',
      type: 'text',
      localized: true,
      admin: { hidden: true },
    },
    // "Varsayılana dön": bu metni çöp kutusuna atar, site koddaki öntanımlı metne döner (yalnızca yönetici).
    { name: 'varsayilanaDon', type: 'ui', admin: { position: 'sidebar', components: { Field: '/panel/bilesenler/ResetToDefault#ResetToDefault' } } },
  ],
  ek: {
    access: yoneticiErisimi,
    admin: { components: { beforeListTable: ['/panel/bilesenler/UiTextExplorer#UiTextExplorer'] } },
    hooks: { beforeChange: [varsayilanKaydiKancasi] },
  },
})
