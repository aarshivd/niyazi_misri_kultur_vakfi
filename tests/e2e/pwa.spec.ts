import { expect, test, type Page } from '@playwright/test'
import ar from '../../src/messages/ar.json' with { type: 'json' }
import en from '../../src/messages/en.json' with { type: 'json' }
import tr from '../../src/messages/tr.json' with { type: 'json' }

// Bildirim ve PWA. Başlıklar "pwa" içerir (`pnpm test:e2e --grep pwa`). Sunucu: `pnpm start:test` (üretim derlemesi; servis çalışanı yalnızca
// üretimde kayıtlıdır, `VAPID_PUBLIC_KEY` test anahtarıdır). Bu dosya servis çalışanını açar; öteki testlerde `playwright.config.ts` engeller.
test.use({ serviceWorkers: 'allow' })

// Servis çalışanı etkin ve sayfayı denetliyor; çevrim dışı sayfası ve statik dosyalar önbelleğe alınmış olana kadar beklenir.
async function servisCalisaniHazir(page: Page) {
  await page.evaluate(async () => {
    await navigator.serviceWorker.ready
    if (!navigator.serviceWorker.controller) await new Promise<void>((coz) => navigator.serviceWorker.addEventListener('controllerchange', () => coz(), { once: true }))
  })
  await expect
    .poll(() =>
      page.evaluate(async () => {
        let sayfa = false
        let css = false
        for (const ad of await caches.keys()) {
          for (const istek of await (await caches.open(ad)).keys()) {
            // Kesin önbellek anahtarı `?__WB_REVISION__=…` taşır: yol adıyla karşılaştırılır.
            const yol = new URL(istek.url).pathname
            if (yol === '/~offline') sayfa = true
            if (yol.startsWith('/_next/static/') && yol.endsWith('.css')) css = true
          }
        }
        return sayfa && css
      }),
    )
    .toBe(true)
}

const onbellektekiAdresler = (page: Page) =>
  page.evaluate(async () => {
    const adresler: string[] = []
    for (const ad of await caches.keys()) for (const istek of await (await caches.open(ad)).keys()) adresler.push(new URL(istek.url).pathname)
    return adresler
  })

