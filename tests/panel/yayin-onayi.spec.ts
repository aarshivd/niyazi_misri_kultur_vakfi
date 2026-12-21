import { expect, test, type BrowserContext, type Page } from '@playwright/test'
import { duyuruOlustur, duzenlemeEkraniAc, rolBaglami } from './yardimci'

// Yayın onayı penceresi ve "Nerede görünür?" kutusu (docs/12 → "Denetim kutusu, sayaçlar ve yayın onayı").
const YAYIN_DUGMESI = '#action-save'

async function yayindakiBaslik(baglam: BrowserContext, id: number, dil = 'tr'): Promise<string> {
  const y = await baglam.request.get(`/api/announcements/${id}?draft=false&depth=0&locale=${dil}&fallback-locale=none`)
  return ((await y.json()) as { title?: string }).title ?? ''
}

async function duzenle(baglam: BrowserContext, id: number, baslik: string): Promise<Page> {
  const sayfa = await baglam.newPage()
  await duzenlemeEkraniAc(sayfa, `/admin/collections/announcements/${id}`)
  await sayfa.locator('#field-title').fill(baslik)
  return sayfa
}

// Yayın isteklerini sayar: `_status: published` taşıyan PATCH.
function yayinIstekleri(sayfa: Page): string[] {
  const liste: string[] = []
  sayfa.on('request', (i) => {
    if (i.method() === 'PATCH' && i.url().includes('/api/announcements/') && !i.url().includes('autosave=true') && (i.postData() ?? '').includes('"published"')) liste.push(i.url())
  })
  return liste
}

