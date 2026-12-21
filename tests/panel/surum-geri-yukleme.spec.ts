import { expect, test, type BrowserContext, type Page } from '@playwright/test'
import { duyuruOlustur, otomatikKaydet, rolBaglami } from './yardimci'

// Sürüm geri yükleme (docs/12 → "Sürümler"): yayımlanmış sürümün düz geri yüklemesi reddedilir, "Taslak olarak geri yükle" çalışır; taslak sürümün düz geri yüklemesi
// kaydı yayından kaldırmaz.
type Surum = { id: string; version: { _status?: string; title?: string } }

async function surumler(baglam: BrowserContext, id: number): Promise<Surum[]> {
  const y = await baglam.request.get(`/api/announcements/versions?where[parent][equals]=${id}&sort=createdAt&depth=0&locale=tr&limit=50`)
  return ((await y.json()) as { docs: Surum[] }).docs
}
const yayindakiBaslik = async (baglam: BrowserContext, id: number) =>
  ((await (await baglam.request.get(`/api/announcements/${id}?draft=false&depth=0&locale=tr&fallback-locale=none`)).json()) as { title?: string; _status?: string })
const taslakBasligi = async (baglam: BrowserContext, id: number) =>
  ((await (await baglam.request.get(`/api/announcements/${id}?draft=true&depth=0&locale=tr&fallback-locale=none`)).json()) as { title?: string }).title

async function surumEkraniAc(sayfa: Page, id: number, surumId: string) {
  await sayfa.goto(`/admin/collections/announcements/${id}/versions/${surumId}?locale=tr`)
  await expect(sayfa.locator('.restore-version').first()).toBeVisible({ timeout: 90_000 })
}
const onayla = (sayfa: Page) => sayfa.locator('#confirm-action').click()

test('yayımlanmış sürüm: düz geri yükleme reddedilir (Türkçe ileti), "Taslak olarak geri yükle" yayındakini değiştirmez', async ({ browser }) => {
  const editor = await rolBaglami(browser, 'editor')
  try {
    const d = await duyuruOlustur(editor, 'Sürüm arayüz bir')
    const guncelle = await editor.request.patch(`/api/announcements/${d.id}?locale=tr`, { data: { title: 'Sürüm arayüz iki', _status: 'published' } })
    expect(guncelle.status()).toBe(200)
    const ilk = (await surumler(editor, d.id)).find((s) => s.version._status === 'published' && s.version.title === 'Sürüm arayüz bir')
    expect(ilk).toBeDefined()

    const sayfa = await editor.newPage()
    await surumEkraniAc(sayfa, d.id, ilk!.id)
    // Düz geri yükleme
    await sayfa.locator('.restore-version button').first().click()
    await onayla(sayfa)
    await expect(sayfa.getByText(/Sürüm geri yüklenemedi/).first()).toBeVisible({ timeout: 20_000 })
    expect((await yayindakiBaslik(editor, d.id)).title).toBe('Sürüm arayüz iki')

    // Taslak olarak geri yükle
    await surumEkraniAc(sayfa, d.id, ilk!.id)
    await sayfa.locator('.restore-version .popup-button').first().click()
    await sayfa.getByText('Taslak olarak geri yükle', { exact: false }).first().click()
    await onayla(sayfa)
    await expect(sayfa).toHaveURL(new RegExp(`/collections/announcements/${d.id}([?]|$)`), { timeout: 30_000 })
    expect((await yayindakiBaslik(editor, d.id)).title).toBe('Sürüm arayüz iki')
    expect(await taslakBasligi(editor, d.id)).toBe('Sürüm arayüz bir')
  } finally {
    await editor.close()
  }
})

test('taslak sürüm: düz "Bu sürümü geri yükle" kaydı yayından kaldırmaz', async ({ browser }) => {
  const editor = await rolBaglami(browser, 'editor')
  try {
    const d = await duyuruOlustur(editor, 'Sürüm taslak yayında')
    await otomatikKaydet(editor, d.id, { title: 'Sürüm taslak ilk' })
    await otomatikKaydet(editor, d.id, { title: 'Sürüm taslak ikinci' })
    await editor.request.patch(`/api/announcements/${d.id}?draft=true&locale=tr`, { data: { title: 'Sürüm taslak üçüncü', _status: 'draft' } })
    const taslak = (await surumler(editor, d.id)).find((s) => s.version._status === 'draft' && s.version.title !== 'Sürüm taslak üçüncü')
    expect(taslak).toBeDefined()

    const sayfa = await editor.newPage()
    await surumEkraniAc(sayfa, d.id, taslak!.id)
    await sayfa.locator('.restore-version button').first().click()
    await onayla(sayfa)
    await expect(sayfa).toHaveURL(new RegExp(`/collections/announcements/${d.id}([?]|$)`), { timeout: 30_000 })
    const yayinda = await yayindakiBaslik(editor, d.id)
    expect(yayinda._status).toBe('published')
    expect(yayinda.title).toBe('Sürüm taslak yayında')
  } finally {
    await editor.close()
  }
})

test('çevirmen sürüm geri yükleyemez (düğme çalışmaz; uç nokta 403)', async ({ browser }) => {
  const editor = await rolBaglami(browser, 'editor')
  const cevirmen = await rolBaglami(browser, 'cevirmen')
  try {
    const d = await duyuruOlustur(editor, 'Sürüm çevirmen denemesi')
    const surum = (await surumler(editor, d.id))[0]!
    const y = await cevirmen.request.post(`/api/announcements/versions/${surum.id}?draft=true`)
    expect(y.status()).toBe(403)
  } finally {
    await cevirmen.close()
    await editor.close()
  }
})
