import { expect, test, type BrowserContext, type Page } from '@playwright/test'
import { BASE_URL, rolBaglami } from './yardimci'

// Arayüz metinleri paneli (docs/12 → "Arayüz metinleri"): gezgin, anahtar seçimi, öntanımlı metin ipucu, doğrulama engeli, yayın ve "Varsayılana dön".
const YAYIN_DUGMESI = '#action-save'
test.describe.configure({ mode: 'serial' })

async function olustur(baglam: BrowserContext, anahtar: string, deger: string, yayinla: boolean): Promise<number> {
  const y = await baglam.request.post(`/api/ui-texts?locale=tr${yayinla ? '' : '&draft=true'}`, {
    data: { key: anahtar, value: deger, ...(yayinla ? { _status: 'published' } : { _status: 'draft' }) },
  })
  expect(y.status(), await y.text()).toBe(201)
  return ((await y.json()) as { doc: { id: number } }).doc.id
}

async function kaydiAc(baglam: BrowserContext, id: number): Promise<Page> {
  const sayfa = await baglam.newPage()
  await sayfa.goto(`/admin/collections/ui-texts/${id}?locale=tr`)
  await sayfa.locator('[data-denetim-ozeti]').waitFor({ timeout: 90_000 })
  return sayfa
}

test('liste üstünde gezgin: gruplu, aranabilir; "Değiştir" kaydı açar (yoksa oluşturur)', async ({ browser }) => {
  const yonetici = await rolBaglami(browser, 'yonetici')
  try {
    const sayfa = await yonetici.newPage()
    await sayfa.goto('/admin/collections/ui-texts?locale=tr')
    const gezgin = sayfa.locator('[data-arayuz-gezgini]')
    await expect(gezgin).toBeVisible({ timeout: 90_000 })
    await expect(gezgin.locator('[data-gezgin-grup]').first()).toBeVisible({ timeout: 30_000 })

    await gezgin.getByRole('searchbox', { name: 'Arayüz metinlerinde ara' }).fill('brand.line2')
    const satir = gezgin.locator('[data-gezgin-satir="brand.line2"]')
    await expect(satir).toBeVisible()
    await expect(satir).toHaveAttribute('data-durum', 'degismedi')
    await expect(satir).toContainText('KÜLTÜR VAKFI')
    await expect(gezgin.locator('[data-gezgin-satir]')).toHaveCount(1)

    await satir.getByRole('button', { name: 'Değiştir' }).click()
    await expect(sayfa).toHaveURL(/\/admin\/collections\/ui-texts\/\d+/, { timeout: 60_000 })
    await expect(sayfa.locator('#field-key')).toHaveValue('brand.line2')
    await expect(sayfa.locator('#field-key')).toHaveAttribute('readonly', '')
    // Öntanımlı metin ve sınır ipucu.
    await expect(sayfa.locator('[data-arayuz-ipucu]')).toContainText('KÜLTÜR VAKFI')
    await expect(sayfa.locator('[data-arayuz-ipucu] [data-karakter-sayaci]')).toContainText('0 / 15 · en fazla 18')
  } finally {
    await yonetici.close()
  }
})

test('yeni kayıtta anahtar seçimi aranabilir listeden gelir (anahtar adı veya metinle)', async ({ browser }) => {
  const yonetici = await rolBaglami(browser, 'yonetici')
  try {
    const sayfa = await yonetici.newPage()
    await sayfa.goto('/admin/collections/ui-texts/create?locale=tr')
    const alan = sayfa.locator('#field-key')
    await expect(alan).toBeVisible({ timeout: 90_000 })
    await expect(alan).not.toHaveAttribute('readonly', '')
    const liste = await alan.getAttribute('list')
    expect(liste).toBeTruthy()
    // Liste bütün anahtarları öntanımlı metinleriyle taşır.
    await expect(sayfa.locator(`datalist[id="${liste}"] option[value="nav.home"]`)).toHaveCount(1)
    await alan.fill('nav.home')
    await expect(sayfa.locator('[data-anahtar-varsayilani]')).toContainText('Ana Sayfa')
  } finally {
    await yonetici.close()
  }
})

