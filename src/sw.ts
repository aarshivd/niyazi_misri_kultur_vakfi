/// <reference no-default-lib="true" />
/// <reference lib="esnext" />
/// <reference lib="webworker" />
// Servis çalışanı (Serwist, docs/08 → "Bildirim" ve "PWA"; docs/04-sayfalar/08 → "Çevrim dışı sayfası"): çevrim dışı yedek sayfa, sayfa/görsel/
// statik dosya önbelleği ve Web Push. `/admin`, `/api/` ve `/serwist/` hiçbir kurala girmez. Next, React ve sunucu modülleri içe aktarılmaz
// (esbuild ile ayrı paketlenir; yalnızca göreli içe aktarım).
import { CacheFirst, ExpirationPlugin, NetworkFirst, Serwist, type PrecacheEntry, type RuntimeCaching, type SerwistGlobalConfig, type SerwistPlugin } from 'serwist'
import { bildirimVerisiniOku, cssStatikAdresleri, hedefAdresi, onbellegeAlinabilirMi, sayfaIstegiMi, statikAdresleri, yasakliYol } from './lib/sw/yardimcilar'

declare global {
  interface WorkerGlobalScope extends SerwistGlobalConfig {
    __SW_MANIFEST: (PrecacheEntry | string)[] | undefined
  }
}
declare const self: ServiceWorkerGlobalScope

const SAYFALAR = 'sayfalar'
const STATIK = 'next-statik'
const GORSELLER = 'gorseller'
const GUN = 24 * 60 * 60

// Yanıtlar `Vary: Sec-CH-Prefers-Color-Scheme` taşır (Payload istemci ipucu). Kurulumda eklenen girdilerle servis çalışanına gelen isteklerin başlıkları
// farklı olduğundan `Vary` gözetilirse önbellek ıskalar. RSC istekleri önbelleğe girmediği için HTML ile karışma olmaz.
const ESLESME = { ignoreVary: true }

// Payload (`withPayload`) bütün yanıtlara `Accept-CH`, `Vary` ve `Critical-CH: Sec-CH-Prefers-Color-Scheme` ekler (yalnızca yönetim paneli teması için).
// `Critical-CH`, Chrome'a isteği ipucuyla yeniden göndermesini söyler; önbellekten sunulan yanıtta bu yeniden deneme çevrim dışında ağa gider ve CSS/betik
// yüklenemez (sayfa biçimsiz ve etkileşimsiz açılır). Önbellekten verilen yanıtlardan bu başlıklar atılır.
const ISTEMCI_IPUCU_BASLIKLARI = ['critical-ch', 'accept-ch', 'vary']
function ipucuBasliklariniAt(yanit: Response): Response {
  const basliklar = new Headers(yanit.headers)
  for (const ad of ISTEMCI_IPUCU_BASLIKLARI) basliklar.delete(ad)
  return new Response(yanit.body, { status: yanit.status, statusText: yanit.statusText, headers: basliklar })
}
const onbellektenTemiz: SerwistPlugin = {
  cachedResponseWillBeUsed: async ({ cachedResponse }) => (cachedResponse ? ipucuBasliklariniAt(cachedResponse) : cachedResponse),
}

// Taslak önizleme ve oturuma bağlı sayfalar (`private`/`no-store`) önbelleğe girmez. Yönlendirilmiş yanıt (`/` → `/tr`) da girmez: tarayıcı onu
// gezinme isteğine vermeyi reddeder.
const yalnizcaGenelYanit: SerwistPlugin = {
  cacheWillUpdate: async ({ response }) => (!response.redirected && onbellegeAlinabilirMi(response.status, response.headers.get('cache-control')) ? response : null),
}
// Görsel ve statik dosyalar yalnızca başarılı yanıtla önbelleğe yazılır.
const yalnizcaBasarili: SerwistPlugin = {
  cacheWillUpdate: async ({ response }) => (response.status === 200 ? response : null),
}
// Ağ yok ve sayfa önbellekte de yok: kesin önbellekteki çevrim dışı sayfası sunulur (adres değişmez; sayfa dili adresten seçer).
const cevrimDisiYedek: SerwistPlugin = {
  handlerDidError: async ({ request }) => {
    if (request.mode !== 'navigate') return undefined
    const yedek = await serwist.matchPrecache('/~offline')
    return yedek ? ipucuBasliklariniAt(yedek) : undefined
  },
}

