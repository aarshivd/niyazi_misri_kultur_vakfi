// Panelin "schedule-publish" sunucu işlevi (zamanlama çekmecesi) için yetki katmanı (docs/12 → "Zamanlanmış yayın"). Payload'ın kendi işlevi zamanlama oluştururken
// ve iptal ederken kaydın yayın yetkisine bakmaz; burada yalnızca yönetici ve editör geçer, iptalde ayrıca işin hedef kaydını yayınlama yetkisi aranır
// (`is-kuyrugu.ts`). Engel ve yetki denetiminin asıl kapısı iş kuyruğu kancasıdır.
import { schedulePublishHandler } from '@payloadcms/ui/utilities/schedulePublishHandler'
import { Forbidden } from 'payload'
import { editorVeyaYoneticiMi } from '@/access/roller'
import { zamanlamaIptalYetkisi } from './is-kuyrugu'

export const zamanlamaIslevi: typeof schedulePublishHandler = async (args) => {
  if (args.deleteID !== undefined && args.deleteID !== null) await zamanlamaIptalYetkisi(args.req, args.deleteID as string | number)
  else if (!editorVeyaYoneticiMi(args.req)) throw new Forbidden(args.req.t)
  return schedulePublishHandler(args)
}