test.describe('yayın onayı', () => {
  test('engel: pencere engelleri listeler, "Yine de yayınla" pasif, hiçbir yayın isteği gitmez; Düzeltmeye dön pencereyi kapatır', async ({ browser }) => {
    const editor = await rolBaglami(browser, 'editor')
    try {
      const d = await duyuruOlustur(editor, 'Onay engel yayındaki başlık')
      const sayfa = await duzenle(editor, d.id, 'Bu ders herkese açık')
      const istekler = yayinIstekleri(sayfa)
      // Düğme engel varken pasif görünür ama tıklanabilir.
      await expect(sayfa.locator(YAYIN_DUGMESI)).toHaveAttribute('aria-disabled', 'true', { timeout: 15_000 })
      // Playwright `aria-disabled` öğeyi "etkin değil" sayar; gerçek kullanıcı tıklar ve pencere açılır.
      await sayfa.locator(YAYIN_DUGMESI).click({ force: true })
      const pencere = sayfa.locator('[data-yayin-onayi][data-tur="engel"]')
      await expect(pencere).toBeVisible()
      await expect(pencere.locator('[data-engeller]')).toContainText('herkese açık')
      await expect(pencere.getByRole('button', { name: 'Yine de yayınla' })).toBeDisabled()
      await pencere.getByRole('button', { name: 'Düzeltmeye dön' }).click()
      await expect(pencere).toHaveCount(0)
      expect(istekler).toEqual([])
      expect(await yayindakiBaslik(editor, d.id)).toBe('Onay engel yayındaki başlık')

      // Düzeltince düğme tekrar etkin, pencere çıkmadan doğrudan yayınlanır.
      await sayfa.locator('#field-title').fill('Onay engel düzeltilmiş başlık')
      await expect(sayfa.locator(YAYIN_DUGMESI)).not.toHaveAttribute('aria-disabled', 'true', { timeout: 15_000 })
      await sayfa.locator(YAYIN_DUGMESI).click()
      await expect.poll(() => yayindakiBaslik(editor, d.id), { timeout: 30_000 }).toBe('Onay engel düzeltilmiş başlık')
      await expect(sayfa.locator('[data-yayin-onayi]')).toHaveCount(0)
      expect(istekler).toHaveLength(1)
    } finally {
      await editor.close()
    }
  })

  test('metin kutusunda Enter formu yayın olarak göndermez: yayındaki başlık değişmez, yayın isteği gitmez', async ({ browser }) => {
    const editor = await rolBaglami(browser, 'editor')
    try {
      const d = await duyuruOlustur(editor, 'Enter yayındaki başlık')
      const sayfa = await duzenle(editor, d.id, 'Enter ile gönderilen taslak başlık')
      const istekler = yayinIstekleri(sayfa)
      await sayfa.locator('#field-title').press('Enter')
      await sayfa.waitForTimeout(3000)
      expect(istekler).toEqual([])
      expect(await yayindakiBaslik(editor, d.id)).toBe('Enter yayındaki başlık')
    } finally {
      await editor.close()
    }
  })

  test('uyarı: pencere onay ister; Düzeltmeye dön yayınlamaz, Yine de yayınla yayınlar', async ({ browser }) => {
    const editor = await rolBaglami(browser, 'editor')
    try {
      const d = await duyuruOlustur(editor, 'Onay uyarı yayındaki başlık')
      const sayfa = await duzenle(editor, d.id, 'Ücretsiz kitap dağıtımı duyurusu')
      const istekler = yayinIstekleri(sayfa)
      await sayfa.locator(YAYIN_DUGMESI).click()
      const pencere = sayfa.locator('[data-yayin-onayi][data-tur="onay"]')
      await expect(pencere).toBeVisible()
      await expect(pencere.locator('[data-uyarilar]')).toContainText('ücretsiz')
      await expect(pencere.locator('[data-etki]')).toContainText('Ana sayfa')
      await expect(pencere.locator('[data-etki]')).toContainText('Bu kaydın sayfası')

      await pencere.getByRole('button', { name: 'Düzeltmeye dön' }).click()
      expect(istekler).toEqual([])
      expect(await yayindakiBaslik(editor, d.id)).toBe('Onay uyarı yayındaki başlık')

      await sayfa.locator(YAYIN_DUGMESI).click()
      await sayfa.locator('[data-yayin-onayi]').getByRole('button', { name: 'Yine de yayınla' }).click()
      await expect.poll(() => yayindakiBaslik(editor, d.id), { timeout: 30_000 }).toBe('Ücretsiz kitap dağıtımı duyurusu')
      expect(istekler).toHaveLength(1)
    } finally {
      await editor.close()
    }
  })

  test('başka dilde bekleyen taslak varken pencere "English" satırını ve sürüm karşılaştırma bağlantısını gösterir; onayla ikisi birlikte yayınlanır', async ({ browser }) => {
    const editor = await rolBaglami(browser, 'editor')
    const cevirmen = await rolBaglami(browser, 'cevirmen')
    try {
      const d = await duyuruOlustur(editor, 'Onay dil yayındaki başlık')
      await cevirmen.request.patch(`/api/announcements/${d.id}?draft=true&locale=en`, { data: { title: 'Pending English title' } })
      const sayfa = await duzenle(editor, d.id, 'Onay dil yeni Türkçe başlık')
      await sayfa.locator(YAYIN_DUGMESI).click()
      const pencere = sayfa.locator('[data-yayin-onayi][data-tur="onay"]')
      await expect(pencere).toBeVisible()
      await expect(pencere.locator('[data-bekleyen]')).toContainText('English')
      await expect(pencere.locator('[data-bekleyen]')).toContainText('taslak değişiklikler de yayınlanacak')
      await expect(pencere.locator('[data-bekleyen]').getByRole('link', { name: 'Sürümleri karşılaştır' })).toHaveAttribute('href', new RegExp(`/collections/announcements/${d.id}/versions`))
      await pencere.getByRole('button', { name: 'Yine de yayınla' }).click()
      await expect.poll(() => yayindakiBaslik(editor, d.id), { timeout: 30_000 }).toBe('Onay dil yeni Türkçe başlık')
      expect(await yayindakiBaslik(editor, d.id, 'en')).toBe('Pending English title')
    } finally {
      await editor.close()
      await cevirmen.close()
    }
  })

  test('başka dildeki engel Türkçe yayını da durdurur ve dili adıyla gösterir', async ({ browser }) => {
    const editor = await rolBaglami(browser, 'editor')
    const cevirmen = await rolBaglami(browser, 'cevirmen')
    try {
      const d = await duyuruOlustur(editor, 'Onay diğer dil yayındaki başlık')
      await cevirmen.request.patch(`/api/announcements/${d.id}?draft=true&locale=en`, { data: { title: 'e'.repeat(95) } })
      const sayfa = await duzenle(editor, d.id, 'Onay diğer dil yeni başlık')
      const istekler = yayinIstekleri(sayfa)
      await sayfa.locator(YAYIN_DUGMESI).click()
      const pencere = sayfa.locator('[data-yayin-onayi][data-tur="engel"]')
      await expect(pencere).toBeVisible()
      await expect(pencere.locator('[data-engeller]')).toContainText('English')
      await expect(pencere.locator('[data-engeller]')).toContainText('en fazla 90 karakter')
      await expect(pencere.getByRole('button', { name: 'Yine de yayınla' })).toBeDisabled()
      // Engel yalnızca başka dildeyse yalnızca-bu-dilde yayınlama önerilir.
      await expect(pencere).toContainText('Yalnızca bu dilde yayınla')
      expect(istekler).toEqual([])
    } finally {
      await editor.close()
      await cevirmen.close()
    }
  })

  test('çevirmen tekil kayıtta Yayınla düğmesini görmez', async ({ browser }) => {
    const cevirmen = await rolBaglami(browser, 'cevirmen')
    try {
      const sayfa = await cevirmen.newPage()
      await sayfa.goto('/admin/globals/site-settings?locale=en')
      await expect(sayfa.locator('[data-denetim-kutusu]')).toBeVisible()
      await expect(sayfa.locator(YAYIN_DUGMESI)).toHaveCount(0)
      await expect(sayfa.locator('[data-yayin-onayi]')).toHaveCount(0)
    } finally {
      await cevirmen.close()
    }
  })
})

