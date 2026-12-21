import { readFileSync } from 'node:fs'
import { expect, request, test } from '@playwright/test'
import { BASE_URL, duyuruOlustur, otomatikKaydet, rolBaglami, taslakCerezleri } from './yardimci'

// Taslak kipi ve canlı önizleme (docs/12 → "Canlı önizleme"). `next dev` üzerinde çalışır; Secure çerez, CSP ve ISR davranışı üretim kipinde
// (`tests/panel-uretim`) sınanır.
const YONLENDIRME_YOK = { maxRedirects: 0 } as const
const kodla = encodeURIComponent

test.describe('/api/onizleme', () => {
  test('girişsiz istek 401 alır ve taslak çerezi vermez', async () => {
    const baglam = await request.newContext({ baseURL: BASE_URL })
    const yanit = await baglam.get(`/api/onizleme?yol=${kodla('/tr')}`, YONLENDIRME_YOK)
    expect(yanit.status()).toBe(401)
    expect(yanit.headers()['set-cookie'] ?? '').not.toContain('__prerender_bypass')
    expect((await yanit.json()).hata).toMatch(/giriş yapın/)
    await baglam.dispose()
  })

  test('geçersiz veya dış yol 400 alır; yol yoksa da', async ({ browser }) => {
    const editor = await rolBaglami(browser, 'editor')
    try {
      for (const yol of ['//evil.com', 'https://evil.com/tr', '/admin', '/de/duyurular', '/tr/../admin', '/\\evil.com', '']) {
        const yanit = await editor.request.get(`/api/onizleme?yol=${kodla(yol)}`, YONLENDIRME_YOK)
        expect(yanit.status(), JSON.stringify(yol)).toBe(400)
      }
      expect((await editor.request.get('/api/onizleme', YONLENDIRME_YOK)).status()).toBe(400)
    } finally {
      await editor.close()
    }
  })

  test('geçerli yol taslak çerezi verip aynı alandaki sayfaya yönlendirir', async ({ browser }) => {
    const editor = await rolBaglami(browser, 'editor')
    try {
      const yanit = await editor.request.get(`/api/onizleme?yol=${kodla('/tr/duyurular#liste')}`, YONLENDIRME_YOK)
      expect(yanit.status()).toBe(307)
      expect(yanit.headers()['location']).toBe('/tr/duyurular#liste')
      expect(yanit.headers()['set-cookie']).toContain('__prerender_bypass')
      expect(yanit.headers()['cache-control']).toBe('no-store')
    } finally {
      await editor.close()
    }
  })

  test('/api/onizleme/kapat yolu aynı kuralla doğrular ve taslak kipini kapatır', async ({ browser }) => {
    const editor = await rolBaglami(browser, 'editor')
    try {
      expect((await editor.request.get(`/api/onizleme/kapat?yol=${kodla('//evil.com')}`, YONLENDIRME_YOK)).status()).toBe(400)
      await editor.request.get(`/api/onizleme?yol=${kodla('/tr')}`, YONLENDIRME_YOK)
      expect((await taslakCerezleri(editor)).length).toBeGreaterThan(0)
      const kapat = await editor.request.get(`/api/onizleme/kapat?yol=${kodla('/tr/duyurular')}`, YONLENDIRME_YOK)
      expect(kapat.status()).toBe(307)
      expect(kapat.headers()['location']).toBe('/tr/duyurular')
    } finally {
      await editor.close()
    }
  })
})

