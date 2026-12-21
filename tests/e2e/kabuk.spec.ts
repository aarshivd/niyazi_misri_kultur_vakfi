import { expect, test, type Page } from '@playwright/test'
import ar from '../../src/messages/ar.json' with { type: 'json' }
import en from '../../src/messages/en.json' with { type: 'json' }
import tr from '../../src/messages/tr.json' with { type: 'json' }

// Ortak yerleşim. Başlıklar "kabuk" içerir (`pnpm test:e2e --grep kabuk`). Sunucu: `pnpm start:test` (VISUAL_TEST=1, sabit an, görsel test verisi).
const SABIT_AN = new Date('2026-10-27T16:28:00+03:00')

// Sayfa açılır ve React bağlanana (hidrasyon) kadar beklenir: bağlanmadan tıklamak olayı kaçırır.
async function ac(page: Page, adres: string) {
  await page.clock.setFixedTime(SABIT_AN)
  await page.goto(adres)
  await page.waitForFunction(() => {
    const oge = document.querySelector('[aria-haspopup]')
    return oge !== null && Object.keys(oge).some((k) => k.startsWith('__reactProps'))
  })
}

test.describe('kabuk · masaüstü', () => {
  test.beforeEach(({}, testInfo) => {
    test.skip(testInfo.project.name !== 'masaustu', 'yalnızca masaüstü')
  })

  test('kabuk: üst şerit duyurusu ve namaz vakitleri (sıradaki vakit altın)', async ({ page }) => {
    await ac(page, '/tr/vakfimiz')
    const serit = page.locator('[data-kabuk="ust-serit"]')
    await expect(serit).toContainText("Kur'an-ı Kerim kış dönemi kayıtları açık.")
    await expect(serit.getByRole('link', { name: 'Son başvuru 15 Kasım' })).toHaveAttribute('href', '/tr/kayit-ve-iletisim?program=kuran#kayit')
    const vakitler = serit.getByRole('group', { name: tr.topStrip.prayerGroup })
    await expect(vakitler).toContainText('Akşam 17:40')
    await expect(vakitler.getByRole('listitem').filter({ hasText: 'Akşam' })).toHaveClass(/text-gold/)
    await expect(vakitler.getByRole('listitem').filter({ hasText: 'Öğle' })).not.toHaveClass(/text-gold/)
  })

  test('kabuk: üst menüde bulunulan sayfa işaretli, sekme çubuğu yok', async ({ page }) => {
    await ac(page, '/tr/vakfimiz')
    const menu = page.getByRole('navigation', { name: tr.nav.mainMenu })
    await expect(menu.getByRole('link', { name: 'Vakfımız' })).toHaveAttribute('aria-current', 'page')
    await expect(menu.getByRole('link', { name: 'Ana Sayfa' })).not.toHaveAttribute('aria-current', 'page')
    await expect(menu.getByRole('link')).toHaveCount(7)
    await expect(page.locator('[data-kabuk="sekme-cubugu"]')).toBeHidden()
    await expect(page.getByRole('link', { name: 'Kayıt Ol' })).toHaveAttribute('href', '/tr/kayit-ve-iletisim#kayit')
  })

  test('kabuk: dil seçici aynı sayfaya geçer ve sorguyu korur', async ({ page }) => {
    await ac(page, '/tr/vakfimiz?deneme=1')
    await page.getByRole('button', { name: 'Dil seçin: Türkçe' }).click()
    await page.getByRole('menuitemradio', { name: /العربية/ }).click()
    await expect(page).toHaveURL(/\/ar\/vakfimiz\?deneme=1$/)
    await expect(page.locator('html')).toHaveAttribute('dir', 'rtl')
    await expect(page.locator('html')).toHaveAttribute('lang', 'ar')
  })

  test('kabuk: logo kendi alanımızdan gelir ve yüklenir', async ({ page }) => {
    await ac(page, '/tr/vakfimiz')
    const logo = page.locator('[data-kabuk="ust-cubuk"] img').first()
    await expect(logo).toHaveAttribute('src', /^\/simge\/logo\?v=\d+$/)
    await expect.poll(() => logo.evaluate((i: HTMLImageElement) => i.complete && i.naturalWidth > 0)).toBe(true)
  })

  test('kabuk: sayfadaki hiçbir görsel adresi başka kökene (R2) gitmez', async ({ page }) => {
    await ac(page, '/tr/vakfimiz')
    const dis = await page.evaluate(() => {
      const adresler: string[] = []
      for (const img of document.querySelectorAll('img')) {
        if (img.getAttribute('src')) adresler.push(img.getAttribute('src')!)
        for (const parca of (img.getAttribute('srcset') ?? '').split(',')) {
          const u = parca.trim().split(/\s+/)[0]
          if (u) adresler.push(u)
        }
      }
      return adresler.filter((u) => !(u.startsWith('/') && !u.startsWith('//')) && new URL(u, location.href).origin !== location.origin)
    })
    expect(dis).toEqual([])
  })

  for (const [dil, mesajlar] of [
    ['tr', tr],
    ['en', en],
    ['ar', ar],
  ] as const) {
    test(`kabuk: alt bilgi bağlantıları Görünüm ve düzen'den, otomatik yazılar ${dil} dilinde`, async ({ page }) => {
      await ac(page, `/${dil}/vakfimiz`)
      const alt = page.locator('[data-kabuk="alt-bilgi"]')
      await expect(alt.getByRole('link', { name: mesajlar.footer.historyAims })).toHaveAttribute('href', `/${dil}/vakfimiz#tarihce`)
      await expect(alt.getByRole('link', { name: mesajlar.footer.quran })).toHaveAttribute('href', `/${dil}/programlar?tur=kuran`)
      await expect(alt.getByRole('link', { name: mesajlar.footer.kvkk })).toBeVisible()
      await expect(alt.getByRole('link', { name: mesajlar.footer.cookies })).toBeVisible()
      await expect(alt.getByRole('link', { name: mesajlar.footer.imprint })).toBeVisible()
    })
  }

  test('kabuk: alt bilgide Açık Rıza Metni yok, id verilmemiş, sosyal bağlantılar dolu', async ({ page }) => {
    await ac(page, '/tr/vakfimiz')
    const alt = page.locator('[data-kabuk="alt-bilgi"]')
    await expect(alt).not.toContainText('Açık Rıza')
    expect(await alt.getAttribute('id')).toBeNull()
    for (const ad of ['YouTube', 'Instagram', 'X', 'Facebook', tr.subscribe.channelLabel]) {
      await expect(alt.getByRole('link', { name: ad, exact: true })).toHaveAttribute('target', '_blank')
    }
    await expect(alt.getByRole('link', { name: tr.subscribe.channel })).toBeVisible()
  })

  test('kabuk: VISUAL_TEST açıkken Bildirimleri Aç tasarımdaki gibi görünür', async ({ page }) => {
    await ac(page, '/tr/vakfimiz')
    await expect(page.locator('[data-kabuk="alt-bilgi"]').getByRole('button', { name: tr.subscribe.enable })).toBeVisible()
  })
})

