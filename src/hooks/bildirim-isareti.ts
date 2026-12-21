// `notificationSentAt` ("Bildirim gönderildi") bir kez yazıldıktan sonra hiçbir kayıtla silinmez. Gönderim işi işareti ana satıra doğrudan yazar
// (sürüm üretmez); Payload ise kaydı SON TASLAKTAN (işaret orada boş) kurar. Korunmazsa bekleyen bir taslağı kaydetmek veya yayınlamak işareti
// sıfırlar, kuyruk kancası ikinci bir bildirim işi açar (docs/08: duyuru başına yalnızca bir bildirim). Ana satırdaki değer, yayında olsun ya da
// olmasın (yayından kaldırılıp yeniden yayınlanan duyuru da yeniden bildirim göndermez), her kayıtta geri yazılır.
import type { FieldHook } from 'payload'
import { altIstek } from '@/lib/yayindaki'

export const bildirimIsaretiniKoru: FieldHook = async ({ value, originalDoc, data, req }) => {
  const id = originalDoc?.id ?? data?.id
  if (id === undefined || id === null) return value
  try {
    const ana = (await req.payload.findByID({
      collection: 'announcements',
      id,
      draft: false,
      depth: 0,
      trash: true,
      select: { notificationSentAt: true },
      overrideAccess: true,
      disableErrors: true,
      req: altIstek(req),
    })) as { notificationSentAt?: string | null } | null
    return ana?.notificationSentAt ? ana.notificationSentAt : value
  } catch {
    return value
  }
}