test.describe('taslak kipinde sayfa', () => {
  test('taslak başlık yalnızca taslak kipinde görünür; yeni bağlam yayındaki hâli görür; hap ve noindex', async ({ browser }) => {
    const editor = await rolBaglami(browser, 'editor')
    const ziyaretci = await browser.newContext({ baseURL: BASE_URL })
    try {
      const d = await duyuruOlustur(editor, 'Önizleme yayındaki başlık')
      await otomatikKaydet(editor, d.id, { title: 'Önizleme taslak başlığı' })
      const adres = `/tr/duyurular/${d.slug}`

      // Ziyaretçi: yayındaki hâl, indekslenebilir.
      const z = await ziyaretci.newPage()
      await z.goto(adres)
      await expect(z.getByRole('heading', { level: 1 })).toContainText('Önizleme yayındaki başlık')
      await expect(z.locator('[data-onizleme-hap]')).toHaveCount(0)
      await expect(z.locator('meta[name="robots"][content*="noindex"]')).toHaveCount(0)

      // Panel kullanıcısı: taslak kipi.
      const sayfa = await editor.newPage()
      await sayfa.goto(`/api/onizleme?yol=${kodla(adres)}`)
      await expect(sayfa).toHaveURL(new RegExp(`${adres}$`))
      await expect(sayfa.getByRole('heading', { level: 1 })).toContainText('Önizleme taslak başlığı')
      await expect(sayfa.locator('meta[name="robots"][content*="noindex"]')).toHaveCount(1)
      const hap = sayfa.locator('[data-onizleme-hap]')
      await expect(hap).toContainText('Taslak önizleme')
      await expect(hap.getByRole('link', { name: 'Çık' })).toBeVisible()

      // Yayındaki site değişmedi: ziyaretçi yeniden yükleyince hâlâ yayındaki başlık.
      await z.reload()
      await expect(z.getByRole('heading', { level: 1 })).toContainText('Önizleme yayındaki başlık')

      // "Çık": taslak kipi kapanır, yayındaki hâl ve hapsız sayfa.
      await hap.getByRole('link', { name: 'Çık' }).click()
      await expect(sayfa).toHaveURL(new RegExp(`${adres}$`))
      await expect(sayfa.getByRole('heading', { level: 1 })).toContainText('Önizleme yayındaki başlık')
      await expect(sayfa.locator('[data-onizleme-hap]')).toHaveCount(0)
    } finally {
      await editor.close()
      await ziyaretci.close()
    }
  })

  test('çıkış yapılmış tarayıcıda taslak çerezi kalsa da yayındaki hâl görünür', async ({ browser }) => {
    const editor = await rolBaglami(browser, 'editor')
    try {
      const d = await duyuruOlustur(editor, 'Önizleme çıkış yayındaki başlık')
      await otomatikKaydet(editor, d.id, { title: 'Önizleme çıkış taslak başlığı' })
      const adres = `/tr/duyurular/${d.slug}`
      const sayfa = await editor.newPage()
      await sayfa.goto(`/api/onizleme?yol=${kodla(adres)}`)
      await expect(sayfa.getByRole('heading', { level: 1 })).toContainText('çıkış taslak başlığı')

      // Oturum kapanır (panel çıkışı oturum çerezini siler), taslak çerezi kalır.
      await editor.clearCookies({ name: 'payload-token' })
      expect((await taslakCerezleri(editor)).length).toBeGreaterThan(0)
      await sayfa.reload()
      await expect(sayfa.getByRole('heading', { level: 1 })).toContainText('çıkış yayındaki başlık')
      await expect(sayfa.locator('[data-onizleme-hap]')).toHaveCount(0)
    } finally {
      await editor.close()
    }
  })

  test('hiç yayınlanmamış taslak duyuru aramada ve site haritasında görünmez; taslak kipinde de API taslak okumaz', async ({ browser }) => {
    const editor = await rolBaglami(browser, 'editor')
    try {
      const d = await duyuruOlustur(editor, 'Gizlitaslakkelimesi duyurusu', false)
      const sayfa = await editor.newPage()
      await sayfa.goto(`/api/onizleme?yol=${kodla('/tr')}`)
      // Aynı bağlam hem taslak çerezini hem oturumu taşıyor.
      const ara = await editor.request.get('/api/ara?q=gizlitaslakkelimesi&dil=tr')
      expect(ara.status()).toBe(200)
      expect(JSON.stringify(await ara.json()).toLowerCase()).not.toContain('gizlitaslakkelimesi')
      const harita = await editor.request.get('/sitemap.xml')
      expect(await harita.text()).not.toContain(d.slug)
      // Taslak kipinde ayrıntı sayfası taslağı gösterir (kayıt hiç yayınlanmadı).
      const detay = await sayfa.goto(`/tr/duyurular/${d.slug}`)
      expect(detay?.status()).toBe(200)
      await expect(sayfa.getByRole('heading', { level: 1 })).toContainText('Gizlitaslakkelimesi')
      // Taslak kipi kapalı yeni bağlamda 404.
      const ziyaretci = await browser.newContext({ baseURL: BASE_URL })
      const z = await ziyaretci.newPage()
      expect((await z.goto(`/tr/duyurular/${d.slug}`))?.status()).toBe(404)
      await ziyaretci.close()
    } finally {
      await editor.close()
    }
  })

  test('taslak kipindeki sayfa ve RSC yanıtı medrese koordinatı içermez', async ({ browser }) => {
    const editor = await rolBaglami(browser, 'editor')
    try {
      await editor.request.get(`/api/onizleme?yol=${kodla('/tr')}`, YONLENDIRME_YOK)
      const kayitlar = (JSON.parse(readFileSync('seed/medreseler.json', 'utf8')) as { kayitlar: { location?: { lat: number; lng: number } }[] }).kayitlar
      const degerler = kayitlar.flatMap((k) => (k.location ? [k.location.lat, k.location.lng] : [])).flatMap((n) => [String(n), n.toFixed(4)])
      expect(degerler.length).toBeGreaterThan(0)
      for (const yol of ['/tr/medreseler?medrese=merkez', '/tr', '/en/medreseler', '/tr/kayit-ve-iletisim']) {
        for (const baslik of [{} as Record<string, string>, { RSC: '1' }]) {
          const metin = await (await editor.request.get(yol, { headers: baslik })).text()
          for (const d of degerler) expect(metin.includes(d), `${yol} ${JSON.stringify(baslik)} → ${d}`).toBe(false)
        }
      }
    } finally {
      await editor.close()
    }
  })
})

