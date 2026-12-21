import { expect, test, type Page } from '@playwright/test'
import tr from '../../src/messages/tr.json' with { type: 'json' }

// docs/10 → "Erişilebilirlik": klavye turu. Fare kullanılmaz; her adım Tab/Enter/Esc ile yapılır. Başlıklar "klavye" ile başlar (`pnpm test:e2e --grep klavye`).
// Menü, panel, arama ve dil seçicinin ayrıntılı `Esc`/odak hapsi testleri kendi dosyalarındadır (kabuk, medreseler, programlar, arama); burada bütün turun erişilebilir olduğu sınanır.
const SABIT_AN = new Date('2026-10-27T16:28:00+03:00')

async function ac(page: Page, adres: string) {
  await page.clock.setFixedTime(SABIT_AN)
  await page.goto(adres)
  await page.waitForFunction(() => {
    const oge = document.querySelector('[aria-haspopup]')
    return oge !== null && Object.keys(oge).some((k) => k.startsWith('__reactProps'))
  })
}

// Odaktaki öğenin görünür bir odak göstergesi var mı (outline veya gölge).
const odakGorunur = (page: Page) =>
  page.evaluate(() => {
    const oge = document.activeElement
    if (!oge || oge === document.body) return false
    const s = getComputedStyle(oge)
    const outline = s.outlineStyle !== 'none' && parseFloat(s.outlineWidth) > 0
    return outline || (s.boxShadow !== 'none' && s.boxShadow !== '')
  })

test.describe('klavye', () => {
  test('klavye: ilk Tab "İçeriğe geç" bağlantısıdır ve Enter odağı ana içeriğe taşır', async ({ page }) => {
    await ac(page, '/tr/vakfimiz')
    await page.keyboard.press('Tab')
    const baglanti = page.getByRole('link', { name: tr.nav.skipToContent, exact: true })
    await expect(baglanti).toBeFocused()
    await expect(baglanti).toBeVisible()
    await page.keyboard.press('Enter')
    await expect(page).toHaveURL(/#ana-icerik$/)
  })

  test('klavye: Tab ile gezilen ilk 25 durakta odak göstergesi görünür ve odak sayfadan çıkmaz', async ({ page }, testInfo) => {
    test.skip(testInfo.project.name !== 'masaustu', 'yalnızca masaüstü')
    await ac(page, '/tr')
    const gorunmeyen: string[] = []
    for (let i = 0; i < 25; i++) {
      await page.keyboard.press('Tab')
      const bilgi = await page.evaluate(() => {
        const oge = document.activeElement
        return oge && oge !== document.body ? `${oge.tagName.toLowerCase()} ${(oge.getAttribute('aria-label') ?? oge.textContent ?? '').trim().slice(0, 40)}` : null
      })
      expect(bilgi, `${i + 1}. Tab: odak sayfa dışına kaçtı`).not.toBeNull()
      if (!(await odakGorunur(page))) gorunmeyen.push(bilgi!)
    }
    expect(gorunmeyen).toEqual([])
  })

  test('klavye: dil seçici Enter ile açılır, Esc kapatır ve odak düğmeye döner', async ({ page }, testInfo) => {
    test.skip(testInfo.project.name !== 'masaustu', 'yalnızca masaüstü')
    await ac(page, '/tr/vakfimiz')
    const dugme = page.getByRole('button', { name: 'Dil seçin: Türkçe' })
    await dugme.focus()
    await page.keyboard.press('Enter')
    await expect(page.getByRole('menuitemradio').first()).toBeVisible()
    await page.keyboard.press('Escape')
    await expect(page.getByRole('menuitemradio')).toHaveCount(0)
    await expect(dugme).toBeFocused()
  })

  test('klavye: arama penceresi düğmeden Enter ile açılır, odak alandadır, Esc kapatır ve odak düğmeye döner', async ({ page }, testInfo) => {
    test.skip(testInfo.project.name !== 'masaustu', 'yalnızca masaüstü')
    await ac(page, '/tr/vakfimiz')
    const dugme = page.getByRole('button', { name: tr.header.search })
    await dugme.focus()
    await page.keyboard.press('Enter')
    await expect(page.getByRole('dialog')).toBeVisible()
    await expect(page.getByRole('dialog').getByRole('combobox', { name: tr.search.title })).toBeFocused()
    await page.keyboard.press('Escape')
    await expect(page.getByRole('dialog')).toHaveCount(0)
    await expect(dugme).toBeFocused()
  })

  test('klavye: telefonda Menü sekmesi Enter ile açılır, odak hapsi vardır, Esc kapatır', async ({ page }, testInfo) => {
    test.skip(testInfo.project.name !== 'telefon', 'yalnızca telefon')
    await ac(page, '/tr/vakfimiz')
    const dugme = page.locator('[data-kabuk="sekme-cubugu"]').getByRole('button', { name: 'Menü' })
    await dugme.focus()
    await page.keyboard.press('Enter')
    const menu = page.getByRole('dialog', { name: 'Menü' })
    await expect(menu).toBeVisible()
    for (let i = 0; i < 15; i++) {
      await page.keyboard.press('Tab')
      expect(await page.evaluate(() => document.activeElement?.closest('dialog') !== null), `${i + 1}. Tab`).toBe(true)
    }
    await page.keyboard.press('Escape')
    await expect(menu).toBeHidden()
    await expect(dugme).toBeFocused()
  })
})
