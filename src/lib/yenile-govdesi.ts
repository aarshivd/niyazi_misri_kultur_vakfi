// `POST /api/cron/yenile` gövdesi (docs/06 → "Ortak kurallar"): yalnızca sitenin dil önekli sayfa adresleri yenilenir.
// Adresler `/<dil>`, `/<dil>/<kısa-ad>` ve `/<dil>/<kısa-ad>/<kısa-ad>` biçimindedir (duyuru ayrıntısı en derin adrestir); başka yol 400'dür.
import { z } from '@/lib/zod'
import { DILLER } from './dil-kodlari'

const KISA_AD = '[a-z0-9]+(?:-[a-z0-9]+)*'
const YOL = new RegExp(`^/(?:${DILLER.join('|')})(?:/${KISA_AD}){0,2}$`)

export const YENILE_GOVDESI = z.object({ yollar: z.array(z.string().max(160).regex(YOL)).min(1).max(2000) }).strict()
