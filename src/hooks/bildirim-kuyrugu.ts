// Yayınlanan duyuru "Yayınlanınca bildirim gönder" işaretliyse bildirim işi kuyruğa eklenir (docs/06 `sendNotification`). Gönderim kancada
// değil işte yapılır (Payload Jobs) ve duyuru başına yalnızca bir kez (`notificationSentAt`). Seed ve işler bildirim üretmez
// (`context.seed` / `context.fromJob`). İşin gövdesi görev 16'da doldurulur; şimdilik boş iş (`jobs/bildirim-gonder.ts`).
import type { CollectionAfterChangeHook } from 'payload'
import { taslakKaydiMi } from './baglam'

export const bildirimKuyruguKancasi: CollectionAfterChangeHook = async ({ context, doc, req }) => {
  if (context.seed || context.fromJob) return doc
  if (taslakKaydiMi(context)) return doc
  if (doc._status !== 'published' || doc.deletedAt) return doc
  if (!doc.sendNotification || doc.notificationSentAt) return doc
  try {
    await req.payload.jobs.queue({ task: 'bildirimGonder' as never, input: { duyuruId: String(doc.id) } as never, req })
  } catch (hata) {
    // Kuyruğa ekleme hatası yayını geri almaz; günlüğe yazılır ve Site durumu'nda görünür (görev 19).
    req.payload.logger.error(hata, 'Bildirim işi kuyruğa eklenemedi')
  }
  return doc
}
