// Duyurular yan sütunu "Yaklaşan etkinlikler" (docs/04-sayfalar/06-duyurular.md): Dersler'den `featuredEvent` işaretli ve tarihi gelmemiş
// oturumlar, en yakından başlayarak. Oturum hesabı tek kaynaktan (`ders-takvimi.ts`). Sayfa ISR olduğundan sunucu birkaç aday verir,
// istemci tarihi geçeni eler ve ilk 3'ü gösterir.
import { siradakiOturum } from '@/lib/ders-takvimi'
import type { PublicDers } from '@/lib/public-dto'
import type { YaklasanEtkinlik } from './duyuru-verisi'

/** Sunucunun istemciye verdiği aday sayısı (görünen sayıdan fazla: bayat sayfada tarihi geçen elenince boşluk kalmasın). */
export const ETKINLIK_ADAYI = 6

export function yaklasanEtkinlikler(dersler: readonly PublicDers[], an: Date, adet = ETKINLIK_ADAYI): YaklasanEtkinlik[] {
  return dersler
    .filter((d) => d.featuredEvent)
    .flatMap((ders) => {
      const oturum = siradakiOturum(ders, an)
      return oturum ? [{ ders, oturum }] : []
    })
    .sort((a, b) => a.oturum.baslangic.getTime() - b.oturum.baslangic.getTime() || a.ders.slug.localeCompare(b.ders.slug))
    .slice(0, adet)
    .map(({ ders, oturum }) => ({
      slug: ders.slug,
      baslik: { text: ders.title.text, lang: ders.title.lang },
      gun: oturum.gun,
      an: oturum.baslangic.toISOString(),
      alt: [ders.madrasa?.name.text.trim() || ders.placeText?.text.trim(), oturum.saat].filter(Boolean).join(' · '),
    }))
}