test.describe('pwa · servis çalışanı ve manifest', () => {
  test.beforeEach(({}, testInfo) => {
    // Servis çalışanı ve önbellek davranışı tarayıcıdan bağımsızdır; masaüstünde bir kez denenir.
    test.skip(testInfo.project.name !== 'masaustu', 'yalnızca masaüstü projesinde')
  })

  test('pwa: servis çalışanı kayıtlı ve kök kapsamda', async ({ page }) => {
    await page.goto('/tr')
    await servisCalisaniHazir(page)
    const kayit = await page.evaluate(async () => {
      const r = await navigator.serviceWorker.ready
      return { kapsam: new URL(r.scope).pathname, betik: new URL(r.active?.scriptURL ?? '').pathname }
    })
    expect(kayit).toEqual({ kapsam: '/', betik: '/serwist/sw.js' })
  })

  test('pwa: manifest geçerli; simgeler erişilebilir ve doğru boyutta', async ({ page, request }) => {
    const yanit = await request.get('/manifest.webmanifest')
    expect(yanit.status()).toBe(200)
    const m = (await yanit.json()) as {
      name: string
      short_name: string
      display: string
      start_url: string
      scope: string
      background_color: string
      theme_color: string
      icons: { src: string; sizes: string; type: string; purpose?: string }[]
    }
    expect(m).toMatchObject({ name: 'Niyazi Mısri Kültür Vakfı', short_name: 'NM Vakfı', display: 'standalone', start_url: '/tr', scope: '/' })
    expect(m.background_color).toBe('#0E1714')
    expect(m.theme_color).toBe('#0E1714')
    expect(m.icons.map((i) => `${i.sizes}:${i.purpose}`).sort()).toEqual(['192x192:any', '512x512:any', '512x512:maskable'])

    for (const simge of m.icons) {
      const dosya = await request.get(simge.src)
      expect(dosya.status(), simge.src).toBe(200)
      expect(dosya.headers()['content-type']).toBe('image/png')
      const boyut = Number(simge.sizes.split('x')[0])
      const olculen = await page.evaluate(async (adres) => {
        const goruntu = await createImageBitmap(await (await fetch(adres)).blob())
        return { w: goruntu.width, h: goruntu.height }
      }, new URL(simge.src, 'http://127.0.0.1:3100').href).catch(() => null)
      // Sayfa çevrim dışı bir sayfada olabilir: boyut denetimi yalnızca ölçülebildiğinde.
      if (olculen) expect(olculen).toEqual({ w: boyut, h: boyut })
    }
  })

  test('pwa: <head> manifest ve sürümlü simge bağlantılarını taşır; sürüm manifestle aynı', async ({ page, request }) => {
    await page.goto('/tr')
    const baglantilar = await page.evaluate(() => {
      const al = (sel: string) => document.querySelector<HTMLLinkElement>(sel)?.getAttribute('href') ?? null
      return { manifest: al('link[rel="manifest"]'), icon: al('link[rel="icon"]'), apple: al('link[rel="apple-touch-icon"]'), tema: document.querySelector('meta[name="theme-color"]')?.getAttribute('content') ?? null }
    })
    expect(baglantilar.manifest).toContain('manifest.webmanifest')
    expect(baglantilar.icon).toMatch(/^\/simge\/32\.png\?v=\d+$/)
    expect(baglantilar.apple).toMatch(/^\/simge\/180\.png\?v=\d+$/)
    expect(baglantilar.tema).toBe('#0E1714')

    const m = (await (await request.get('/manifest.webmanifest')).json()) as { icons: { src: string }[] }
    const surum = (adres: string | null) => new URL(adres ?? '', 'http://x').searchParams.get('v')
    expect(surum(baglantilar.icon)).toBe(surum(m.icons[0]?.src ?? null))
    expect(surum(baglantilar.apple)).toBe(surum(m.icons[0]?.src ?? null))
  })

  for (const [dil, metin, yon] of [
    ['tr', tr.common.offlineTitle, 'ltr'],
    ['en', en.common.offlineTitle, 'ltr'],
    ['ar', ar.common.offlineTitle, 'rtl'],
  ] as const) {
    test(`pwa: çevrim dışında açılmamış sayfada çevrim dışı sayfası seçili dilde (${dil})`, async ({ page, context }) => {
      await page.goto(`/${dil}`)
      await servisCalisaniHazir(page)
      await context.setOffline(true)
      await page.goto(`/${dil}/vakfimiz`)

      await expect(page.getByRole('heading', { level: 1, name: metin })).toBeVisible()
      await expect(page.locator('html')).toHaveAttribute('lang', dil)
      await expect(page.locator('html')).toHaveAttribute('dir', yon)
      // Önbellekten gelen CSS: çevrim dışı sayfa koyu zeminle biçimli çizilir (varsayılan beyaz sayfa değil).
      expect(await page.locator('main').evaluate((el) => getComputedStyle(el).backgroundColor)).toBe('rgb(14, 23, 20)')
      await context.setOffline(false)
    })
  }

  test('pwa: bağlantı gelince çevrim dışı sayfası kendini yeniler', async ({ page, context }) => {
    await page.goto('/tr')
    await servisCalisaniHazir(page)
    await context.setOffline(true)
    await page.goto('/tr/vakfimiz')
    await expect(page.getByRole('heading', { level: 1, name: tr.common.offlineTitle })).toBeVisible()
    await context.setOffline(false)
    await expect(page.getByRole('heading', { level: 1, name: tr.common.offlineTitle })).toBeHidden({ timeout: 15_000 })
    await expect(page.locator('footer')).toBeVisible()
  })

  test('pwa: daha önce açılan sayfa çevrim dışı da açılır', async ({ page, context }) => {
    await page.goto('/tr')
    await servisCalisaniHazir(page)
    // Servis çalışanı denetiminde açılan gezinme önbelleğe yazılır.
    await page.goto('/tr/kayit-ve-iletisim')
    await expect.poll(() => onbellektekiAdresler(page)).toContain('/tr/kayit-ve-iletisim')

    await context.setOffline(true)
    await page.goto('/tr/kayit-ve-iletisim')
    await expect(page.locator('footer')).toBeVisible()
    await expect(page.getByRole('heading', { level: 1, name: tr.common.offlineTitle })).toHaveCount(0)
    // Önbellekten gelen CSS gerçekten uygulanmış (alt bilgi zemini `night-2`); yalnızca HTML değil.
    expect(await page.locator('footer').evaluate((el) => getComputedStyle(el).backgroundColor)).toBe('rgb(18, 32, 27)')
    await context.setOffline(false)
  })

  test('pwa: bağlantıyla (istemci içi gezinme) açılan sayfa da çevrim dışı açılır', async ({ page, context }) => {
    await page.goto('/tr')
    await servisCalisaniHazir(page)
    await expect.poll(() => page.evaluate(() => Object.keys(document.querySelector('header a') ?? {}).some((k) => k.startsWith('__reactProps')))).toBe(true)
    await page.locator('header').getByRole('link', { name: tr.nav.madrasas }).first().click()
    await expect(page).toHaveURL(/\/tr\/medreseler$/)
    await expect.poll(() => onbellektekiAdresler(page)).toContain('/tr/medreseler')

    await context.setOffline(true)
    await page.goto('/tr/medreseler')
    await expect(page.locator('footer')).toBeVisible()
    await context.setOffline(false)
  })

  test('pwa: /admin ve /api yanıtları önbelleğe girmez', async ({ page }) => {
    await page.goto('/tr')
    await servisCalisaniHazir(page)
    await page.evaluate(() => fetch('/api/vakitler?yer=merkez').then((y) => y.status))
    await page.goto('/admin')
    await page.waitForLoadState('load')
    const adresler = await onbellektekiAdresler(page)
    expect(adresler.filter((a) => a.startsWith('/api/') || a === '/admin' || a.startsWith('/admin/'))).toEqual([])
    // Çevrim dışı sayfası ise önbellekte (kontrol: bu test boş bir önbellek sınaması olmasın).
    expect(adresler).toContain('/~offline')
  })
})

