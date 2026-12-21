// `POST/DELETE /api/bildirim` gövdeleri (docs/08 → "Bildirim"). Abonelik adresi yalnızca bilinen tarayıcı push servislerine ait olabilir:
// gönderim işi bu adrese sunucudan istek atar, rastgele bir adres sunucuyu başka adreslere istek atmaya yöneltirdi (SSRF).
import { z } from '@/lib/zod'
import { DILLER } from '../dil-kodlari'

const EN_FAZLA_ADRES = 2048

// Chrome/Edge/Samsung (FCM), Firefox, Safari/iOS (Apple), Edge eski (Windows).
const IZINLI_ALAN_ADLARI: readonly RegExp[] = [
  /^fcm\.googleapis\.com$/,
  /^android\.googleapis\.com$/,
  /(^|\.)push\.services\.mozilla\.com$/,
  /(^|\.)push\.apple\.com$/,
  /(^|\.)notify\.windows\.com$/,
]

export function pushAdresiMi(deger: string): boolean {
  if (deger.length > EN_FAZLA_ADRES) return false
  let adres: URL
  try {
    adres = new URL(deger)
  } catch {
    return false
  }
  if (adres.protocol !== 'https:' || adres.username !== '' || adres.password !== '' || adres.port !== '') return false
  return IZINLI_ALAN_ADLARI.some((desen) => desen.test(adres.hostname))
}

const adresSemasi = z.string().max(EN_FAZLA_ADRES).refine(pushAdresiMi)

export const abonelikGovdesi = z.object({
  subscription: z.object({
    endpoint: adresSemasi,
    keys: z.object({ p256dh: z.string().min(1).max(256), auth: z.string().min(1).max(64) }),
  }),
  locale: z.enum(DILLER),
})

export const abonelikSilmeGovdesi = z.object({ endpoint: z.string().min(1).max(EN_FAZLA_ADRES) })

export type AbonelikGovdesi = z.infer<typeof abonelikGovdesi>