test.describe('canlı önizleme (panel)', () => {
  test('otomatik kayıttan sonra çerçevede taslak başlık görünür, yayındaki site değişmez; üç genişlik seçilir', async ({ browser }) => {
    const editor = await rolBaglami(browser, 'editor')
    const ziyaretci = await browser.newContext({ baseURL: BASE_URL })
    try {
      const d = await duyuruOlustur(editor, 'Canlı önizleme yayındaki başlık')
      const sayfa = await editor.newPage()
      await sayfa.goto(`/admin/collections/announcements/${d.id}`)
      await sayfa.locator('#live-preview-toggler').click()
      const cerceve = sayfa.frameLocator('#live-preview-iframe')
      await expect(cerceve.getByRole('heading', { level: 1 })).toContainText('Canlı önizleme yayındaki başlık')
      await expect(cerceve.locator('[data-onizleme-hap]')).toContainText('Taslak önizleme')
      // Çerçeve içinde "Çık" gösterilmez.
      await expect(cerceve.locator('[data-onizleme-hap]').getByRole('link')).toHaveCount(0)

      await sayfa.locator('#field-title').fill('Canlı önizleme otomatik kayıt başlığı')
      await expect(cerceve.getByRole('heading', { level: 1 })).toContainText('otomatik kayıt başlığı', { timeout: 60_000 })

      // Yayındaki site değişmedi.
      const z = await ziyaretci.newPage()
      await z.goto(`/tr/duyurular/${d.slug}`)
      await expect(z.getByRole('heading', { level: 1 })).toContainText('Canlı önizleme yayındaki başlık')

      // Üç genişlik: Telefon · Tablet · Masaüstü.
      const secici = sayfa.locator('.live-preview-toolbar-controls__breakpoint').first()
      for (const etiket of ['Telefon', 'Tablet', 'Masaüstü']) {
        await secici.getByRole('button').first().click()
        await sayfa.getByRole('button', { name: etiket, exact: true }).click()
        await expect(secici).toContainText(etiket)
      }
    } finally {
      await editor.close()
      await ziyaretci.close()
    }
  })

  test('panelin açık dili çerçevenin diline geçer', async ({ browser }) => {
    const editor = await rolBaglami(browser, 'editor')
    try {
      const d = await duyuruOlustur(editor, 'Canlı önizleme dil denemesi')
      const sayfa = await editor.newPage()
      await sayfa.goto(`/admin/collections/announcements/${d.id}?locale=en`)
      await sayfa.locator('#live-preview-toggler').click()
      const cerceve = sayfa.frameLocator('#live-preview-iframe')
      await expect(cerceve.locator('html')).toHaveAttribute('lang', 'en')
    } finally {
      await editor.close()
    }
  })

  test('başka sekmede "Çık"a basılınca çerçeve yeniden yüklenirken taslak kipini kendiliğinden yeniden açar', async ({ browser }) => {
    const editor = await rolBaglami(browser, 'editor')
    try {
      const d = await duyuruOlustur(editor, 'Canlı önizleme yeniden açma denemesi')
      const sayfa = await editor.newPage()
      await sayfa.goto(`/admin/collections/announcements/${d.id}`)
      await sayfa.locator('#live-preview-toggler').click()
      const cerceve = sayfa.frameLocator('#live-preview-iframe')
      await expect(cerceve.locator('[data-onizleme-hap]')).toBeVisible()

      // Başka bir sekmede çıkış: taslak çerezi silinir.
      const diger = await editor.newPage()
      await diger.goto(`/api/onizleme/kapat?yol=${kodla('/tr')}`)
      expect((await taslakCerezleri(editor)).length).toBe(0)
      await diger.close()

      // Çerçeve yeniden yüklenince yayındaki hâl çizilir, satır içi betik taslak kipini yeniden açar ve hap geri gelir.
      await sayfa.locator('#live-preview-iframe').evaluate((f) => (f as HTMLIFrameElement).contentWindow?.location.reload())
      await expect(cerceve.locator('[data-onizleme-hap]')).toBeVisible({ timeout: 60_000 })
      expect((await taslakCerezleri(editor)).length).toBeGreaterThan(0)
    } finally {
      await editor.close()
    }
  })
})
