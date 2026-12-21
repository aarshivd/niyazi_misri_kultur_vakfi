import { expect, test } from '@playwright/test'
import { duyuruOlustur, duzenlemeEkraniAc, rolBaglami } from './yardimci'

// Belge kilidi (docs/12 → "Eşzamanlı düzenleme"): bir kullanıcı kaydı düzenlerken başkası açınca uyarılır; kilidi alan kullanıcının adı görünür, sessiz ezme olmaz.
test('iki oturum: ikinci kullanıcı kilitli belgeyi açınca uyarılır ve kilidi alanın adı görünür', async ({ browser }) => {
  const editor = await rolBaglami(browser, 'editor')
  const yonetici = await rolBaglami(browser, 'yonetici')
  try {
    const d = await duyuruOlustur(editor, 'Belge kilidi denemesi')
    const birinci = await editor.newPage()
    await duzenlemeEkraniAc(birinci, `/admin/collections/announcements/${d.id}`)
    // Düzenlemeye başla: kilit, ilk değişiklikte alınır.
    await birinci.locator('#field-title').fill('Belge kilidi düzenleniyor')
    await expect.poll(async () => ((await (await yonetici.request.get(`/api/payload-locked-documents?depth=0&limit=5`)).json()) as { totalDocs?: number }).totalDocs ?? 0, { timeout: 30_000 }).toBeGreaterThan(0)

    const ikinci = await yonetici.newPage()
    await ikinci.goto(`/admin/collections/announcements/${d.id}?locale=tr`)
    const pencere = ikinci.getByRole('dialog').first()
    await expect(pencere).toBeVisible({ timeout: 90_000 })
    await expect(pencere).toContainText('editor@ornek.test')
    await expect(pencere.getByRole('button', { name: 'Devralmak' })).toBeVisible()
    // Salt okunur görüntüleme: ezme riski olmadan içerik görülür, alan düzenlenemez.
    await pencere.getByRole('button', { name: 'Salt okunur olarak görüntüle' }).click()
    await expect(pencere).toBeHidden()
    await expect(ikinci.locator('#field-title')).toBeDisabled()
  } finally {
    await yonetici.close()
    await editor.close()
  }
})
