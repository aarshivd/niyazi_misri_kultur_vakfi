import { expect, test } from '@playwright/test'
import { duyuruOlustur, duzenlemeEkraniAc, rolBaglami } from './yardimci'

// Karakter sayacı ve denetim kutusu (docs/12 → "Denetim kutusu, sayaçlar ve yayın onayı").
test.describe('karakter sayacı', () => {
  test('başlık sayacı önerilen ve en fazla sınırlarında renk/seviye değiştirir', async ({ browser }) => {
    const editor = await rolBaglami(browser, 'editor')
    try {
      const d = await duyuruOlustur(editor, 'Sayaç denemesi duyurusu', false)
      const sayfa = await editor.newPage()
      await duzenlemeEkraniAc(sayfa, `/admin/collections/announcements/${d.id}`)
      const sayac = sayfa.locator('#field-title').locator('xpath=ancestor::*[contains(@class,"field-type")][1]').locator('[data-karakter-sayaci]')

      await sayfa.locator('#field-title').fill('a'.repeat(20))
      await expect(sayac).toHaveText('20 / 70 · en fazla 90')
      await expect(sayac).toHaveAttribute('data-seviye', 'tamam')

      await sayfa.locator('#field-title').fill('a'.repeat(80))
      await expect(sayac).toHaveText('80 / 70 · en fazla 90')
      await expect(sayac).toHaveAttribute('data-seviye', 'uyari')

      await sayfa.locator('#field-title').fill('a'.repeat(95))
      await expect(sayac).toContainText('95 / 70 · en fazla 90')
      await expect(sayac).toContainText('sınır aşıldı')
      await expect(sayac).toHaveAttribute('data-seviye', 'engel')
      // Alanın kendi açıklaması korunur.
      await expect(sayfa.locator('.field-description-title')).toContainText('Önerilen 70, en fazla 90')
    } finally {
      await editor.close()
    }
  })

  test('açıklamalı her sınırlı alanda sayaç var (özet, textarea)', async ({ browser }) => {
    const editor = await rolBaglami(browser, 'editor')
    try {
      const d = await duyuruOlustur(editor, 'Özet sayacı denemesi', false)
      const sayfa = await editor.newPage()
      await duzenlemeEkraniAc(sayfa, `/admin/collections/announcements/${d.id}`)
      await sayfa.locator('#field-excerpt').fill('b'.repeat(10))
      await expect(sayfa.locator('[data-karakter-sayaci]').filter({ hasText: '10 / 160 · en fazla 220' })).toBeVisible()
    } finally {
      await editor.close()
    }
  })
})

test.describe('denetim kutusu', () => {
  test('kenar çubuğunun başında; engel, uyarı ve bilgi satırlarını gösterir; "Alana git" alanı odaklar', async ({ browser }) => {
    const editor = await rolBaglami(browser, 'editor')
    try {
      const d = await duyuruOlustur(editor, 'Denetim kutusu denemesi', false)
      const sayfa = await editor.newPage()
      await duzenlemeEkraniAc(sayfa, `/admin/collections/announcements/${d.id}`)
      const kutu = sayfa.locator('[data-denetim-kutusu]')
      await expect(kutu).toBeVisible()
      // Kenar çubuğunun ilk öğesi.
      const kenar = sayfa.locator('.document-fields__sidebar-fields')
      await expect(kenar.locator('> *').first().locator('[data-denetim-kutusu]')).toBeVisible()
      // Temiz kayıtta yalnızca bilgi satırı (ana sayfada son dört).
      await expect(kutu.locator('[data-seviye="bilgi"]').first()).toContainText('en yeni dört duyuru')
      await expect(kutu.locator('[data-seviye="engel"]')).toHaveCount(0)

      // Kesin ifade: engel; kutu canlı güncellenir ve "Alana git" başlığı odaklar.
      await sayfa.locator('#field-title').fill('Bu ders herkese açık')
      const engel = kutu.locator('[data-seviye="engel"]')
      await expect(engel).toHaveCount(1, { timeout: 15_000 })
      await expect(engel).toContainText('herkese açık')
      await expect(kutu.locator('[data-denetim-ozeti]')).toContainText('1 engel')
      await sayfa.locator('#field-excerpt').click()
      await engel.getByRole('button', { name: 'Alana git' }).click()
      await expect(sayfa.locator('#field-title')).toBeFocused()

      // Bağlamsal ifade: uyarı. Başlık sınırı aşılırsa engel; düzeltilince kutu temizlenir.
      await sayfa.locator('#field-title').fill('Ücretsiz kitap dağıtımı')
      await expect(kutu.locator('[data-seviye="uyari"]')).toHaveCount(1, { timeout: 15_000 })
      await expect(kutu.locator('[data-seviye="engel"]')).toHaveCount(0)
      await sayfa.locator('#field-title').fill('a'.repeat(95))
      await expect(kutu.locator('[data-seviye="engel"]')).toContainText('en fazla 90 karakter', { timeout: 15_000 })
      await sayfa.locator('#field-title').fill('Güzel bir ders')
      await expect(kutu.locator('[data-seviye="engel"]')).toHaveCount(0, { timeout: 15_000 })
    } finally {
      await editor.close()
    }
  })

  test('metne yazılmış koordinat engel olur ve değer kutuda tekrarlanmaz', async ({ browser }) => {
    const editor = await rolBaglami(browser, 'editor')
    try {
      const d = await duyuruOlustur(editor, 'Koordinat denemesi', false)
      const sayfa = await editor.newPage()
      await duzenlemeEkraniAc(sayfa, `/admin/collections/announcements/${d.id}`)
      await sayfa.locator('#field-excerpt').fill('Konum 38.42597, 38.36257')
      const kutu = sayfa.locator('[data-denetim-kutusu]')
      await expect(kutu.locator('[data-seviye="engel"]')).toHaveCount(1, { timeout: 15_000 })
      await expect(kutu).not.toContainText('38.42597')
    } finally {
      await editor.close()
    }
  })

  test('çevirmen kutuyu görür ama sunucuya bağlı denetim çağrısı yapmaz (403 yok)', async ({ browser }) => {
    const editor = await rolBaglami(browser, 'editor')
    const cevirmen = await rolBaglami(browser, 'cevirmen')
    try {
      const d = await duyuruOlustur(editor, 'Çevirmen kutu denemesi', false)
      const sayfa = await cevirmen.newPage()
      const yasak: string[] = []
      const panelIstekleri: string[] = []
      sayfa.on('response', (y) => {
        if (y.status() === 403) yasak.push(y.url())
      })
      sayfa.on('request', (i) => {
        if (i.url().includes('/api/panel/')) panelIstekleri.push(i.url())
      })
      await duzenlemeEkraniAc(sayfa, `/admin/collections/announcements/${d.id}?locale=en`)
      const kutu = sayfa.locator('[data-denetim-kutusu]')
      await expect(kutu).toBeVisible()
      await sayfa.locator('#field-title').fill('Open to everyone')
      await expect(kutu.locator('[data-seviye="engel"]')).toHaveCount(1, { timeout: 15_000 })
      expect(panelIstekleri).toEqual([])
      expect(yasak).toEqual([])
    } finally {
      await editor.close()
      await cevirmen.close()
    }
  })
})
