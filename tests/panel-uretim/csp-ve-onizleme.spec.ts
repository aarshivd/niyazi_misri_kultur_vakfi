import { expect, request, test, type Page } from '@playwright/test'
import tr from '../../src/messages/tr.json' with { type: 'json' }
import { BASE_URL, duyuruOlustur, otomatikKaydet, rolBaglami, taslakCerezleri } from '../panel/yardimci'

// Üretim derlemesi (`pnpm test:panel:uretim`, `next start -p 3201`, test veritabanı): `next dev`'de sınanamayanlar — site CSP'si, Secure taslak çerezi,
// ISR önbelleği ve panelin canlı önizleme çerçevesi (docs/12 → "Canlı önizleme", docs/02 → "Güvenlik").
const kodla = encodeURIComponent
const YONLENDIRME_YOK = { maxRedirects: 0 } as const

// CSP ihlallerini toplar (tarayıcı `securitypolicyviolation` olayı verir; ağ hatası ihlal sayılmaz).
async function ihlalleriTopla(page: Page) {
  await page.addInitScript(() => {
    const w = window as unknown as { __cspIhlalleri: string[] }
    w.__cspIhlalleri = []
    document.addEventListener('securitypolicyviolation', (e) => w.__cspIhlalleri.push(`${e.violatedDirective} ← ${e.blockedURI}`))
  })
}
const ihlaller = (page: Page) => page.evaluate(() => (window as unknown as { __cspIhlalleri?: string[] }).__cspIhlalleri ?? [])

test.describe('site CSP (üretim)', () => {
  test('site sayfalarında var; panelde, API\'de ve uzantılı dosyalarda yok; logo kendi ilkesini taşır', async () => {
    const b = await request.newContext({ baseURL: BASE_URL })
    const csp = async (yol: string) => (await b.get(yol, YONLENDIRME_YOK)).headers()['content-security-policy']
    for (const yol of ['/tr', '/ar', '/tr/duyurular', '/tr/vakfimiz', '/tr/kvkk']) {
      const baslik = await csp(yol)
      expect(baslik, yol).toContain("frame-ancestors 'self'")
      expect(baslik, yol).toContain('frame-src https://www.youtube-nocookie.com')
    }
    for (const yol of ['/admin/login', '/api/saglik', '/robots.txt', '/sitemap.xml']) expect(await csp(yol), yol).toBeUndefined()
    // Logo SVG'si kendi kısıtlayıcı ilkesini taşır (site ilkesi değil).
    expect(await csp('/simge/logo')).toContain("default-src 'none'")
    await b.dispose()
  })

  test('CSP altında ana sayfalar ihlal vermez; tanıtım filmi penceresi YouTube iframe\'ini yükler', async ({ page }) => {
    await ihlalleriTopla(page)
    const sorunlar: string[] = []
    // Playwright servis çalışanını engeller (`serviceWorkers: 'block'`); `SerwistProvider` kayıt nesnesi gelmeyince `reading 'waiting'` hatası verir. Test ortamı yapıtıdır.
    page.on('pageerror', (h) => {
      if (!/reading 'waiting'/.test(h.message)) sorunlar.push(h.message)
    })
    for (const yol of ['/tr', '/ar', '/tr/duyurular', '/tr/programlar', '/tr/medreseler', '/tr/vakfimiz', '/tr/risale-i-nur', '/tr/kayit-ve-iletisim']) {
      await page.goto(yol)
      await page.waitForLoadState('networkidle')
      expect(await ihlaller(page), yol).toEqual([])
    }
    await page.goto('/tr')
    await page.waitForLoadState('networkidle')
    await page.getByRole('button', { name: tr.home.hero.filmLabel }).first().click()
    await expect(page.locator('iframe[src*="youtube-nocookie.com/embed/"]')).toHaveAttribute('src', /autoplay=1/)
    expect(await ihlaller(page), 'film penceresi').toEqual([])
    expect(sorunlar).toEqual([])
  })
})

test.describe('taslak kipi (üretim)', () => {
  test('taslak çerezi Chromium\'da http://127.0.0.1 üzerinde saklanır; panel kullanıcısı taslağı, ziyaretçi yayındaki hâli görür', async ({ browser }) => {
    const editor = await rolBaglami(browser, 'editor')
    const ziyaretci = await browser.newContext({ baseURL: BASE_URL })
    try {
      const d = await duyuruOlustur(editor, 'Üretim önizleme yayındaki başlık')
      await otomatikKaydet(editor, d.id, { title: 'Üretim önizleme taslak başlığı' })
      const adres = `/tr/duyurular/${d.slug}`

      // Ziyaretçi: ilk istek üretilir, ikincisi önbellekten gelir (ISR).
      const z = await ziyaretci.newPage()
      const ilk = await z.goto(adres)
      expect(ilk?.status()).toBe(200)
      const ikinci = await z.goto(adres)
      expect(ikinci?.headers()['x-nextjs-cache']).toBe('HIT')
      await expect(z.getByRole('heading', { level: 1 })).toContainText('Üretim önizleme yayındaki başlık')

      // Panel kullanıcısı: çerez saklanır (üretimde `Secure; SameSite=None`), sayfa taslağı gösterir.
      const sayfa = await editor.newPage()
      const yanit = await sayfa.goto(`/api/onizleme?yol=${kodla(adres)}`)
      expect(yanit?.status()).toBe(200)
      const cerezler = await taslakCerezleri(editor)
      expect(cerezler.length, 'Chromium taslak çerezini saklamadı').toBeGreaterThan(0)
      expect(cerezler.some((c) => c.secure && c.sameSite === 'None')).toBe(true)
      await expect(sayfa.getByRole('heading', { level: 1 })).toContainText('Üretim önizleme taslak başlığı')
      await expect(sayfa.locator('[data-onizleme-hap]')).toContainText('Taslak önizleme')
      // Taslak yanıtı paylaşılan önbelleğe girmez.
      expect(yanit?.headers()['cache-control'] ?? '').toMatch(/no-store|private|no-cache/)

      // Ziyaretçi hâlâ yayındaki hâli görür (taslak önbelleği kirletmedi).
      await z.reload()
      await expect(z.getByRole('heading', { level: 1 })).toContainText('Üretim önizleme yayındaki başlık')
    } finally {
      await editor.close()
      await ziyaretci.close()
    }
  })

  test('canlı önizleme çerçevesi üretimde yüklenir (frame-ancestors \'self\') ve otomatik kayıtla yenilenir', async ({ browser }) => {
    const editor = await rolBaglami(browser, 'editor')
    try {
      const d = await duyuruOlustur(editor, 'Üretim canlı önizleme yayındaki başlık')
      const sayfa = await editor.newPage()
      await sayfa.goto(`/admin/collections/announcements/${d.id}`)
      await sayfa.locator('#live-preview-toggler').click()
      const cerceve = sayfa.frameLocator('#live-preview-iframe')
      await expect(cerceve.getByRole('heading', { level: 1 })).toContainText('Üretim canlı önizleme yayındaki başlık', { timeout: 60_000 })
      await sayfa.locator('#field-title').fill('Üretim canlı önizleme otomatik başlığı')
      await expect(cerceve.getByRole('heading', { level: 1 })).toContainText('otomatik başlığı', { timeout: 60_000 })
    } finally {
      await editor.close()
    }
  })
})
