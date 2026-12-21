import { existsSync, readFileSync } from 'node:fs'
import { expect, test } from '@playwright/test'

// Ana sayfa bölüm sırası ve görünürlüğü (docs/12 → "Ana sayfa bölümleri"). Görünüm ve düzen kaydını geçici olarak değiştirdiği için
// öteki uçtan uca testlerle aynı anda çalışmaz: `sira` projesi onlar bittikten sonra başlar (playwright.config.ts → dependencies).
// Yönetici oturumu `pnpm test:yonetici`'den (git dışı tests/.yonetici.json).
const SABIT_AN = new Date('2026-10-27T16:28:00+03:00')
const KIMLIK = 'tests/.yonetici.json'

test.describe('ana-sayfa · bölüm sırası', () => {
  test.skip(!process.env.CI && !existsSync(KIMLIK), 'test yöneticisi yok: pnpm test:yonetici')

  test('ana-sayfa: dersler ilk, risale ve vecize gizli → ilk bölüm after-hero boşluğu, vakit çipi bağlantısız, kimlikler aynı', async ({ request, page }) => {
    const { email, password } = JSON.parse(readFileSync(KIMLIK, 'utf8')) as { email: string; password: string }
    const oturum = await request.post('/api/users/login', { data: { email, password } })
    expect(oturum.ok()).toBe(true)
    const { token } = (await oturum.json()) as { token: string }
    const yayinla = (satirlar: { section: string; visible: boolean }[]) =>
      request.post('/api/globals/appearance', { headers: { Authorization: `JWT ${token}` }, data: { homeSections: satirlar, _status: 'published' } })
    const varsayilan = ['risale', 'kayit', 'dersler', 'hizmetler', 'medreseler', 'akis', 'vecize'].map((section) => ({ section, visible: true }))
    const yeni = [
      { section: 'dersler', visible: true },
      { section: 'risale', visible: false },
      { section: 'kayit', visible: true },
      { section: 'hizmetler', visible: true },
      { section: 'medreseler', visible: true },
      { section: 'akis', visible: true },
      { section: 'vecize', visible: false },
    ]
    const kimlikler = async () => (await (await request.get('/tr')).text()).match(/<section[^>]*\sid="([a-z-]+)"/g)?.map((s) => /id="([a-z-]+)"/.exec(s)![1]) ?? []
    try {
      expect((await yayinla(yeni)).ok()).toBe(true)
      await expect.poll(kimlikler, { timeout: 20_000 }).toEqual(['dersler', 'kayit', 'hizmetler', 'medreseler', 'akis'])

      await page.clock.setFixedTime(SABIT_AN)
      await page.goto('/tr')
      // İlk görünür bölüm (dersler) ana gösterim şeridinin altında kalmaz: üst boşluk 176 px (masaüstü)
      const ust = await page.locator('#dersler').evaluate((e) => getComputedStyle(e).paddingTop)
      expect(ust).toBe('176px')
      // vecize kapalı: vakit çipi (telefon üst çubuğu) bağlantısız, sayfada #vakitler yok
      await expect(page.locator('#vakitler')).toHaveCount(0)
      await expect(page.locator('a[href$="#vakitler"]')).toHaveCount(0)
      // Ana gösterimin alt geçiş rengi ilk bölümün (night) zeminine eşit
      const gecis = await page.locator('main > section').first().evaluate((e) => getComputedStyle(e).getPropertyValue('--hero-fade').trim().toLowerCase())
      const night = await page.evaluate(() => getComputedStyle(document.documentElement).getPropertyValue('--color-night').trim().toLowerCase())
      expect(gecis).toBe(night)
    } finally {
      expect((await yayinla(varsayilan)).ok()).toBe(true)
    }
    await expect.poll(kimlikler, { timeout: 20_000 }).toEqual(['risale', 'kayit', 'dersler', 'hizmetler', 'medreseler', 'akis', 'vecize'])
  })
})
