import { expect, test } from '@playwright/test'
import { rolBaglami } from './yardimci'

// Roller ve Görünüm (docs/12 → "Roller"): editör Görünüm'ü ve Diller ve yasal metinler'i yalnızca okur; çevirmen Görünüm, Diller ve yasal metinler ve Arayüz metinlerini menüde görmez
// ve doğrudan adresle de açamaz.
const YONETICI_KAYITLARI = ['/admin/globals/appearance', '/admin/globals/admin-settings', '/admin/collections/ui-texts']

test('editör Diller ve yasal metinler ile Görünüm ve düzen\'i açar ama kaydedemez', async ({ browser }) => {
  const editor = await rolBaglami(browser, 'editor')
  try {
    for (const yol of ['/admin/globals/admin-settings', '/admin/globals/appearance']) {
      const sayfa = await editor.newPage()
      await sayfa.goto(`${yol}?locale=tr`)
      await sayfa.locator('[data-denetim-ozeti]').waitFor({ timeout: 90_000 })
      // Yazma yetkisi yoksa Payload kaydet ve yayınla düğmelerini çizmez.
      await expect(sayfa.locator('#action-save'), yol).toHaveCount(0)
      await expect(sayfa.locator('#action-save-draft'), yol).toHaveCount(0)
      await sayfa.close()
    }
    // Arayüz metinleri editöre kapalıdır.
    expect((await editor.request.get('/api/ui-texts?limit=1')).status()).toBe(403)
  } finally {
    await editor.close()
  }
})

test('çevirmen Görünüm, Diller ve yasal metinler ve Arayüz metinlerini menüde görmez; doğrudan adres de açılmaz', async ({ browser }) => {
  const cevirmen = await rolBaglami(browser, 'cevirmen')
  try {
    const sayfa = await cevirmen.newPage()
    await sayfa.goto('/admin')
    await expect(sayfa.locator('nav').first()).toBeVisible({ timeout: 90_000 })
    for (const yol of YONETICI_KAYITLARI) await expect(sayfa.locator(`nav a[href="${yol}"]`), yol).toHaveCount(0)
    for (const yol of ['/api/globals/appearance', '/api/globals/admin-settings', '/api/ui-texts?limit=1']) {
      expect([401, 403], yol).toContain((await cevirmen.request.get(yol)).status())
    }
    for (const yol of YONETICI_KAYITLARI) {
      await sayfa.goto(yol)
      await expect(sayfa.locator('[data-tema-secici], #action-save'), yol).toHaveCount(0)
    }
  } finally {
    await cevirmen.close()
  }
})
