import { expect, test, type BrowserContext } from '@playwright/test'
import { duyuruOlustur, duzenlemeEkraniAc, otomatikKaydet, rolBaglami } from './yardimci'

// Değişiklik günlüğü (docs/12 → "Geri alma"): satırlar doğru kullanıcı ve eylemle, sürüme bağlantılı; otomatik kayıt yazılmaz.
async function satirSayisi(baglam: BrowserContext, docId: number): Promise<number> {
  const y = await baglam.request.get(`/api/audit-logs?where[entity][equals]=announcements&where[docId][equals]=${docId}&limit=100&depth=0`)
  return ((await y.json()) as { totalDocs: number }).totalDocs
}

test('günlük: yayınlama satırı kullanıcı ve sürüm bağlantısıyla listelenir; otomatik kayıt satır eklemez', async ({ browser }) => {
  const editor = await rolBaglami(browser, 'editor')
  try {
    const d = await duyuruOlustur(editor, 'Günlük arayüz denemesi')
    const olusturmadan = await satirSayisi(editor, d.id)
    expect(olusturmadan).toBeGreaterThanOrEqual(1)
    await otomatikKaydet(editor, d.id, { title: 'Günlük arayüz otomatik kaydı' })
    expect(await satirSayisi(editor, d.id)).toBe(olusturmadan)

    // Panelden yayınla.
    const sayfa = await editor.newPage()
    await duzenlemeEkraniAc(sayfa, `/admin/collections/announcements/${d.id}`)
    await sayfa.locator('#field-title').fill('Günlük arayüz yayınlanan başlık')
    await sayfa.locator('#action-save').click()
    await expect.poll(() => satirSayisi(editor, d.id), { timeout: 30_000 }).toBe(olusturmadan + 1)

    // Liste: eylem, başlık, kullanıcı ve sürüm bağlantısı.
    await sayfa.goto('/admin/collections/audit-logs?limit=100&sort=-createdAt')
    const satir = sayfa.locator('tbody tr').filter({ hasText: 'Günlük arayüz yayınlanan başlık' }).first()
    await expect(satir).toBeVisible({ timeout: 30_000 })
    await expect(satir).toContainText('Yayınlandı')
    await expect(satir).toContainText('Test Editörü')
    await expect(satir).toContainText('announcements')
    const baglanti = satir.getByRole('link', { name: 'Sürümü aç' })
    await expect(baglanti).toHaveAttribute('href', new RegExp(`/admin/collections/announcements/${d.id}/versions/\\d+`))
    await baglanti.click()
    // Sürüm sayfası `next dev`'de ilk ziyarette derlenir (5 sn varsayılanını aşar; tam panel turunda kırılıyordu): sonraki adımla aynı bekleme.
    await expect(sayfa).toHaveURL(new RegExp(`/versions/\\d+`), { timeout: 60_000 })
    await expect(sayfa.getByText('Günlük arayüz yayınlanan başlık').first()).toBeVisible({ timeout: 30_000 })
  } finally {
    await editor.close()
  }
})

test('günlük: çevirmen günlüğü görmez (okuma erişimi yok)', async ({ browser }) => {
  const cevirmen = await rolBaglami(browser, 'cevirmen')
  try {
    const y = await cevirmen.request.get('/api/audit-logs?limit=1')
    expect(y.status()).toBe(403)
  } finally {
    await cevirmen.close()
  }
})