test.describe('"Nerede görünür?"', () => {
  test('kutu denetim kutusunun altında; bağlantılar etkilenen sayfaları açık dilde açar; yayından sonra sayfalar bu başlığı gösterir', async ({ browser }) => {
    const editor = await rolBaglami(browser, 'editor')
    try {
      const d = await duyuruOlustur(editor, 'Etki kutusu denemesi')
      const sayfa = await editor.newPage()
      await sayfa.goto(`/admin/collections/announcements/${d.id}`)
      const kutu = sayfa.locator('[data-etki-kutusu]')
      await expect(kutu).toBeVisible({ timeout: 30_000 })
      // Sıra: kenar çubuğunun ilk öğesi denetim kutusu, hemen ardından "Nerede görünür?", sonra alanlar.
      const kenar = sayfa.locator('.document-fields__sidebar-fields')
      await expect(kenar.locator('> *').first().locator('[data-denetim-kutusu]')).toBeVisible()
      await expect(sayfa.locator('[data-denetim-kutusu]').locator('xpath=following::section[@data-etki-kutusu][1]')).toBeVisible()
      await expect(kenar.locator('section[data-etki-kutusu] >> xpath=following::*[contains(@class,"field-type")][1]')).toContainText('Yayın tarihi')
      await expect(kutu.getByRole('link', { name: 'Ana sayfa' })).toHaveAttribute('href', '/tr')
      await expect(kutu.getByRole('link', { name: 'Duyurular' })).toHaveAttribute('href', '/tr/duyurular')
      await expect(kutu.getByRole('link', { name: 'Bu kaydın sayfası' })).toHaveAttribute('href', `/tr/duyurular/${d.slug}`)

      // Açık dil değişince bağlantılar o dilin adresini taşır.
      await sayfa.goto(`/admin/collections/announcements/${d.id}?locale=en`)
      await expect(sayfa.locator('[data-etki-kutusu]').getByRole('link', { name: 'Duyurular' })).toHaveAttribute('href', '/en/duyurular', { timeout: 30_000 })

      // Yayındaki sayfa bağlantısı çalışır.
      const sayfaYaniti = await editor.request.get(`/tr/duyurular/${d.slug}`)
      expect(sayfaYaniti.status()).toBe(200)
    } finally {
      await editor.close()
    }
  })

  test('tekil kayıtta (site ayarları) kutu "Bütün sayfalar" der', async ({ browser }) => {
    const editor = await rolBaglami(browser, 'editor')
    try {
      const sayfa = await editor.newPage()
      await sayfa.goto('/admin/globals/site-settings')
      await expect(sayfa.locator('[data-etki-kutusu]')).toContainText('Bütün sayfalar', { timeout: 30_000 })
    } finally {
      await editor.close()
    }
  })
})
