import { SAYFA_BLOKLARI } from '@/blocks'
import { metin } from '@/fields/ortak'
import { diziSiniri } from '@/lib/icerik-sinirlari'
import { icerikKoleksiyonu } from './icerik-koleksiyonu'

// docs/06 → `pages` · Sayfalar (panelden kurulan yeni sayfalar: /[dil]/<kısa-ad>; üst menüye eklenmez)
export const Pages = icerikKoleksiyonu({
  slug: 'pages',
  etiket: { tekil: 'Sayfa', cogul: 'Sayfalar' },
  grup: 'İçerik',
  baslikAlani: 'title',
  varsayilanSutunlar: ['title', 'slug', '_status', 'translationStatus'],
  etkiHedefi: 'pages',
  kullanimKutusu: true,
  kisaAd: { kaynak: 'title', oncekiler: true, ayrilmis: true },
  // Arama metni başlığı ve ilk bloğun (sayfa başlığı) başlık ve girişini içerir.
  aramaMetni: (b) => {
    const ilk = (b.layout as { blockType?: string; title?: string; lead?: string }[] | undefined)?.[0]
    return [b.title, ilk?.blockType === 'pageHero' ? ilk.title : undefined, ilk?.blockType === 'pageHero' ? ilk.lead : undefined]
  },
  alanlar: [
    metin('pages.title', { name: 'title', label: 'Sayfa adı', required: true, localized: true }),
    {
      name: 'layout',
      label: 'Sayfa blokları',
      type: 'blocks',
      required: true,
      minRows: diziSiniri('pages.layout').enAz,
      maxRows: diziSiniri('pages.layout').enFazla,
      blocks: SAYFA_BLOKLARI,
      admin: {
        description:
          'Sayfa onaylı bloklardan kurulur. İlk blok "Sayfa başlığı" olmalıdır. En fazla 20 blok. Aynı zemin tonunda iki blok art arda gelirse uyarı verilir.',
      },
    },
  ],
})
