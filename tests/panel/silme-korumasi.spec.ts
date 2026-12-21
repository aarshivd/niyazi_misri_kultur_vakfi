import { expect, test, type BrowserContext, type Page } from '@playwright/test'
import { duzenlemeEkraniAc, rolBaglami } from './yardimci'

// Kullanılan kayıt korunur (docs/12 → "Kullanılan kayıt korunur"): kutu, pasif seçenek, hata iletisi, silme yetkisi.
async function medyaKimligi(baglam: BrowserContext): Promise<number> {
  const y = await baglam.request.get('/api/media?limit=1&depth=0')
  return ((await y.json()) as { docs: { id: number }[] }).docs[0]!.id
}

// Ad her testte farklı verilir (kısa ad benzersizdir; başarısız testten sonra işçi yeniden başlayınca sayaç sıfırlanırdı).
async function kullanilmayanMedrese(baglam: BrowserContext, ad: string): Promise<number> {
  const foto = await medyaKimligi(baglam)
  const y = await baglam.request.post('/api/madrasas?locale=tr', {
    data: { name: `Silme denemesi ${ad}`, district: 'battalgazi', neighborhood: 'Deneme', photos: [foto], _status: 'published' },
  })
  expect(y.status(), await y.text()).toBe(201)
  return ((await y.json()) as { doc: { id: number } }).doc.id
}

async function noktaMenusu(sayfa: Page) {
  await sayfa.locator('.doc-controls__dots').click()
}

