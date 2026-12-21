// `beforeChange` (zincirin İLK kancası): kaydın işlemden ÖNCEKİ yayındaki sürümünü bağlama yazar.
// Sonraki kancalar ("değişti" denetimi, kısa ad geçmişi, yenileme kararı) bunu kullanır; `afterChange`'te artık ana satır güncellenmiş olur.
import type { CollectionBeforeChangeHook, GlobalBeforeChangeHook } from 'payload'
import { yayindakiKayit, yayindakiTekil } from '@/lib/yayindaki'
import { kayitAnahtari, yayindakiOnceAl, yayindakiOnceYaz } from './baglam'

export const yayindakiOnceKancasi: CollectionBeforeChangeHook = async ({ collection, context, originalDoc, req }) => {
  const id = originalDoc?.id as string | number | undefined
  const anahtar = kayitAnahtari(collection.slug, id)
  if (yayindakiOnceAl(context, anahtar)) return
  if (id === undefined) {
    yayindakiOnceYaz(context, anahtar, { belge: null, copteydi: false })
    return
  }
  const belge = await yayindakiKayit({ payload: req.payload, req }, collection.slug, id)
  yayindakiOnceYaz(context, anahtar, { belge, copteydi: !!belge?.deletedAt })
}

export const yayindakiOnceTekilKancasi: GlobalBeforeChangeHook = async ({ global, context, req }) => {
  const anahtar = kayitAnahtari(global.slug, 'tekil')
  if (yayindakiOnceAl(context, anahtar)) return
  const belge = await yayindakiTekil({ payload: req.payload, req }, global.slug)
  yayindakiOnceYaz(context, anahtar, { belge, copteydi: false })
}
