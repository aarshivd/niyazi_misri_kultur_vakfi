// Kullanılan kayıt korunur (docs/12 → "Kullanılan kayıt korunur"): sitede GÖRÜNEN bir kayıt (yayında, çöp kutusunda değil) başka yayındaki kayıtlarca kullanılıyorsa
// çöpe atılamaz, yayından kaldırılamaz, kalıcı silinemez. Payload'da çöpe atma bir güncellemedir (`deletedAt` dolar); bu yüzden koruma `beforeChange`'te, kalıcı silme
// `beforeDelete`'tedir. Yayından kaldırma `{ _status: 'draft' }` + `draft` bayrağı YOK ile gelir (hooks/baglam.ts). Hata ilk beş kullanan kaydı adlarıyla verir (400).
// Seed ve Acil kaldır (`context.emergencyRemove`) muaftır.
import { APIError } from 'payload'
import type { CollectionBeforeChangeHook, CollectionBeforeDeleteHook, Payload } from 'payload'
import { kullanimMesaji } from '@/lib/iliski-mesaji'
import { kullanimlariBul, type KullanimHedefi } from '@/lib/iliskiler'
import type { Belge } from '@/lib/yayindaki'
import { istekBilgisiAl, kayitAnahtari, yayindakiOnceAl } from './baglam'

// Kullanım haritası hedefi: kaydın kimliği ve (Sayfalar, Duyurular) adres eşleşmesi için güncel + eski kısa adları.
export function hedefiHazirla(koleksiyon: string, belge: Belge): KullanimHedefi {
  const adlar = [belge.slug, ...(((belge.previousSlugs as { slug?: string }[] | undefined) ?? []).map((s) => s.slug))].filter(
    (s): s is string => typeof s === 'string' && s !== '',
  )
  return { koleksiyon, id: belge.id as string | number, ...(adlar.length > 0 ? { adlar } : {}) }
}

export function turAdi(payload: Payload, koleksiyon: string): string {
  const etiket = payload.collections[koleksiyon as keyof typeof payload.collections]?.config.labels?.singular
  const metin = typeof etiket === 'string' ? etiket : koleksiyon
  return metin.toLocaleLowerCase('tr')
}

export const kullanimKorumasiKancasi: CollectionBeforeChangeHook = async ({ collection, context, data, originalDoc, req }) => {
  if (context.seed || context.emergencyRemove) return data
  const veri = data as Belge
  const id = (originalDoc as Belge | undefined)?.id as string | number | undefined
  if (id === undefined) return data
  const once = yayindakiOnceAl(context, kayitAnahtari(collection.slug, id))
  // Sitede görünmeyen kayıt (hiç yayınlanmamış veya zaten çöpte) başkalarının kullandığı bir şey değildir.
  if (!once?.belge || once.copteydi) return data

  const copeAtiliyor = !!veri.deletedAt
  // Yayından kaldırma: `_status: 'draft'`, `draft` bayrağı yok (taslak kaydı değil). Toplu yayından kaldırma ve zamanlanmış kaldırma da bu biçimdedir.
  const yayindanKaldiriliyor = veri._status === 'draft' && istekBilgisiAl(context)?.draft !== true && !copeAtiliyor
  if (!copeAtiliyor && !yayindanKaldiriliyor) return data

  const kullanimlar = await kullanimlariBul(req.payload, hedefiHazirla(collection.slug, { ...once.belge, id }), req)
  if (kullanimlar.length === 0) return data
  throw new APIError(kullanimMesaji(turAdi(req.payload, collection.slug), copeAtiliyor ? 'cope' : 'yayindan-kaldir', kullanimlar), 400)
}

export const kullanimKorumasiSilmeKancasi: CollectionBeforeDeleteHook = async ({ collection, context, id, req }) => {
  if (context.seed || context.emergencyRemove) return
  const belge = (await req.payload
    .findByID({ collection: collection.slug as never, id, depth: 0, trash: true, draft: false, overrideAccess: true, req })
    .catch(() => null)) as Belge | null
  if (!belge) return
  const kullanimlar = await kullanimlariBul(req.payload, hedefiHazirla(collection.slug, belge), req)
  if (kullanimlar.length === 0) return
  throw new APIError(kullanimMesaji(turAdi(req.payload, collection.slug), 'sil', kullanimlar), 400)
}