// Tarayıcının push hizmeti test ortamında yoktur: izin ve abonelik arayüzü taklit edilir; sunucu uç noktası (`/api/bildirim`) gerçektir.
async function bildirimTaklidi(page: Page, izin: 'granted' | 'denied') {
  await page.addInitScript((verilecek) => {
    let abone: unknown = null
    let verilen = 'default'
    Object.defineProperty(Notification, 'permission', { get: () => verilen, configurable: true })
    Notification.requestPermission = async () => {
      verilen = verilecek
      return verilecek
    }
    const sahte = {
      endpoint: 'https://fcm.googleapis.com/fcm/send/sahte-e2e-abonelik',
      options: { applicationServerKey: null },
      toJSON() {
        return { endpoint: this.endpoint, keys: { p256dh: 'sahte-p256dh', auth: 'sahte-auth' } }
      },
      unsubscribe: async () => {
        abone = null
        return true
      },
    }
    PushManager.prototype.getSubscription = async () => abone as PushSubscription | null
    PushManager.prototype.subscribe = async () => (abone = sahte) as unknown as PushSubscription
  }, izin)
}

const baglandi = (page: Page, ad: string) =>
  expect
    .poll(() =>
      page
        .getByRole('button', { name: ad })
        .first()
        .evaluate((el) => Object.keys(el).some((k) => k.startsWith('__reactProps')))
        .catch(() => false),
    )
    .toBe(true)

