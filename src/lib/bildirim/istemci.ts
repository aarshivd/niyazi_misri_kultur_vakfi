// Bildirim aboneliğinin tarayıcı tarafındaki saf yardımcıları (`components/kabuk/bildirim-deposu.ts` kullanır); birim testlidir.
import { dilMi, type Dil } from '../dil-kodlari'

/** VAPID açık anahtarı (URL güvenli base64) → `applicationServerKey`. */
export function urlBase64ToUint8Array(base64: string): Uint8Array<ArrayBuffer> {
  const dolgulu = (base64 + '='.repeat((4 - (base64.length % 4)) % 4)).replace(/-/g, '+').replace(/_/g, '/')
  const ikili = atob(dolgulu)
  const cikis = new Uint8Array(new ArrayBuffer(ikili.length))
  for (let i = 0; i < ikili.length; i++) cikis[i] = ikili.charCodeAt(i)
  return cikis
}

/** Mevcut aboneliğin anahtarı, istenen anahtarla aynı mı? (Farklıysa eski abonelik bırakılıp yenisi alınır; aksi hâlde `subscribe` reddedilir.) */
export function anahtarEsitMi(mevcut: ArrayBuffer | null | undefined, istenen: Uint8Array): boolean {
  if (!mevcut) return false
  const a = new Uint8Array(mevcut)
  return a.length === istenen.length && a.every((bayt, i) => bayt === istenen[i])
}

type AbonelikJson = { endpoint?: string; keys?: Record<string, string> }

/** `PushSubscription.toJSON()` → `POST /api/bildirim` gövdesi; eksik alan varsa null. */
export function abonelikGovdesiOlustur(abonelik: AbonelikJson, dil: string): { subscription: { endpoint: string; keys: { p256dh: string; auth: string } }; locale: Dil } | null {
  const { endpoint, keys } = abonelik
  if (!endpoint || !keys?.p256dh || !keys.auth || !dilMi(dil)) return null
  return { subscription: { endpoint, keys: { p256dh: keys.p256dh, auth: keys.auth } }, locale: dil }
}

/** iPhone, iPad ve iPadOS (13+ iPad'i Mac gibi tanıtır; dokunmatik noktası ayırt eder). */
export function iosMu(kullaniciAjani: string, platform: string, dokunmaNoktasi: number): boolean {
  return /iPad|iPhone|iPod/.test(kullaniciAjani) || (platform === 'MacIntel' && dokunmaNoktasi > 1)
}

export type PushDestegi = 'yok' | 'ios-ana-ekran' | 'destekli'

export type DestekGirdisi = {
  anahtarVar: boolean
  ios: boolean
  /** Site ana ekrana eklenmiş (bağımsız pencere) mi? */
  bagimsiz: boolean
  serviceWorker: boolean
  pushManager: boolean
  notification: boolean
}

/**
 * Bildirim aboneliği bu tarayıcıda kurulabilir mi? iPhone'da yalnızca ana ekrana eklenmiş sitede çalışır (iOS 16.4+); eklenmemişse
 * `PushManager` zaten yoktur, bu yüzden iOS dalı destek denetiminden önce gelir ve kullanıcıya "önce ana ekrana ekleyin" denir.
 */
export function pushDestegi(g: DestekGirdisi): PushDestegi {
  if (!g.anahtarVar) return 'yok'
  if (g.ios && !g.bagimsiz) return 'ios-ana-ekran'
  return g.serviceWorker && g.pushManager && g.notification ? 'destekli' : 'yok'
}
