// Yenileme kancaları (docs/06 → "Yenileme tablosu"; docs/02 → "Anında yenileme"): kaydın YAYINDAKİ hâli değişince etkilenen adresler
// beş dilde yenilenir. Taslak ve otomatik kayıt yenilemez. Adresleri `lib/etki.ts` hesaplar, yenilemeyi `lib/yenile.ts` yapar.
import type {
  CollectionAfterChangeHook,
  CollectionAfterDeleteHook,
  GlobalAfterChangeHook,
} from 'payload'
import { etkilenenAdresler, type EtkiHedefi } from '@/lib/etki'
import { etkiVerisiTopla } from '@/lib/etki-veri'
import { yayindakiHalDegistiMi } from '@/lib/yenile-karari'
import { yenile } from '@/lib/yenile'
import type { Belge } from '@/lib/yayindaki'
import { kayitAnahtari, taslakKaydiMi, yayindakiOnceAl } from './baglam'

export function yenilemeKancasi(hedef: EtkiHedefi): CollectionAfterChangeHook {
  return async ({ collection, context, doc, req }) => {
    if (context.disableRevalidate) return doc
    const once =
      yayindakiOnceAl(context, kayitAnahtari(collection.slug, doc.id)) ?? yayindakiOnceAl(context, kayitAnahtari(collection.slug, undefined))
    const degisti = yayindakiHalDegistiMi(
      { yayindaydi: !!once?.belge, copteydi: !!once?.copteydi },
      { durum: doc._status, copte: !!doc.deletedAt },
      taslakKaydiMi(context),
    )
    if (!degisti) return doc
    try {
      const veri = await etkiVerisiTopla({ payload: req.payload, req }, hedef, doc as Belge, once?.belge ?? null)
      await yenile(req, etkilenenAdresler(hedef, veri))
    } catch (hata) {
      req.payload.logger.error(hata, 'Yenileme adresleri hesaplanamadı')
    }
    return doc
  }
}

export function silmeYenilemeKancasi(hedef: EtkiHedefi): CollectionAfterDeleteHook {
  return async ({ context, doc, req }) => {
    if (context.disableRevalidate) return doc
    // Yalnızca sitede görünen (yayındaki ve çöpte olmayan) kaydın kalıcı silinmesi sayfaları etkiler.
    if (doc._status !== 'published' || doc.deletedAt) return doc
    try {
      const veri = await etkiVerisiTopla({ payload: req.payload, req }, hedef, doc as Belge, doc as Belge)
      await yenile(req, etkilenenAdresler(hedef, veri))
    } catch (hata) {
      req.payload.logger.error(hata, 'Yenileme adresleri hesaplanamadı')
    }
    return doc
  }
}

export function tekilYenilemeKancasi(hedef: EtkiHedefi): GlobalAfterChangeHook {
  return async ({ context, doc, req }) => {
    if (context.disableRevalidate) return doc
    const once = yayindakiOnceAl(context, kayitAnahtari(hedef, 'tekil'))
    const degisti = yayindakiHalDegistiMi(
      { yayindaydi: !!once?.belge, copteydi: false },
      { durum: doc._status, copte: false },
      taslakKaydiMi(context),
    )
    if (!degisti) return doc
    await yenile(req, etkilenenAdresler(hedef))
    return doc
  }
}