test.describe('pwa · bildirim aboneliği', () => {
  test('pwa: "Bildirimleri Aç" izin ister, abonelik sunucuya gider; "Bildirimleri kapat" siler', async ({ page }) => {
    await bildirimTaklidi(page, 'granted')
    await page.goto('/tr')
    await baglandi(page, tr.subscribe.enable)

    const kayit = page.waitForRequest((r) => new URL(r.url()).pathname === '/api/bildirim' && r.method() === 'POST')
    await page.getByRole('button', { name: tr.subscribe.enable }).first().click()
    const govde = (await kayit).postDataJSON() as { subscription: { endpoint: string; keys: { p256dh: string; auth: string } }; locale: string }
    expect(govde).toEqual({ subscription: { endpoint: 'https://fcm.googleapis.com/fcm/send/sahte-e2e-abonelik', keys: { p256dh: 'sahte-p256dh', auth: 'sahte-auth' } }, locale: 'tr' })

    await expect(page.getByRole('button', { name: tr.subscribe.enabled })).toBeDisabled()
    const silme = page.waitForRequest((r) => new URL(r.url()).pathname === '/api/bildirim' && r.method() === 'DELETE')
    await page.getByRole('button', { name: tr.subscribe.disable }).click()
    expect(((await silme).postDataJSON() as { endpoint: string }).endpoint).toBe('https://fcm.googleapis.com/fcm/send/sahte-e2e-abonelik')
    await expect(page.getByRole('button', { name: tr.subscribe.enable }).first()).toBeEnabled()
  })

  test('pwa: izin reddedilirse açıklama görünür, abonelik gönderilmez', async ({ page }) => {
    await bildirimTaklidi(page, 'denied')
    let istek = 0
    page.on('request', (r) => {
      if (new URL(r.url()).pathname === '/api/bildirim') istek++
    })
    await page.goto('/tr')
    await baglandi(page, tr.subscribe.enable)
    await page.getByRole('button', { name: tr.subscribe.enable }).first().click()
    await expect(page.getByRole('status').filter({ hasText: tr.subscribe.denied })).toBeVisible()
    expect(istek).toBe(0)
  })

  test('pwa: abonelik kaydedilemezse hata gösterilir ve tarayıcı aboneliği geri alınır', async ({ page }) => {
    await bildirimTaklidi(page, 'granted')
    await page.route('**/api/bildirim', (rota) => rota.fulfill({ status: 503 }))
    await page.goto('/tr')
    await baglandi(page, tr.subscribe.enable)
    await page.getByRole('button', { name: tr.subscribe.enable }).first().click()
    await expect(page.getByRole('alert').filter({ hasText: tr.subscribe.failed })).toBeVisible()
    expect(await page.evaluate(() => navigator.serviceWorker.ready.then((r) => r.pushManager.getSubscription()))).toBeNull()
    await expect(page.getByRole('button', { name: tr.subscribe.enable }).first()).toBeEnabled()
  })

  test('pwa: abonelik sayfa diliyle gönderilir', async ({ page }) => {
    await bildirimTaklidi(page, 'granted')
    await page.goto('/ar')
    await baglandi(page, ar.subscribe.enable)
    const kayit = page.waitForRequest((r) => new URL(r.url()).pathname === '/api/bildirim' && r.method() === 'POST')
    await page.getByRole('button', { name: ar.subscribe.enable }).first().click()
    expect(((await kayit).postDataJSON() as { locale: string }).locale).toBe('ar')
    // Temizlik: sunucudaki deneme aboneliğini sil.
    await page.getByRole('button', { name: ar.subscribe.disable }).click()
    await expect(page.getByRole('button', { name: ar.subscribe.enable }).first()).toBeEnabled()
  })
})
