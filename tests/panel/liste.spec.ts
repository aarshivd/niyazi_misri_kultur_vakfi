import { expect, test } from '@playwright/test'
import { duyuruOlustur, rolBaglami } from './yardimci'

// Liste görünümü (docs/12 → "Panel düzeni"): denetim durumu sütunu ve "Sorun var" süzgeci.
test('liste: denetim durumu ve güncellenme tarihi sütunları var; "Sorun var" yalnızca uyarılı ve engelli kayıtları gösterir', async ({ browser }) => {
  const editor = await rolBaglami(browser, 'editor')
  try {
    // Taslak kayıt hiç doğrulanmaz ama denetim durumu yine yazılır (engel yayını durdurur, taslağı değil).
    const temiz = await duyuruOlustur(editor, 'Liste temiz duyuru', false)
    const engelli = await duyuruOlustur(editor, 'Liste engelli duyuru: herkese açık', false)
    expect(temiz.id).not.toBe(engelli.id)

    const sayfa = await editor.newPage()
    await sayfa.goto('/admin/collections/announcements?limit=100')
    const tablo = sayfa.locator('table')
    await expect(tablo.getByRole('columnheader', { name: 'Denetim durumu' })).toBeVisible()
    await expect(tablo.getByRole('columnheader', { name: 'Güncellenme tarihi' }).first()).toBeVisible()
    await expect(tablo).toContainText('Liste temiz duyuru')
    await expect(tablo).toContainText('Liste engelli duyuru')

    await sayfa.locator('[data-sorun-var]').getByRole('button', { name: 'Sorun var' }).click()
    await expect(sayfa).toHaveURL(/reviewStatus/)
    await expect(sayfa.locator('table')).toContainText('Liste engelli duyuru', { timeout: 30_000 })
    await expect(sayfa.locator('table')).not.toContainText('Liste temiz duyuru')

    // Süzgeç kaldırılınca bütün kayıtlar geri gelir.
    await sayfa.locator('[data-sorun-var]').getByRole('button', { name: 'Sorun var süzgecini kaldır' }).click()
    await expect(sayfa.locator('table')).toContainText('Liste temiz duyuru', { timeout: 30_000 })
  } finally {
    await editor.close()
  }
})
