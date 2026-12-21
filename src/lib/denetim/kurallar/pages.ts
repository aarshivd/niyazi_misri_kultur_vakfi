// Sayfalar yayın kuralları (docs/12 → "Yeni sayfalar ve bloklar"). Saf fonksiyon: sunucu engelleri, denetim kutusu (görev 18) ve gece
// denetimi aynı bulguları üretir.
import { blokTonu } from '../../sayfa-bloklari'
import type { Bulgu } from '../tipler'

type Blok = { blockType?: string }

const BLOK_ADLARI: Record<string, string> = {
  pageHero: 'Sayfa başlığı',
  richText: 'Metin',
  imageText: 'Görsel ve metin',
  cards: 'Kartlar',
  steps: 'Adımlar',
  faq: 'Sık sorulanlar',
  callToAction: 'Çağrı bandı',
  quote: 'Söz',
  contactBox: 'İletişim kutusu',
  lessonList: 'Ders listesi',
  announcementList: 'Duyuru listesi',
}

const ad = (tur: string | undefined) => (tur !== undefined ? (BLOK_ADLARI[tur] ?? tur) : 'Blok')

export function sayfaBlokKurallari(layout: unknown): Bulgu[] {
  const bloklar = (Array.isArray(layout) ? layout : []) as Blok[]
  const bulgular: Bulgu[] = []
  if (bloklar.length === 0) return bulgular

  if (bloklar[0]?.blockType !== 'pageHero') {
    bulgular.push({
      seviye: 'engel',
      kod: 'ilk-blok-baslik',
      mesaj: 'Sayfanın ilk bloğu "Sayfa başlığı" olmalı.',
      oneri: 'Sayfa başlığı bloğunu en üste taşıyın.',
      alan: 'layout.0',
    })
  }

  // Sayfa başlığı yalnızca en üstte durur: ikinci başlık ikinci `h1` üretir ve üst çubuğun altına girecek biçimde kurulduğu için düzeni bozar.
  bloklar.forEach((blok, sira) => {
    if (sira > 0 && blok.blockType === 'pageHero') {
      bulgular.push({
        seviye: 'engel',
        kod: 'tek-baslik-blogu',
        mesaj: 'Sayfada yalnızca bir "Sayfa başlığı" bloğu olabilir ve en üstte durmalı.',
        oneri: 'Bu bloğu silin veya "Metin" gibi başka bir blok kullanın.',
        alan: `layout.${sira}`,
      })
    }
  })

  // Aynı zemin tonunda iki blok art arda gelirse sayfa tek parça gibi görünür (uyarı: yayını durdurmaz, onay ister).
  for (let sira = 1; sira < bloklar.length; sira++) {
    const onceki = bloklar[sira - 1]
    const blok = bloklar[sira]
    if (!onceki || !blok) continue
    if (blokTonu(onceki.blockType) === blokTonu(blok.blockType)) {
      bulgular.push({
        seviye: 'uyari',
        kod: 'ayni-ton-art-arda',
        mesaj: `"${ad(onceki.blockType)}" ve "${ad(blok.blockType)}" blokları art arda aynı zemin tonunda.`,
        oneri: 'Araya karşıt tonlu bir blok koyun (koyu ve açık bloklar dönüşümlü görünür).',
        alan: `layout.${sira}`,
      })
    }
  }
  return bulgular
}
