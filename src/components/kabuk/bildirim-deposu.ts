// Bildirim aboneliği durumu için tarayıcı deposu: alt bilgideki kutu ve Duyurular yan kutusu aynı durumu paylaşır (biri açınca öteki de "açık" olur).
// Durum sunucuda ve ilk istemci çizimde `bekleniyor`'dur (düğme çizilmez); bağlanınca tarayıcı desteği, izin ve mevcut abonelik okunur.
// `Notification.requestPermission()` yalnızca dokunma (tıklama) içinden çağrılır. Abonelik adresi ve anahtarları yalnızca `/api/bildirim`'e gider.
import { abonelikGovdesiOlustur, anahtarEsitMi, iosMu, pushDestegi, urlBase64ToUint8Array } from '@/lib/bildirim/istemci'
import { bagimsizMi } from './pwa'

export type BildirimDurumu = 'bekleniyor' | 'yok' | 'ios-ana-ekran' | 'hazir' | 'isleniyor' | 'acik' | 'reddedildi' | 'hata'

/** Bildirim düğmesinin çizildiği durumlar. */
export const DUGME_DURUMLARI: ReadonlySet<BildirimDurumu> = new Set(['hazir', 'isleniyor', 'acik', 'hata'])

export const BILDIRIM_DILI_ANAHTARI = 'bildirim-dili'

let durum: BildirimDurumu = 'bekleniyor'
let anahtar = ''
let baslatildi = false
const dinleyiciler = new Set<() => void>()

function degistir(yeni: BildirimDurumu): void {
  if (yeni === durum) return
  durum = yeni
  for (const dinleyici of dinleyiciler) dinleyici()
}

export function depoAbone(dinleyici: () => void): () => void {
  dinleyiciler.add(dinleyici)
  return () => dinleyiciler.delete(dinleyici)
}

export function depoAnlik(): BildirimDurumu {
  return durum
}

export const SUNUCU_DURUMU: BildirimDurumu = 'bekleniyor'

async function gonder(yontem: 'POST' | 'DELETE', govde: unknown): Promise<boolean> {
  const yanit = await fetch('/api/bildirim', { method: yontem, headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(govde) })
  return yanit.status === 204
}

function sonDil(yeni?: string): string | null {
  try {
    if (yeni) window.localStorage.setItem(BILDIRIM_DILI_ANAHTARI, yeni)
    return window.localStorage.getItem(BILDIRIM_DILI_ANAHTARI)
  } catch {
    return null
  }
}

/** Bağlanınca bir kez: destek, izin ve mevcut abonelik. Servis çalışanı kayıtlı değilse (ör. geliştirme sunucusu) durum `bekleniyor` kalır, düğme çizilmez. */
export function bildirimBaslat(vapidAnahtari: string, dil: string): void {
  if (baslatildi) return
  baslatildi = true
  anahtar = vapidAnahtari
  const destek = pushDestegi({
    anahtarVar: vapidAnahtari !== '',
    ios: iosMu(navigator.userAgent, navigator.platform, navigator.maxTouchPoints),
    bagimsiz: bagimsizMi(),
    serviceWorker: 'serviceWorker' in navigator,
    pushManager: 'PushManager' in window,
    notification: 'Notification' in window,
  })
  if (destek !== 'destekli') return degistir(destek)
  if (Notification.permission === 'denied') return degistir('reddedildi')

  void (async () => {
    try {
      const kayit = await navigator.serviceWorker.ready
      const abonelik = await kayit.pushManager.getSubscription()
      if (!abonelik || Notification.permission !== 'granted') return degistir('hazir')
      degistir('acik')
      // Site dili değiştiyse abonelik yeni dille güncellenir (bildirimler abonenin dilinde gelir); yalnızca değişimde istek atılır.
      if (sonDil() !== dil) {
        const govde = abonelikGovdesiOlustur(abonelik.toJSON(), dil)
        if (govde && (await gonder('POST', govde))) sonDil(dil)
      }
    } catch {
      degistir('hazir')
    }
  })()
}

export async function bildirimAc(dil: string): Promise<void> {
  if (durum === 'isleniyor') return
  degistir('isleniyor')
  let yeniAbonelik: PushSubscription | null = null
  try {
    // İzin penceresi tıklama olayından hemen sonra açılmalı: servis çalışanı beklemesinden önce istenir.
    const izin = await Notification.requestPermission()
    if (izin === 'denied') return degistir('reddedildi')
    if (izin !== 'granted') return degistir('hazir')

    const kayit = await navigator.serviceWorker.ready
    const istenen = urlBase64ToUint8Array(anahtar)
    let abonelik = await kayit.pushManager.getSubscription()
    // Farklı VAPID anahtarıyla alınmış eski abonelik `subscribe`'ı reddettirir: bırakılıp yenisi alınır.
    if (abonelik && !anahtarEsitMi(abonelik.options.applicationServerKey, istenen)) {
      await abonelik.unsubscribe()
      abonelik = null
    }
    if (!abonelik) {
      abonelik = await kayit.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: istenen })
      yeniAbonelik = abonelik
    }
    const govde = abonelikGovdesiOlustur(abonelik.toJSON(), dil)
    if (!govde || !(await gonder('POST', govde))) throw new Error('abonelik kaydedilemedi')
    sonDil(dil)
    degistir('acik')
  } catch {
    // Sunucuya kaydedilemeyen yeni abonelik geri alınır: tarayıcıda "abone" ama bildirim alamayan bir durum kalmasın.
    await yeniAbonelik?.unsubscribe().catch(() => false)
    degistir('hata')
  }
}

export async function bildirimKapat(): Promise<void> {
  if (durum === 'isleniyor') return
  degistir('isleniyor')
  try {
    const kayit = await navigator.serviceWorker.ready
    const abonelik = await kayit.pushManager.getSubscription()
    if (abonelik) {
      // Sunucu kaydı silinemese bile tarayıcı aboneliği bırakılır; ölü adres ilk gönderimde 404/410 ile silinir.
      await gonder('DELETE', { endpoint: abonelik.endpoint }).catch(() => false)
      await abonelik.unsubscribe()
    }
    degistir('hazir')
  } catch {
    degistir('hata')
  }
}

/** Yalnızca testler içindir. */
export function depoyuSifirla(): void {
  durum = 'bekleniyor'
  anahtar = ''
  baslatildi = false
}
