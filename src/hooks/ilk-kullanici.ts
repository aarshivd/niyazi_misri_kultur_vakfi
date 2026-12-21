// İlk kullanıcı (panelde "ilk kullanıcıyı oluştur" ekranı) otomatik yönetici olur (docs/06 → `users`); sonrakiler öntanımlı editördür.
// YALNIZCA panelin oturumsuz REST isteğinde uygulanır: Local API (seed, betikler, testler) rolü kendisi açıkça verir ve etkilenmez.
import type { CollectionBeforeChangeHook } from 'payload'

export const ilkKullaniciYonetici: CollectionBeforeChangeHook = async ({ data, operation, req }) => {
  if (operation !== 'create' || req.payloadAPI !== 'REST' || req.user) return data
  const { totalDocs } = await req.payload.count({ collection: 'users', overrideAccess: true })
  if (totalDocs === 0) data.role = 'admin'
  return data
}
