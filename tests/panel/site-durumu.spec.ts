import { expect, test } from '@playwright/test'
import { rolBaglami } from './yardimci'

// Site durumu ekranı (docs/12 → "Site durumu"): seed'deki bilinen bulgular seviye ve "Düzelt" bağlantısıyla; pano özeti; sol menü bağlantısı; rol kuralları.
test.describe.configure({ mode: 'serial' })

test('yönetici: seed bulguları gruplu, seviye rozetli ve "Düzelt" bağlantılı görünür', async ({ browser }) => {
  const yonetici = await rolBaglami(browser, 'yonetici')
  try {
    const sayfa = await yonetici.newPage()
    await sayfa.goto('/admin/site-durumu?yenile=1')
    const ekran = sayfa.locator('[data-site-durumu]')
    await expect(ekran).toBeVisible({ timeout: 90_000 })
    await expect(ekran.getByRole('heading', { level: 1, name: 'Site durumu' })).toBeVisible()
    await expect(ekran.locator('[data-site-ozeti]')).toContainText('uyarı')
    await expect(ekran.locator('[data-bulgu-grubu]').first()).toBeVisible()

    // Yer tutucu bulgusu: uyarı, neden ve çözüm metinleriyle; "Düzelt" ilgili kayda gider.
    const yerTutucu = ekran.locator('[data-bulgu][data-kimlik="yer-tutucu"]').first()
    await expect(yerTutucu).toHaveAttribute('data-seviye', 'warning')
    await expect(yerTutucu).toContainText('Neden önemli:')
    await expect(yerTutucu).toContainText('Nasıl düzeltilir:')
    const duzelt = yerTutucu.locator('[data-duzelt]')
    await expect(duzelt).toHaveAttribute('href', /^\/admin\/(collections|globals)\//)

    // Yayında olmayan dil seed'de kapalı olabilir; her durumda sistem bilgileri bölümleri vardır.
    await expect(ekran.locator('[data-yakinda]')).toBeVisible()
    await expect(ekran.locator('[data-gece-denetimi]')).toBeVisible()
    await expect(ekran.locator('[data-isler] [data-is]')).toHaveCount(4)
    await expect(ekran.locator('[data-degisiklikler]')).toBeVisible()

    // "Düzelt": kayıt ekranı açılır.
    const hedef = (await duzelt.getAttribute('href'))!
    await duzelt.click()
    await expect(sayfa).toHaveURL(new RegExp(hedef.split('?')[0]!.replace(/\//g, '\\/')), { timeout: 60_000 })
    await expect(sayfa.locator('[data-denetim-ozeti]')).toBeVisible({ timeout: 90_000 })
  } finally {
    await yonetici.close()
  }
})

test('"Yenile" bağlantısı önbelleği atlar; sol menüde Site durumu bağlantısı var', async ({ browser }) => {
  const yonetici = await rolBaglami(browser, 'yonetici')
  try {
    const sayfa = await yonetici.newPage()
    await sayfa.goto('/admin/site-durumu')
    await expect(sayfa.locator('[data-site-durumu]')).toBeVisible({ timeout: 90_000 })
    await expect(sayfa.locator('#nav-site-durumu')).toBeVisible()
    await expect(sayfa.locator('[data-yenile]')).toHaveAttribute('href', /\/admin\/site-durumu\?yenile=\d+/)
    await sayfa.locator('[data-yenile]').click()
    await expect(sayfa).toHaveURL(/yenile=\d+/)
    await expect(sayfa.locator('[data-site-ozeti]')).toBeVisible({ timeout: 90_000 })
  } finally {
    await yonetici.close()
  }
})

test('pano başında özet kutusu: sayılar, en önemli üç bulgu ve hızlı işlemler', async ({ browser }) => {
  const yonetici = await rolBaglami(browser, 'yonetici')
  try {
    const sayfa = await yonetici.newPage()
    await sayfa.goto('/admin')
    const ozet = sayfa.locator('[data-site-durumu-ozeti]')
    await expect(ozet).toBeVisible({ timeout: 90_000 })
    await expect(ozet).toContainText('Site durumu:')
    await expect(ozet).toContainText('Gece denetimi')
    expect(await ozet.locator('[data-en-onemli] li').count()).toBeLessThanOrEqual(3)
    await expect(ozet.locator('[data-hizli-islemler]').getByRole('link', { name: 'Yeni duyuru' })).toBeVisible()
    await expect(ozet.locator('[data-hizli-islemler]').getByRole('link', { name: 'Dersler' })).toBeVisible()
    await expect(ozet.locator('[data-hizli-islemler]').getByRole('link', { name: 'Üst şerit' })).toBeVisible()
    await expect(ozet.locator('[data-hizli-islemler]').getByRole('link', { name: 'Site durumu' })).toBeVisible()
  } finally {
    await yonetici.close()
  }
})

test('editör ekranı görür; yalnızca yöneticinin yazabildiği kayıtlarda "Yöneticiye iletin" yazar', async ({ browser }) => {
  const editor = await rolBaglami(browser, 'editor')
  try {
    const sayfa = await editor.newPage()
    await sayfa.goto('/admin/site-durumu')
    const ekran = sayfa.locator('[data-site-durumu]')
    await expect(ekran).toBeVisible({ timeout: 90_000 })
    await expect(sayfa.locator('#nav-site-durumu')).toBeVisible()
    const yoneticiye = ekran.locator('[data-bulgu]').filter({ has: sayfa.locator('[data-yoneticiye-ilet]') })
    expect(await yoneticiye.count()).toBeGreaterThan(0)
    // Bu satırlarda "Düzelt" bağlantısı yok.
    await expect(yoneticiye.first().locator('[data-duzelt]')).toHaveCount(0)
    // Editörün yazabildiği kayıtlarda "Düzelt" vardır.
    await expect(ekran.locator('[data-bulgu][data-kimlik="yer-tutucu"] [data-duzelt]').first()).toBeVisible()
    // Pano özeti de görünür.
    await sayfa.goto('/admin')
    await expect(sayfa.locator('[data-site-durumu-ozeti]')).toBeVisible({ timeout: 90_000 })
  } finally {
    await editor.close()
  }
})

test('çevirmen: menüde bağlantı ve pano özeti yok; ekran yetki mesajı verir', async ({ browser }) => {
  const cevirmen = await rolBaglami(browser, 'cevirmen')
  try {
    const sayfa = await cevirmen.newPage()
    await sayfa.goto('/admin')
    await expect(sayfa.locator('.dashboard, [class*="dashboard"]').first()).toBeVisible({ timeout: 90_000 })
    await expect(sayfa.locator('[data-site-durumu-ozeti]')).toHaveCount(0)
    await expect(sayfa.locator('#nav-site-durumu')).toHaveCount(0)
    await sayfa.goto('/admin/site-durumu')
    await expect(sayfa.locator('[data-site-durumu-yetki-yok]')).toBeVisible({ timeout: 90_000 })
    await expect(sayfa.locator('[data-bulgu]')).toHaveCount(0)
  } finally {
    await cevirmen.close()
  }
})
