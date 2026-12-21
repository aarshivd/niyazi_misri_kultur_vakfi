import { readFileSync } from 'node:fs'
import { expect, test } from '@playwright/test'

// docs/10 → "Uçtan uca" (`ios` projesi: WebKit, iPhone 13 profili; iOS Safari yaklaşımı). Başlıklar "@ios" taşır: yalnızca `ios` projesi çalıştırır, öteki projeler atlar.
// Duman testi: her sayfa (tr, ar) açılır, başlık görünür, konsolda hata ve yatay taşma yok; iOS'a özgü dal: "Haritada aç" Apple Haritalar'a yönlenir.
const SABIT_AN = new Date('2026-10-27T16:28:00+03:00')
const ilkSlug = (dosya: string) => (JSON.parse(readFileSync(`seed/${dosya}`, 'utf8')) as { kayitlar: { slug: string }[] }).kayitlar[0]!.slug
const medrese = ilkSlug('medreseler.json')
const duyuru = ilkSlug('duyurular.json')

const SAYFALAR = ['', '/vakfimiz', '/risale-i-nur', '/programlar', '/medreseler', `/medreseler?medrese=${medrese}`, '/duyurular', `/duyurular/${duyuru}`, '/kayit-ve-iletisim', '/kvkk', '/cerez-politikasi', '/kunye']

for (const dil of ['tr', 'ar'] as const) {
  test(`@ios sayfalar açılır, başlık görünür, konsol temiz, yatay taşma yok (${dil})`, async ({ page }) => {
    await page.clock.setFixedTime(SABIT_AN)
    const hatalar: string[] = []
    page.on('pageerror', (h) => {
      // Servis çalışanı testlerde engelli (`serviceWorkers: 'block'`); kayıt nesnesi gelmeyince SerwistProvider bu hatayı verir. Test ortamı yapıtıdır.
      if (!/reading 'waiting'|_registration.waiting/.test(h.message)) hatalar.push(`${h.message}`)
    })
    for (const yol of SAYFALAR) {
      const yanit = await page.goto(`/${dil}${yol}`)
      expect(yanit?.status(), `${dil}${yol}`).toBe(200)
      await expect(page.getByRole('heading', { level: 1 }).first(), `${dil}${yol}`).toBeVisible()
      const tasma = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth)
      expect(tasma, `${dil}${yol} yatay taşma`).toBeLessThanOrEqual(0)
    }
    expect(hatalar).toEqual([])
    await expect(page.locator('html')).toHaveAttribute('dir', dil === 'ar' ? 'rtl' : 'ltr')
  })
}

test('@ios "Haritada aç" iPhone kimliğiyle Apple Haritalar\'a yönlenir, gövde boştur', async ({ request }) => {
  const yanit = await request.get(`/api/harita/${medrese}`, {
    maxRedirects: 0,
    headers: { 'User-Agent': 'Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.0 Mobile/15E148 Safari/604.1', 'x-forwarded-for': '203.0.113.50' },
  })
  expect(yanit.status()).toBe(302)
  expect(yanit.headers().location).toMatch(/^https:\/\/maps\.apple\.com\//)
  expect(await yanit.text()).toBe('')
})