test.describe('kabuk · telefon', () => {
  test.beforeEach(({}, testInfo) => {
    test.skip(testInfo.project.name !== 'telefon', 'yalnızca telefon')
  })

  test('kabuk: sekme çubuğu, etkin sekme ve yer tutan boşluk', async ({ page }) => {
    await ac(page, '/tr/vakfimiz')
    const cubuk = page.locator('[data-kabuk="sekme-cubugu"]')
    await expect(cubuk).toBeVisible()
    await expect(cubuk.getByRole('link')).toHaveCount(4)
    await expect(page.locator('[data-kabuk="ust-serit"]')).toBeHidden()
    await expect(cubuk.getByRole('link', { name: 'Kayıt' })).toHaveAttribute('href', '/tr/kayit-ve-iletisim#kayit')
  })

  test('kabuk: menü açılır; Esc, ×, arka plan kapatır; odak geri döner; kaydırma kilitlenir', async ({ page }) => {
    await ac(page, '/tr/vakfimiz')
    const menuDugmesi = page.locator('[data-kabuk="sekme-cubugu"]').getByRole('button', { name: 'Menü' })
    const menu = page.getByRole('dialog', { name: 'Menü' })
    const kilit = () => page.evaluate(() => getComputedStyle(document.documentElement).overflow)

    await menuDugmesi.click()
    await expect(menu).toBeVisible()
    await expect(menuDugmesi).toHaveAttribute('aria-expanded', 'true')
    expect(await kilit()).toBe('hidden')

    await page.keyboard.press('Escape')
    await expect(menu).toBeHidden()
    await expect(menuDugmesi).toBeFocused()
    expect(await kilit()).not.toBe('hidden')

    await menuDugmesi.click()
    await menu.getByRole('button', { name: tr.header.closeMenu }).click()
    await expect(menu).toBeHidden()
    await expect(menuDugmesi).toBeFocused()

    await menuDugmesi.click()
    await expect(menu).toBeVisible()
    await page.mouse.click(195, 40) // menünün üstündeki arka plan
    await expect(menu).toBeHidden()
  })

  test('kabuk: menüdeki bağlantı gezinir, menü kapanır ve kaydırma kilidi kalkar', async ({ page }) => {
    await ac(page, '/tr')
    await page.locator('[data-kabuk="sekme-cubugu"]').getByRole('button', { name: 'Menü' }).click()
    const menu = page.getByRole('dialog', { name: 'Menü' })
    await menu.getByRole('link', { name: 'Vakfımız' }).click()
    await expect(page).toHaveURL(/\/tr\/vakfimiz$/)
    await expect(menu).toBeHidden()
    expect(await page.evaluate(() => getComputedStyle(document.documentElement).overflow)).not.toBe('hidden')
    // Sekme çubuğunda Menü artık etkin değil.
    await expect(page.locator('[data-kabuk="sekme-cubugu"]').getByRole('button', { name: 'Menü' })).toHaveAttribute('aria-expanded', 'false')
  })

  test('kabuk: menüdeki dil çipi sayfayı o dilde açar ve sorguyu korur', async ({ page }) => {
    await ac(page, '/tr/vakfimiz?deneme=1')
    await page.locator('[data-kabuk="sekme-cubugu"]').getByRole('button', { name: 'Menü' }).click()
    await page.getByRole('dialog', { name: 'Menü' }).getByRole('button', { name: 'English' }).click()
    await expect(page).toHaveURL(/\/en\/vakfimiz\?deneme=1$/)
  })

  test('kabuk: Arapçada menü sağdan sola ve Arapça metinlerle', async ({ page }) => {
    await ac(page, '/ar')
    await expect(page.locator('html')).toHaveAttribute('dir', 'rtl')
    await page.locator('[data-kabuk="sekme-cubugu"]').getByRole('button', { name: ar.menu.tabMenu }).click()
    const menu = page.getByRole('dialog', { name: ar.menu.title })
    await expect(menu).toBeVisible()
    await expect(menu.getByRole('link', { name: ar.menu.items.madrasas })).toBeVisible()
    await expect(menu.getByRole('button', { name: 'Türkçe' })).toHaveAttribute('aria-pressed', 'false')
    await expect(menu.getByRole('button', { name: 'العربية' })).toHaveAttribute('aria-pressed', 'true')
  })

  test('kabuk: VISUAL_TEST açıkken Ana ekrana ekleyin kutusu ve hızlı eylemler görünür', async ({ page }) => {
    await ac(page, '/tr/vakfimiz')
    const alt = page.locator('[data-kabuk="alt-bilgi"]')
    await expect(alt.getByRole('button', { name: new RegExp(tr.pwa.title) })).toBeVisible()
    await expect(alt.getByText(tr.actions.call, { exact: true })).toBeVisible()
    await expect(alt.getByText(tr.actions.whatsapp, { exact: true }).first()).toBeVisible()
  })
})