test('yer tutucusu eksik metin denetim kutusunda engel olur ve yayınlanamaz; düzeltilince yayınlanır ve sitede görünür', async ({ browser }) => {
  const yonetici = await rolBaglami(browser, 'yonetici')
  const ziyaretci = await browser.newContext({ baseURL: BASE_URL })
  try {
    const id = await olustur(yonetici, 'header.nextPrayerLabel', 'Sıradaki: {name}', false)
    const sayfa = await kaydiAc(yonetici, id)
    await expect(sayfa.locator('[data-denetim-kutusu]')).toContainText('{time}', { timeout: 30_000 })
    await expect(sayfa.locator('[data-arayuz-ipucu] [data-ipucu-yer-tutucu]')).toContainText('{name}')
    await expect(sayfa.locator(YAYIN_DUGMESI)).toHaveAttribute('aria-disabled', 'true', { timeout: 30_000 })

    // Sunucu da reddeder.
    const red = await yonetici.request.patch(`/api/ui-texts/${id}?locale=tr`, { data: { _status: 'published' } })
    expect(red.status()).toBe(400)
    expect(await red.text()).toContain('{time}')

    // Düzeltilince engel kalkar; yayınlanır.
    await sayfa.locator('#field-value').fill('Bir sonraki vakit: {name} {time}')
    await expect(sayfa.locator(YAYIN_DUGMESI)).not.toHaveAttribute('aria-disabled', 'true', { timeout: 30_000 })
    const tamam = await yonetici.request.patch(`/api/ui-texts/${id}?locale=tr`, { data: { value: 'Bir sonraki vakit: {name} {time}', _status: 'published' } })
    expect(tamam.status(), await tamam.text()).toBe(200)
  } finally {
    await yonetici.close()
    await ziyaretci.close()
  }
})

test('yayınlanan metin sitede görünür; gezgin "Değişti" der; "Varsayılana dön" metni öntanımlıya döndürür', async ({ browser }) => {
  const yonetici = await rolBaglami(browser, 'yonetici')
  const ziyaretci = await browser.newContext({ baseURL: BASE_URL })
  try {
    await olustur(yonetici, 'nav.home', 'Başlangıç', true)
    const z = await ziyaretci.newPage()
    await z.goto('/tr')
    await expect(z.getByRole('link', { name: 'Başlangıç' }).first()).toBeVisible({ timeout: 60_000 })
    // Başka dilde Türkçe değişiklik görünmez: İngilizce öntanımlı kalır.
    await z.goto('/en')
    await expect(z.getByRole('link', { name: 'Home', exact: true }).first()).toBeVisible()

    const sayfa = await yonetici.newPage()
    await sayfa.goto('/admin/collections/ui-texts?locale=tr')
    const gezgin = sayfa.locator('[data-arayuz-gezgini]')
    await gezgin.getByRole('searchbox', { name: 'Arayüz metinlerinde ara' }).fill('nav.home')
    const satir = gezgin.locator('[data-gezgin-satir="nav.home"]')
    await expect(satir).toHaveAttribute('data-durum', 'degisti', { timeout: 60_000 })
    await expect(satir).toContainText('Başlangıç')
    await satir.getByRole('button', { name: 'Varsayılana dön' }).click()
    await expect(satir).toHaveAttribute('data-durum', 'copte', { timeout: 60_000 })

    await z.goto('/tr')
    await expect(z.getByRole('link', { name: 'Ana Sayfa' }).first()).toBeVisible({ timeout: 60_000 })
  } finally {
    await yonetici.close()
    await ziyaretci.close()
  }
})

test('editör ve çevirmen Arayüz metinleri koleksiyonuna giremez', async ({ browser }) => {
  for (const rol of ['editor', 'cevirmen'] as const) {
    const baglam = await rolBaglami(browser, rol)
    try {
      const y = await baglam.request.get('/api/ui-texts?limit=1')
      expect(y.status(), rol).toBe(403)
    } finally {
      await baglam.close()
    }
  }
})
