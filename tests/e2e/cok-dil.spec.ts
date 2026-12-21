import { expect, test } from '@playwright/test'

const DILLER = [
  { kod: 'tr', yon: 'ltr' },
  { kod: 'en', yon: 'ltr' },
  { kod: 'ar', yon: 'rtl' },
  { kod: 'ku', yon: 'ltr' },
  { kod: 'zza', yon: 'ltr' },
] as const

test.beforeEach(async ({ page }) => {
  await page.clock.setFixedTime(new Date('2026-10-27T16:28:00+03:00'))
})

for (const { kod, yon } of DILLER) {
  test(`/${kod} açılıyor, html lang="${kod}" dir="${yon}"`, async ({ page }) => {
    const yanit = await page.goto(`/${kod}`)
    expect(yanit?.status()).toBe(200)
    const html = page.locator('html')
    await expect(html).toHaveAttribute('lang', kod)
    await expect(html).toHaveAttribute('dir', yon)
    await expect(page.getByRole('heading', { level: 1 })).not.toBeEmpty()
  })
}

test.describe('kök yönlendirme', () => {
  test('Accept-Language tr-TR → /tr', async ({ browser }) => {
    const baglam = await browser.newContext({ locale: 'tr-TR' })
    const sayfa = await baglam.newPage()
    await sayfa.goto('/')
    await expect(sayfa).toHaveURL(/\/tr$/)
    await baglam.close()
  })

  test('Accept-Language en → /en', async ({ browser }) => {
    const baglam = await browser.newContext({ locale: 'en-GB' })
    const sayfa = await baglam.newPage()
    await sayfa.goto('/')
    await expect(sayfa).toHaveURL(/\/en$/)
    await baglam.close()
  })

  test('desteklenmeyen dil → /tr', async ({ browser }) => {
    const baglam = await browser.newContext({ locale: 'de-DE' })
    const sayfa = await baglam.newPage()
    await sayfa.goto('/')
    await expect(sayfa).toHaveURL(/\/tr$/)
    await baglam.close()
  })

  test("NEXT_LOCALE çerezi Accept-Language'den önce gelir", async ({ browser, baseURL }) => {
    const baglam = await browser.newContext({ locale: 'en-GB' })
    await baglam.addCookies([{ name: 'NEXT_LOCALE', value: 'ar', url: baseURL ?? 'http://127.0.0.1:3100' }])
    const sayfa = await baglam.newPage()
    await sayfa.goto('/')
    await expect(sayfa).toHaveURL(/\/ar$/)
    await baglam.close()
  })
})

test('/admin dil öneki almıyor', async ({ page }) => {
  await page.goto('/admin')
  expect(new URL(page.url()).pathname.startsWith('/admin')).toBe(true)
})

test('dil önekli bilinmeyen adres dil düzeninde 404 veriyor', async ({ page }) => {
  const yanit = await page.goto('/tr/yok-boyle')
  expect(yanit?.status()).toBe(404)
  await expect(page.locator('html')).toHaveAttribute('lang', 'tr')
  await expect(page.getByRole('heading', { name: 'Sayfa bulunamadı' })).toBeVisible()
})

test('geçersiz dil kodu 404 veriyor', async ({ page }) => {
  const yanit = await page.goto('/xx/medreseler')
  expect(yanit?.status()).toBe(404)
})

test('Arapça sayfada düzen sağdan sola, metin Arapça', async ({ page }) => {
  await page.goto('/ar')
  await expect(page.getByRole('heading', { level: 1 })).toHaveText(/العلم والأخلاق/)
  const yon = await page.evaluate(() => getComputedStyle(document.body).direction)
  expect(yon).toBe('rtl')
})

// Sayfa açılır ve dil düğmesi React'a bağlanana kadar beklenir: bağlanmadan tıklamak olayı kaçırır.
async function acVeBagla(page: import('@playwright/test').Page, adres: string) {
  await page.goto(adres)
  await page.waitForFunction(() => {
    const oge = document.querySelector('[aria-haspopup]')
    return oge !== null && Object.keys(oge).some((k) => k.startsWith('__reactProps'))
  })
}

test.describe('dil menüsü', () => {
  test('masaüstü: English seçince adres /en olur, sorgu korunur, seçim hatırlanır', async ({ page }, bilgi) => {
    test.skip(bilgi.project.name !== 'masaustu', 'dil menüsü telefonda gizli')
    await acVeBagla(page, '/tr?deneme=1&medrese=darende')
    await page.getByRole('button', { name: 'Dil seçin: Türkçe' }).click()
    const menu = page.getByRole('menu', { name: 'Dil seçimi' })
    await expect(menu).toBeVisible()
    await expect(menu.getByRole('menuitemradio')).toHaveCount(5)
    await expect(menu.getByRole('menuitemradio', { name: /Türkçe/ })).toHaveAttribute('aria-checked', 'true')
    await menu.getByRole('menuitemradio', { name: /English/ }).click()

    await expect(page).toHaveURL(/\/en\?deneme=1&medrese=darende$/)
    await expect(page.locator('html')).toHaveAttribute('lang', 'en')

    await page.goto('/')
    await expect(page).toHaveURL(/\/en$/)
  })

  test('masaüstü: Arapçaya geçince sayfa sağdan sola olur', async ({ page }, bilgi) => {
    test.skip(bilgi.project.name !== 'masaustu', 'dil menüsü telefonda gizli')
    await acVeBagla(page, '/tr')
    await page.getByRole('button', { name: 'Dil seçin: Türkçe' }).click()
    await page.getByRole('menuitemradio', { name: /العربية/ }).click()
    await expect(page).toHaveURL(/\/ar$/)
    await expect(page.locator('html')).toHaveAttribute('dir', 'rtl')
  })

  test('masaüstü: klavye (ok tuşları, Home/End, Esc) ve odak', async ({ page }, bilgi) => {
    test.skip(bilgi.project.name !== 'masaustu', 'dil menüsü telefonda gizli')
    await acVeBagla(page, '/tr')
    const dugme = page.getByRole('button', { name: 'Dil seçin: Türkçe' })
    await expect(dugme).toHaveAttribute('aria-expanded', 'false')
    await dugme.click()
    await expect(dugme).toHaveAttribute('aria-expanded', 'true')
    const ogeler = page.getByRole('menuitemradio')
    await expect(ogeler.nth(0)).toBeFocused()
    await page.keyboard.press('ArrowDown')
    await expect(ogeler.nth(1)).toBeFocused()
    await page.keyboard.press('End')
    await expect(ogeler.nth(4)).toBeFocused()
    await page.keyboard.press('ArrowDown')
    await expect(ogeler.nth(0)).toBeFocused()
    await page.keyboard.press('Escape')
    await expect(page.getByRole('menu')).toHaveCount(0)
    await expect(dugme).toBeFocused()
  })

  test('masaüstü: dışarı tıklama menüyü kapatır', async ({ page }, bilgi) => {
    test.skip(bilgi.project.name !== 'masaustu', 'dil menüsü telefonda gizli')
    await acVeBagla(page, '/tr')
    await page.getByRole('button', { name: 'Dil seçin: Türkçe' }).click()
    await expect(page.getByRole('menu')).toBeVisible()
    await page.getByRole('heading', { level: 1 }).click()
    await expect(page.getByRole('menu')).toHaveCount(0)
  })

  test('telefon: dil menüsü gizli (≤700 px)', async ({ page }, bilgi) => {
    test.skip(bilgi.project.name !== 'telefon', 'yalnızca telefon')
    await page.goto('/tr')
    await expect(page.getByRole('button', { name: /Dil seçin/ })).toBeHidden()
  })
})