test.describe('kabuk · ortak', () => {
  for (const adres of ['/tr', '/tr/vakfimiz', '/tr/olmayan-sayfa']) {
    test(`kabuk: ${adres} sayfasında tek <main> var`, async ({ page }) => {
      await page.goto(adres)
      await expect(page.locator('main')).toHaveCount(1)
    })
  }
})

test.describe('kabuk · DetailPanel', () => {
  test('kabuk: panel klavyeyle kullanılır, odak hapsi, Esc kapatır, odak geri döner', async ({ page }) => {
    await ac(page, '/tr/bilesenler')
    const acan = page.getByRole('button', { name: 'Paneli aç (a)' })
    await acan.focus()
    await page.keyboard.press('Enter')
    const panel = page.getByRole('dialog', { name: /Örnek panel a/ })
    await expect(panel).toBeVisible()
    await expect(page).toHaveURL(/\?ornek=a$/)
    for (let i = 0; i < 12; i++) {
      await page.keyboard.press('Tab')
      expect(await page.evaluate(() => document.activeElement?.closest('dialog') !== null)).toBe(true)
    }
    await page.keyboard.press('Escape')
    await expect(panel).toBeHidden()
    await expect(page).toHaveURL(/\/tr\/bilesenler$/)
    await expect(acan).toBeFocused()
  })

  test('kabuk: geri tuşu paneli kapatır ve yeniden açmaz; × ve arka plan da kapatır', async ({ page }) => {
    await ac(page, '/tr/bilesenler')
    const panel = page.getByRole('dialog', { name: /Örnek panel a/ })
    await page.getByRole('button', { name: 'Paneli aç (a)' }).click()
    await expect(panel).toBeVisible()
    await page.goBack()
    await expect(panel).toBeHidden()
    await expect(page).toHaveURL(/\/tr\/bilesenler$/)
    await page.goForward()
    await expect(panel).toBeVisible()

    await panel.getByRole('button', { name: tr.actions.close }).click()
    await expect(panel).toBeHidden()
    await expect(page).toHaveURL(/\/tr\/bilesenler$/)
  })

  test('kabuk: doğrudan adresle gelinen panel kapatılınca adres temizlenir ve sitede kalınır', async ({ page }) => {
    await page.clock.setFixedTime(SABIT_AN)
    await page.goto('/tr/bilesenler?ornek=a')
    const panel = page.getByRole('dialog', { name: /Örnek panel a/ })
    await expect(panel).toBeVisible()
    await panel.getByRole('button', { name: tr.actions.close }).click()
    await expect(panel).toBeHidden()
    await expect(page).toHaveURL(/\/tr\/bilesenler$/)
    await expect(page.getByRole('button', { name: 'Paneli aç (a)' })).toBeVisible()
  })

  test('kabuk: bilinmeyen değer paneli açmaz ve adresten sessizce silinir', async ({ page }) => {
    await page.goto('/tr/bilesenler?ornek=yok')
    await expect(page).toHaveURL(/\/tr\/bilesenler$/)
    await expect(page.getByRole('dialog')).toHaveCount(0)
  })

  test('kabuk: Arapçada panel soldan açılır, Türkçede sağdan', async ({ page }, testInfo) => {
    test.skip(testInfo.project.name !== 'masaustu', 'yan panel yalnızca masaüstünde')
    await page.goto('/ar/bilesenler?ornek=a')
    const arPanel = page.getByRole('dialog')
    await expect(arPanel).toBeVisible()
    expect((await arPanel.boundingBox())!.x).toBeLessThan(5)
    await page.keyboard.press('Escape')

    await page.goto('/tr/bilesenler?ornek=a')
    const trPanel = page.getByRole('dialog')
    await expect(trPanel).toBeVisible()
    const kutu = (await trPanel.boundingBox())!
    expect(kutu.x + kutu.width).toBeGreaterThan(1435)
  })
})
