import { expect, test, type BrowserContext, type Page } from '@playwright/test'
import { duyuruOlustur, duzenlemeEkraniAc, rolBaglami } from './yardimci'

// Zamanlanmış yayın (docs/12 → "Zamanlanmış yayın"): engelli kayıt panelden zamanlanamaz, okunur Türkçe ileti gösterilir ve iş oluşmaz.
// İş kuyruğu REST'ten okunmaz; kanca yalnızca kabul ettiği zamanlamaya "zamanlandı" günlük satırı yazar, sayım o satırlar üzerinden yapılır.
async function zamanlamaIsSayisi(baglam: BrowserContext, docId: number): Promise<number> {
  const y = await baglam.request.get(`/api/audit-logs?where[action][equals]=schedule&where[entity][equals]=announcements&where[docId][equals]=${docId}&limit=1&depth=0`)
  expect(y.status()).toBe(200)
  return ((await y.json()) as { totalDocs: number }).totalDocs
}

async function zamanlamaCekmecesiAc(sayfa: Page): Promise<void> {
  await sayfa.locator('#action-save-popup .popup-button').click()
  await sayfa.locator('#schedule-publish').click()
  await expect(sayfa.locator('.schedule-publish__scheduler')).toBeVisible()
}

async function yayinTuruSec(sayfa: Page, tur: 'Yayınla' | 'Yayından Kaldır'): Promise<void> {
  await sayfa.locator('.schedule-publish__type').getByText(tur, { exact: true }).click()
}

async function tarihYaz(sayfa: Page): Promise<void> {
  const girdi = sayfa.locator('#time input').first()
  await girdi.click()
  await sayfa.keyboard.type('12/12/2030 10:00 AM')
  await sayfa.keyboard.press('Enter')
}

test.describe('zamanlama reddi', () => {
  test('engelli taslak zamanlanamaz: Türkçe hata iletisi çıkar, zamanlama işi oluşmaz', async ({ browser }) => {
    const editor = await rolBaglami(browser, 'editor')
    const yonetici = await rolBaglami(browser, 'yonetici')
    try {
      const d = await duyuruOlustur(editor, 'Zamanlama reddi temiz başlık')
      const once = await zamanlamaIsSayisi(yonetici, d.id)
      const sayfa = await editor.newPage()
      await duzenlemeEkraniAc(sayfa, `/admin/collections/announcements/${d.id}`)
      await sayfa.locator('#field-title').fill('Bu ders herkese açık')
      await expect(sayfa.locator('#action-save')).toHaveAttribute('aria-disabled', 'true', { timeout: 15_000 })
      await zamanlamaCekmecesiAc(sayfa)
      await yayinTuruSec(sayfa, 'Yayınla')
      await tarihYaz(sayfa)
      await sayfa.locator('#scheduled-publish-save').click({ force: true })
      await expect(sayfa.getByText(/Bu kayıt şu an yayınlanamaz/).first()).toBeVisible({ timeout: 15_000 })
      expect(await zamanlamaIsSayisi(yonetici, d.id)).toBe(once)
    } finally {
      await editor.close()
      await yonetici.close()
    }
  })

  test('temiz taslak aynı yoldan zamanlanır: günlüğe "zamanlandı" satırı yazılır', async ({ browser }) => {
    const editor = await rolBaglami(browser, 'editor')
    const yonetici = await rolBaglami(browser, 'yonetici')
    try {
      const d = await duyuruOlustur(editor, 'Zamanlama temiz kayıt')
      const once = await zamanlamaIsSayisi(yonetici, d.id)
      const sayfa = await editor.newPage()
      await duzenlemeEkraniAc(sayfa, `/admin/collections/announcements/${d.id}`)
      await sayfa.locator('#field-title').fill('Zamanlama temiz kayıt değişti')
      await expect(sayfa.locator('#action-save')).not.toHaveAttribute('aria-disabled', 'true', { timeout: 15_000 })
      await zamanlamaCekmecesiAc(sayfa)
      await yayinTuruSec(sayfa, 'Yayınla')
      await tarihYaz(sayfa)
      await sayfa.locator('#scheduled-publish-save').click()
      await expect.poll(() => zamanlamaIsSayisi(yonetici, d.id), { timeout: 20_000 }).toBe(once + 1)
    } finally {
      await editor.close()
      await yonetici.close()
    }
  })

  test('çevirmen yayın akışına giremez: zamanlama işi API üzerinden de oluşmaz', async ({ browser }) => {
    const cevirmen = await rolBaglami(browser, 'cevirmen')
    const editor = await rolBaglami(browser, 'editor')
    const yonetici = await rolBaglami(browser, 'yonetici')
    try {
      const d = await duyuruOlustur(editor, 'Zamanlama çevirmen denemesi')
      const once = await zamanlamaIsSayisi(yonetici, d.id)
      const y = await cevirmen.request.post('/api/payload-jobs', {
        data: { taskSlug: 'schedulePublish', waitUntil: new Date(Date.now() + 3_600_000).toISOString(), input: { type: 'publish', doc: { relationTo: 'announcements', value: String(d.id) } } },
      })
      expect([401, 403]).toContain(y.status())
      expect(await zamanlamaIsSayisi(yonetici, d.id)).toBe(once)
    } finally {
      await cevirmen.close()
      await editor.close()
      await yonetici.close()
    }
  })
})
