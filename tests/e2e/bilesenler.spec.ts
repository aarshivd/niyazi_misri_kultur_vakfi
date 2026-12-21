import { expect, test } from '@playwright/test'

// Temel bileşenlerin örnek sayfası (yalnızca APP_ENV=development). Zümrüt değerleri design/reference.css'tendir.
test.describe('temel bileşenler', () => {
  test.beforeEach(async ({ page }) => {
    await page.clock.setFixedTime(new Date('2026-10-27T16:28:00+03:00'))
    await page.goto('/tr/bilesenler')
  })

  test('tema belirteçleri ve Tailwind sınıfları üretiliyor', async ({ page }) => {
    const renk = (id: string) =>
      page.getByTestId(id).evaluate((e) => getComputedStyle(e).backgroundColor)

    // Zümrüt = reference.css (--night #0E1714, --night-2 #12201B, hero #0A110E, sheet #101C17, örtü 6 11 9)
    expect(await renk('zemin-night')).toBe('rgb(14, 23, 20)')
    expect(await renk('zemin-night-2')).toBe('rgb(18, 32, 27)')
    expect(await renk('zemin-hero')).toBe('rgb(10, 17, 14)')
    expect(await renk('zemin-sheet')).toBe('rgb(16, 28, 23)')
    expect(await renk('zemin-orto')).toBe('rgb(6, 11, 9)')

    expect(
      await page.getByTestId('altin-murekkep').evaluate((e) => getComputedStyle(e).color),
    ).toBe('rgb(122, 87, 25)')
    expect(
      await page.getByTestId('serif').evaluate((e) => getComputedStyle(e).fontFamily),
    ).toContain('Playfair')
    // Inter yerel @font-face'ten gelir (globals.css; scripts/yazi/yazi-kirp.py): gövde yazı tipi Inter ile başlar ve iki parça da tanımlıdır.
    expect(await page.locator('body').evaluate((e) => getComputedStyle(e).fontFamily)).toMatch(/^"?Inter"?,/)
    expect(
      await page.evaluate(() => [...document.fonts].filter((y) => y.family.replace(/"/g, '') === 'Inter').length),
    ).toBe(2)
    expect(
      await page.evaluate(() => [...document.fonts].filter((y) => y.family.replace(/"/g, '') === 'Noto Sans Arabic').length),
    ).toBe(2)
    // Yazı tipleri yerel @font-face (globals.css; next/font yok): Playfair normal+italik × latin/latin-ext, Amiri 400/700 × Arapça/Latin.
    const ailedekiYuzler = (ad: string) =>
      page.evaluate((aile) => [...document.fonts].filter((y) => y.family.replace(/"/g, '') === aile).length, ad)
    expect(await ailedekiYuzler('Playfair Display')).toBe(4)
    expect(await ailedekiYuzler('Amiri')).toBe(4)
  })

  test('data-tema değişince koyu zeminler yeni tona döner', async ({ page }) => {
    await page.locator('html').evaluate((e) => (e.dataset.tema = 'lacivert'))
    const renk = (id: string) =>
      page.getByTestId(id).evaluate((e) => getComputedStyle(e).backgroundColor)
    expect(await renk('zemin-night')).toBe('rgb(11, 21, 32)')
    expect(await renk('zemin-hero')).toBe('rgb(7, 14, 22)')
    expect(await renk('zemin-orto')).toBe('rgb(4, 9, 14)')

    await page.locator('html').evaluate((e) => (e.dataset.tema = 'komur'))
    expect(await renk('zemin-night')).toBe('rgb(17, 18, 20)')
  })

  test('max-md: kırılımı telefonda ve masaüstünde farklı değer verir', async ({ page }) => {
    const yukseklik = await page.getByTestId('kirilim').evaluate((e) => getComputedStyle(e).height)
    const telefon = (page.viewportSize()?.width ?? 0) <= 700
    expect(yukseklik).toBe(telefon ? '20px' : '10px')
  })

  test('düğmeler ve simge düğmeleri erişilebilir adla bulunur', async ({ page }) => {
    await expect(page.getByRole('button', { name: 'WhatsApp ile Kayıt' })).toBeVisible()
    await expect(page.getByRole('link', { name: 'Tümünü gör' })).toHaveAttribute(
      'href',
      '/tr/programlar',
    )
    const ara = page.getByRole('button', { name: 'Ara', exact: true }).first()
    const kutu = await ara.boundingBox()
    expect(kutu?.width).toBeGreaterThanOrEqual(44)
    expect(kutu?.height).toBeGreaterThanOrEqual(44)
  })

  test('filtre çipleri aria-pressed ile durum değiştirir', async ({ page }) => {
    const haftalik = page.getByRole('button', { name: 'Haftalık' })
    await expect(haftalik).toHaveAttribute('aria-pressed', 'false')
    await haftalik.click()
    await expect(haftalik).toHaveAttribute('aria-pressed', 'true')
    await expect(page.getByRole('button', { name: 'Tümü' }).first()).toHaveAttribute(
      'aria-pressed',
      'false',
    )
  })

  test('Segmented ok tuşlarıyla gezilir', async ({ page }) => {
    const grup = page.getByRole('radiogroup', { name: 'Görünüm (açık)' })
    const takvim = grup.getByRole('radio', { name: 'Takvim' })
    const liste = grup.getByRole('radio', { name: 'Liste' })
    await expect(takvim).toBeChecked()
    await takvim.focus()
    await page.keyboard.press('ArrowRight')
    await expect(liste).toBeChecked()
    await expect(liste).toBeFocused()
    await page.keyboard.press('ArrowLeft')
    await expect(takvim).toBeChecked()
  })

  test('Tabs ok tuşlarıyla gezilir ve panel adı sekmeye bağlıdır', async ({ page }) => {
    const liste = page.getByRole('tablist', { name: 'Program' })
    const kuran = liste.getByRole('tab', { name: "Kur'an-ı Kerim" })
    const universite = liste.getByRole('tab', { name: 'Üniversite' })
    await expect(kuran).toHaveAttribute('aria-selected', 'true')
    await kuran.focus()
    await page.keyboard.press('ArrowRight')
    await expect(universite).toHaveAttribute('aria-selected', 'true')
    await expect(page.getByRole('tabpanel', { name: 'Üniversite' })).toContainText('universite')
    await page.keyboard.press('End')
    await expect(liste.getByRole('tab', { name: 'Lise' })).toHaveAttribute('aria-selected', 'true')
  })

  test('uzun kelime yatay taşma üretmez; boş Optional çizilmez', async ({ page }) => {
    const tasma = await page.evaluate(
      () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
    )
    expect(tasma).toBeLessThanOrEqual(0)
    await expect(page.getByTestId('bos')).toHaveCount(0)
    await expect(page.getByTestId('dolu')).toHaveText('Dolu değer')
  })

  test('Photo: bulunamayan görselde kırık görsel görünmez', async ({ page }) => {
    await expect(page.getByRole('img', { name: 'Medrese iç mekânı' })).toBeVisible()
    await expect.poll(() => page.getByRole('img', { name: 'Bulunamayan görsel' }).count()).toBe(0)
  })
})
