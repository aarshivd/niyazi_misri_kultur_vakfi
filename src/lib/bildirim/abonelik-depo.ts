// Bildirim aboneliklerinin yazımı (`push-subscriptions`, yalnızca `/api/bildirim` kullanır). Koleksiyonun herkese açık REST erişimi yoktur;
// Local API erişim kurallarını atladığı için yalnızca doğrulanmış (zod + izinli push adresi) veri yazılır. Adres ve anahtarlar günlüğe girmez.
import config from '@payload-config'
import { getPayload } from 'payload'
import type { AbonelikGovdesi } from './abonelik'

const BAGLAM = { disableRevalidate: true } as const

/** Aynı adres varsa anahtarlarını/dilini günceller ve hata sayacını sıfırlar; yoksa ekler. */
export async function abonelikKaydet({ subscription, locale }: AbonelikGovdesi): Promise<void> {
  const payload = await getPayload({ config })
  const var_ = await payload.find({
    collection: 'push-subscriptions',
    where: { endpoint: { equals: subscription.endpoint } },
    limit: 1,
    pagination: false,
    depth: 0,
    select: {},
    overrideAccess: true,
  })
  const veri = { keys: subscription.keys, locale, failures: 0 }
  const kayit = var_.docs[0]
  if (kayit) {
    await payload.update({ collection: 'push-subscriptions', id: kayit.id, data: veri, overrideAccess: true, context: BAGLAM })
    return
  }
  await payload.create({ collection: 'push-subscriptions', data: { endpoint: subscription.endpoint, ...veri }, overrideAccess: true, context: BAGLAM })
}

/** Adrese ait abonelik yoksa sessizce geçer (kullanıcı için sonuç aynı: bildirim gelmeyecek). */
export async function abonelikSil(endpoint: string): Promise<void> {
  const payload = await getPayload({ config })
  await payload.delete({ collection: 'push-subscriptions', where: { endpoint: { equals: endpoint } }, overrideAccess: true, context: BAGLAM })
}
