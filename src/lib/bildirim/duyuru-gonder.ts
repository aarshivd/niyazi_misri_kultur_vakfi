// Duyuru bildirimi gönderimi (docs/08 → "Bildirim"; `jobs/bildirim-gonder.ts` çağırır).
//  - Duyuru başına yalnızca bir kez: önce `notificationSentAt` KOŞULLU yazılarak sahiplenilir (zaten doluysa hiçbir şey gönderilmez), sonra gönderilir.
//    Gönderim ortasında kesilirse bildirim bir daha denenmez (iki kez göndermekten iyidir); sahiplenme veritabanı düzeyindedir, sürüm/kanca üretmez.
//  - Abonelikler kimliğe göre 100'lük gruplar hâlinde okunur ve gönderilir; 404/410 silinir, öteki hatalarda `failures` artar (5'te silinir).
//  - Aboneliğe yazmalar `context: { disableRevalidate: true, fromJob: true }` taşır (sayfa yenilemesi ve yeni bildirim üretmez).
import type { Payload } from 'payload'
import { vapidAyari } from '../config'
import { DILLER, ONTANIMLI_DIL, type Dil } from '../dil-kodlari'
import { yayindakiKayit } from '../yayindaki'
import { bildirimGonder, type Abone } from './gonderici'
import { bildirimIcerigi } from './icerik'

export const GRUP_BOYUTU = 100
export const EN_FAZLA_BASARISIZLIK = 5

export type GonderimOzeti =
  | { durum: 'gonderildi'; gonderilen: number; silinen: number; hatali: number }
  | { durum: 'atlandi'; neden: 'vapid-yok' | 'yayinda-degil' | 'istenmedi' | 'zaten-gonderildi' | 'icerik-yok' }

const BAGLAM = { disableRevalidate: true, fromJob: true } as const

type AboneKaydi = { id: number | string; endpoint: string; keys: unknown; locale?: string | null; failures?: number | null }

function aboneKeys(keys: unknown): Abone['keys'] | null {
  if (!keys || typeof keys !== 'object') return null
  const { p256dh, auth } = keys as Record<string, unknown>
  return typeof p256dh === 'string' && typeof auth === 'string' ? { p256dh, auth } : null
}

export async function duyuruBildirimiGonder(payload: Payload, duyuruId: string, simdi: Date = new Date()): Promise<GonderimOzeti> {
  const vapid = vapidAyari()
  if (!vapid) {
    payload.logger.warn('Bildirim gönderilmedi: VAPID_PUBLIC_KEY, VAPID_PRIVATE_KEY veya VAPID_SUBJECT eksik')
    return { durum: 'atlandi', neden: 'vapid-yok' }
  }

  const duyuru = await yayindakiKayit({ payload }, 'announcements', duyuruId)
  if (!duyuru || duyuru.deletedAt) return { durum: 'atlandi', neden: 'yayinda-degil' }
  if (!duyuru.sendNotification) return { durum: 'atlandi', neden: 'istenmedi' }
  if (duyuru.notificationSentAt) return { durum: 'atlandi', neden: 'zaten-gonderildi' }

  // İçerik gönderimden ÖNCE hazırlanır: yayınlanamayacak (başlıksız) duyuru "gönderildi" işaretlenmez.
  const icerikler = new Map<Dil, string>()
  for (const dil of DILLER) {
    const icerik = bildirimIcerigi(duyuru, dil)
    if (icerik) icerikler.set(dil, JSON.stringify(icerik))
  }
  if (!icerikler.has(ONTANIMLI_DIL)) return { durum: 'atlandi', neden: 'icerik-yok' }

  // `atomic`: tek `UPDATE … WHERE notification_sent_at IS NULL … RETURNING`; eşleşme yoksa null (başka bir iş önce davrandı). Kanca ve sürüm üretmez.
  const sahiplenildi = await payload.db.updateOne({
    collection: 'announcements',
    where: { and: [{ id: { equals: duyuruId } }, { notificationSentAt: { exists: false } }] },
    data: { notificationSentAt: simdi.toISOString() },
    options: { atomic: true },
  })
  if (!sahiplenildi) return { durum: 'atlandi', neden: 'zaten-gonderildi' }

  let gonderilen = 0
  let silinen = 0
  let hatali = 0
  let son: number | string = 0

  for (;;) {
    const grup = await payload.find({
      collection: 'push-subscriptions',
      where: { id: { greater_than: son } },
      sort: 'id',
      limit: GRUP_BOYUTU,
      pagination: false,
      depth: 0,
      overrideAccess: true,
    })
    const aboneler = grup.docs as unknown as AboneKaydi[]
    if (aboneler.length === 0) break
    son = aboneler[aboneler.length - 1]!.id

    const sonuclar = await Promise.all(
      aboneler.map(async (abone) => {
        const keys = aboneKeys(abone.keys)
        const dil = (DILLER as readonly string[]).includes(abone.locale ?? '') ? (abone.locale as Dil) : ONTANIMLI_DIL
        const yuk = icerikler.get(dil) ?? icerikler.get(ONTANIMLI_DIL)!
        // Anahtarları bozuk kayıt gönderilemez: silinir.
        if (!keys) return 'silinmeli' as const
        return bildirimGonder({ endpoint: abone.endpoint, keys }, yuk, vapid)
      }),
    )

    for (const [i, abone] of aboneler.entries()) {
      const sonuc = sonuclar[i]
      const basarisiz = (abone.failures ?? 0) + 1
      if (sonuc === 'basarili') {
        gonderilen++
        await payload.update({
          collection: 'push-subscriptions',
          id: abone.id,
          data: { failures: 0, lastSuccessAt: simdi.toISOString() },
          overrideAccess: true,
          context: BAGLAM,
        })
      } else if (sonuc === 'silinmeli' || basarisiz >= EN_FAZLA_BASARISIZLIK) {
        silinen++
        await payload.delete({ collection: 'push-subscriptions', id: abone.id, overrideAccess: true, context: BAGLAM })
      } else {
        hatali++
        await payload.update({
          collection: 'push-subscriptions',
          id: abone.id,
          data: { failures: basarisiz },
          overrideAccess: true,
          context: BAGLAM,
        })
      }
    }
  }

  return { durum: 'gonderildi', gonderilen, silinen, hatali }
}