test.describe('kullanılan medrese', () => {
  test('"Nerede kullanılıyor?" dersleri listeler; "Yayından kaldır" pasif; silme hatası kullanan kayıtları adlarıyla verir', async ({ browser }) => {
    const editor = await rolBaglami(browser, 'editor')
    try {
      const liste = await editor.request.get('/api/madrasas?where[slug][equals]=merkez&depth=0&limit=1')
      const merkez = ((await liste.json()) as { docs: { id: number }[] }).docs[0]!
      const sayfa = await editor.newPage()
      await duzenlemeEkraniAc(sayfa, `/admin/collections/madrasas/${merkez.id}`)

      const kutu = sayfa.locator('[data-kullanim-kutusu]')
      await expect(kutu).toContainText('Ders:', { timeout: 30_000 })
      await expect(kutu.getByRole('link').first()).toHaveAttribute('href', /\/admin\/collections\/lessons\/\d+/)

      await noktaMenusu(sayfa)
      // Payload pasif menü öğesini `disabled` düğme değil, `__disabled` sınıflı öğe olarak çizer.
      await expect(sayfa.locator('#action-unpublish')).toHaveClass(/popup-button-list__disabled/)
      await expect(sayfa.locator('[data-yayindan-kaldirilamaz]')).toContainText('yayından kaldırılamaz')

      // Silme (çöp kutusuna taşıma) sunucuda reddedilir ve ileti kullanan kayıtları adlarıyla verir.
      await sayfa.locator('#action-delete').click()
      await sayfa.locator('#confirm-action').click()
      await expect(sayfa.getByText(/yerde kullanılıyor/).first()).toBeVisible({ timeout: 30_000 })
      await expect(sayfa.getByText(/Ders: "/).first()).toBeVisible()
      // Kayıt hâlâ yayında ve çöpte değil.
      const son = await editor.request.get(`/api/madrasas/${merkez.id}?depth=0&draft=false`)
      const belge = (await son.json()) as { _status?: string; deletedAt?: string | null }
      expect(belge._status).toBe('published')
      expect(belge.deletedAt ?? null).toBeNull()
    } finally {
      await editor.close()
    }
  })
})

test.describe('kullanılmayan medrese', () => {
  test('yayından kaldırma pencere ile sayfaları söyler, Payload onayından sonra kayıt taslağa döner', async ({ browser }) => {
    const editor = await rolBaglami(browser, 'editor')
    try {
      const id = await kullanilmayanMedrese(editor, 'yayından kaldırma')
      const sayfa = await editor.newPage()
      await duzenlemeEkraniAc(sayfa, `/admin/collections/madrasas/${id}`)
      await expect(sayfa.locator('[data-kullanim-kutusu]')).toContainText('hiçbir kayıtta kullanılmıyor', { timeout: 30_000 })

      await noktaMenusu(sayfa)
      await expect(sayfa.locator('#action-unpublish')).not.toHaveClass(/popup-button-list__disabled/)
      await sayfa.locator('#action-unpublish').click()
      const pencere = sayfa.locator('[data-yayindan-kaldir-penceresi]')
      await expect(pencere).toBeVisible({ timeout: 30_000 })
      await expect(pencere).toContainText('Medreseler')
      await pencere.getByRole('button', { name: 'Devam et' }).click()
      // Payload'ın kendi onay penceresi.
      await sayfa.locator('#confirm-action').click()
      await expect
        .poll(async () => ((await (await editor.request.get(`/api/madrasas/${id}?depth=0&draft=false`)).json()) as { _status?: string })._status, { timeout: 30_000 })
        .toBe('draft')
    } finally {
      await editor.close()
    }
  })

  test('çöpe atılır, geri yüklenir; editör kalıcı silemez (403), yönetici siler', async ({ browser }) => {
    const editor = await rolBaglami(browser, 'editor')
    const yonetici = await rolBaglami(browser, 'yonetici')
    try {
      const id = await kullanilmayanMedrese(editor, 'çöp kutusu')
      const cope = await editor.request.patch(`/api/madrasas/${id}?trash=true`, { data: { deletedAt: new Date().toISOString() } })
      expect(cope.status(), await cope.text()).toBe(200)
      const geri = await editor.request.patch(`/api/madrasas/${id}?trash=true`, { data: { deletedAt: null } })
      expect(geri.status(), await geri.text()).toBe(200)
      await editor.request.patch(`/api/madrasas/${id}?trash=true`, { data: { deletedAt: new Date().toISOString() } })
      const kalici = await editor.request.delete(`/api/madrasas/${id}?trash=true`)
      expect(kalici.status()).toBe(403)
      const sil = await yonetici.request.delete(`/api/madrasas/${id}?trash=true`)
      expect(sil.status(), await sil.text()).toBe(200)
    } finally {
      await editor.close()
      await yonetici.close()
    }
  })

  test('toplu çöpe atma: kullanılan atlanır (hata iletisi), kullanılmayan atılır', async ({ browser }) => {
    const editor = await rolBaglami(browser, 'editor')
    try {
      const liste = await editor.request.get('/api/madrasas?where[slug][equals]=merkez&depth=0&limit=1')
      const kullanilan = ((await liste.json()) as { docs: { id: number }[] }).docs[0]!.id
      const bos = await kullanilmayanMedrese(editor, 'toplu işlem')
      const y = await editor.request.patch(`/api/madrasas?where[id][in][0]=${kullanilan}&where[id][in][1]=${bos}&trash=true`, { data: { deletedAt: new Date().toISOString() } })
      const govde = (await y.json()) as { docs?: { id: number }[]; errors?: { message: string }[] }
      expect(govde.docs?.map((d) => d.id)).toEqual([bos])
      expect(govde.errors).toHaveLength(1)
    } finally {
      await editor.close()
    }
  })
})

test.describe('medya', () => {
  test('medya ekranı kullanımı ve taslaksızlık bilgisini gösterir', async ({ browser }) => {
    const editor = await rolBaglami(browser, 'editor')
    try {
      const liste = await editor.request.get('/api/media?limit=1&depth=0')
      const medya = ((await liste.json()) as { docs: { id: number }[] }).docs[0]!
      const sayfa = await editor.newPage()
      await sayfa.goto(`/admin/collections/media/${medya.id}?locale=tr`)
      const kutu = sayfa.locator('[data-kullanim-kutusu]')
      await expect(kutu).toBeVisible({ timeout: 60_000 })
      await expect(kutu.locator('[data-medya-bilgisi]')).toContainText('hemen yayına girer')
    } finally {
      await editor.close()
    }
  })
})
