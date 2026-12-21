// `web-push` sarmalayıcısı: tek aboneliğe tek bildirim. Sonuç, işin abonelik kaydına ne yapacağını söyler. Abonelik adresi, anahtarlar ve
// metin günlüğe yazılmaz.
import webpush from 'web-push'
import type { VapidAyari } from '../config'

export type Abone = { endpoint: string; keys: { p256dh: string; auth: string } }
export type GonderimSonucu = 'basarili' | 'silinmeli' | 'hata'

// Bildirim 24 saat içinde ulaşmazsa düşer (docs/08).
const TTL_SANIYE = 86_400

export async function bildirimGonder(abone: Abone, yuk: string, vapid: VapidAyari): Promise<GonderimSonucu> {
  try {
    await webpush.sendNotification(abone, yuk, {
      TTL: TTL_SANIYE,
      vapidDetails: { subject: vapid.subject, publicKey: vapid.publicKey, privateKey: vapid.privateKey },
    })
    return 'basarili'
  } catch (hata) {
    const durum = (hata as { statusCode?: number }).statusCode
    // 404/410: abonelik artık yok (kullanıcı izni geri aldı veya tarayıcı sildi).
    return durum === 404 || durum === 410 ? 'silinmeli' : 'hata'
  }
}