const runtimeCaching: RuntimeCaching[] = [
  {
    // Derleme çıktısı içerik özetli adlar taşır: değişmez.
    matcher: ({ url, sameOrigin }) => sameOrigin && url.pathname.startsWith('/_next/static/'),
    handler: new CacheFirst({ cacheName: STATIK, matchOptions: ESLESME, plugins: [yalnizcaBasarili, new ExpirationPlugin({ maxEntries: 200, maxAgeSeconds: 30 * GUN }), onbellektenTemiz] }),
  },
  {
    matcher: ({ request, url, sameOrigin }) =>
      sameOrigin && !yasakliYol(url.pathname) && (url.pathname === '/_next/image' || request.destination === 'image' || request.destination === 'font'),
    handler: new CacheFirst({
      cacheName: GORSELLER,
      matchOptions: ESLESME,
      plugins: [yalnizcaBasarili, new ExpirationPlugin({ maxEntries: 60, maxAgeSeconds: 30 * GUN, purgeOnQuotaError: true }), onbellektenTemiz],
    }),
  },
  {
    matcher: ({ request, url, sameOrigin }) =>
      sameOrigin && sayfaIstegiMi({ kip: request.mode, hedef: request.destination, rscBasligi: request.headers.has('rsc'), yol: url.pathname }),
    handler: new NetworkFirst({
      cacheName: SAYFALAR,
      matchOptions: ESLESME,
      networkTimeoutSeconds: 5,
      plugins: [yalnizcaGenelYanit, new ExpirationPlugin({ maxEntries: 50, maxAgeSeconds: 30 * GUN, purgeOnQuotaError: true }), onbellektenTemiz, cevrimDisiYedek],
    }),
  },
]

const serwist = new Serwist({
  precacheEntries: self.__SW_MANIFEST,
  skipWaiting: true,
  clientsClaim: true,
  runtimeCaching,
})

// Çevrim dışı sayfası (`/~offline`) önbelleğe yüklenirken kendi CSS, betik ve yazı tipi dosyaları da alınır; yoksa çevrim dışı sayfa biçimsiz açılır.
async function cevrimDisiVarliklariniAl(): Promise<void> {
  const onbellek = await caches.open(STATIK)
  const html = await (await fetch('/~offline', { cache: 'reload' })).text()
  for (const adres of statikAdresleri(html)) {
    await onbellek.add(adres)
    if (adres.endsWith('.css')) {
      const css = await (await onbellek.match(adres))?.text()
      for (const yazi of css ? cssStatikAdresleri(css, adres) : []) await onbellek.add(yazi)
    }
  }
}

self.addEventListener('install', (olay) => {
  // En iyi çaba: bir dosya alınamazsa servis çalışanının kurulumu yine de tamamlanır.
  olay.waitUntil(cevrimDisiVarliklariniAl().catch(() => undefined))
})

self.addEventListener('push', (olay) => {
  let ham: unknown = null
  try {
    ham = olay.data?.json() ?? null
  } catch {
    ham = null
  }
  const veri = bildirimVerisiniOku(ham)
  if (!veri) return
  olay.waitUntil(
    self.registration.showNotification(veri.title, {
      body: veri.body,
      icon: '/simge/192.png',
      lang: veri.lang,
      dir: veri.lang === 'ar' ? 'rtl' : 'ltr',
      // Aynı duyuru için ikinci bildirim birincinin yerini alır.
      tag: veri.url,
      data: { url: veri.url },
    }),
  )
})

self.addEventListener('notificationclick', (olay) => {
  olay.notification.close()
  const hedef = hedefAdresi((olay.notification.data as { url?: unknown } | null)?.url, self.location.origin)
  olay.waitUntil(
    (async () => {
      const mutlak = new URL(hedef, self.location.origin).href
      const pencereler = await self.clients.matchAll({ type: 'window', includeUncontrolled: true })
      const ayni = pencereler.find((p) => p.url === mutlak)
      if (ayni) return void (await ayni.focus())
      const aciklar = pencereler.find((p) => new URL(p.url).origin === self.location.origin)
      if (aciklar) {
        try {
          return void (await (await aciklar.focus()).navigate(mutlak))
        } catch {
          // `navigate` denetlenmeyen pencerede reddedilebilir: yeni pencere açılır.
        }
      }
      await self.clients.openWindow(mutlak)
    })(),
  )
})

serwist.addEventListeners()
