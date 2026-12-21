import { expect, test, type BrowserContext, type Page } from '@playwright/test'
import sharp from 'sharp'
import { BASE_URL, rolBaglami } from './yardimci'

// Görünüm ve düzen paneli (docs/12 → "Görünüm ve düzen"): tema ve ton kartları, örtü kaydırıcısı ve okunurluk tahmini, bölüm satırları, "Varsayılana dön".
// Testler yalnızca TASLAĞA yazar ve sonunda taslağı paket varsayılanına döndürür; yayındaki görünüm hiç değişmez (yayın akışı: `gorunum-yayin.spec.ts`).
const YAYIN_DUGMESI = '#action-save'
const SAYFA = '/admin/globals/appearance'
test.describe.configure({ mode: 'serial' })

type Taslak = { theme: string; heroTone: string; hero: { image: unknown; overlay: number; position: string }; homeSections: { section: string; visible: boolean }[] }

async function taslakOku(baglam: BrowserContext): Promise<Taslak> {
  const y = await baglam.request.get('/api/globals/appearance?draft=true&depth=0&locale=tr')
  expect(y.status()).toBe(200)
  return (await y.json()) as Taslak
}

async function taslakYaz(baglam: BrowserContext, veri: Record<string, unknown>): Promise<void> {
  const y = await baglam.request.post('/api/globals/appearance?draft=true&locale=tr', { data: { ...veri, _status: 'draft' } })
  expect(y.status(), await y.text()).toBe(200)
}

async function varsayilanaDondur(baglam: BrowserContext): Promise<void> {
  const y = await baglam.request.post('/api/panel/varsayilana-don', { data: { hedef: 'appearance' } })
  expect(y.status(), await y.text()).toBe(200)
}

async function gorselYukle(baglam: BrowserContext, renk: { r: number; g: number; b: number }): Promise<number> {
  const veri = await sharp({ create: { width: 1920, height: 1080, channels: 3, background: renk } }).png().toBuffer()
  const y = await baglam.request.post('/api/media', {
    multipart: {
      file: { name: `gorunum-${Date.now()}-${renk.r}.png`, mimeType: 'image/png', buffer: veri },
      _payload: JSON.stringify({ alt: 'Görünüm paneli denemesi', rulesConfirmed: true }),
    },
  })
  expect(y.status(), await y.text()).toBe(201)
  return ((await y.json()) as { doc: { id: number } }).doc.id
}

async function ac(baglam: BrowserContext): Promise<Page> {
  const sayfa = await baglam.newPage()
  await sayfa.goto(`${SAYFA}?locale=tr`)
  await sayfa.locator('[data-denetim-ozeti]').waitFor({ timeout: 90_000 })
  return sayfa
}

const sekme = (sayfa: Page, ad: string) => sayfa.getByRole('button', { name: ad, exact: true }).first()

test.beforeAll(async ({ browser }) => {
  const yonetici = await rolBaglami(browser, 'yonetici')
  await varsayilanaDondur(yonetici)
  await yonetici.close()
})

test.afterAll(async ({ browser }) => {
  const yonetici = await rolBaglami(browser, 'yonetici')
  await varsayilanaDondur(yonetici)
  await yonetici.close()
})

test('Marka sekmesi: logo, simge ve paylaşım önizlemesi ile "Marka yazısını düzenle" düğmeleri', async ({ browser }) => {
  const yonetici = await rolBaglami(browser, 'yonetici')
  try {
    const sayfa = await ac(yonetici)
    await expect(sayfa.locator('[data-marka-onizleme]')).toBeVisible()
    await expect(sayfa.locator('[data-onizleme="ana-ekran"] img')).toBeVisible({ timeout: 30_000 })
    await expect(sayfa.locator('[data-onizleme="paylasim"] img')).toBeVisible()
    await expect(sayfa.locator('[data-marka-yazisi] button')).toHaveCount(2)
  } finally {
    await yonetici.close()
  }
})

test('"Marka yazısını düzenle" Arayüz metinleri kaydını açar (yoksa oluşturur)', async ({ browser }) => {
  const yonetici = await rolBaglami(browser, 'yonetici')
  try {
    const sayfa = await ac(yonetici)
    await sayfa.locator('#marka-yazisi-brand-line1').click()
    await expect(sayfa).toHaveURL(/\/admin\/collections\/ui-texts\/\d+/, { timeout: 60_000 })
    await expect(sayfa.locator('#field-key')).toHaveValue('brand.line1')
  } finally {
    await yonetici.close()
  }
})

test('Tema sekmesi: üç tema ve iki ton kartı; seçim canlı önizlemede data-tema ve data-ton olur, yayındaki site değişmez', async ({ browser }) => {
  const yonetici = await rolBaglami(browser, 'yonetici')
  const ziyaretci = await browser.newContext({ baseURL: BASE_URL })
  try {
    const sayfa = await ac(yonetici)
    await sekme(sayfa, 'Tema').click()
    await expect(sayfa.locator('[data-tema-secici="theme"] [role="radio"]')).toHaveCount(3)
    await expect(sayfa.locator('[data-tema-secici="heroTone"] [role="radio"]')).toHaveCount(2)
    await expect(sayfa.locator('[data-tema-secici="theme"] [data-secenek="zumrut"]')).toHaveAttribute('aria-checked', 'true')

    await sayfa.locator('#live-preview-toggler').click()
    const cerceve = sayfa.frameLocator('#live-preview-iframe')
    await expect(cerceve.locator('html')).toHaveAttribute('data-tema', 'zumrut', { timeout: 60_000 })

    await sayfa.locator('[data-tema-secici="theme"] [data-secenek="lacivert"]').click()
    await sayfa.locator('[data-tema-secici="heroTone"] [data-secenek="mavisaat"]').click()
    await expect(sayfa.locator('[data-tema-secici="theme"] [data-secenek="lacivert"]')).toHaveAttribute('aria-checked', 'true')
    await expect(cerceve.locator('html')).toHaveAttribute('data-tema', 'lacivert', { timeout: 60_000 })
    await expect(cerceve.locator('html')).toHaveAttribute('data-ton', 'mavisaat', { timeout: 60_000 })

    // Mavi saat bilgisi denetim kutusunda; yayındaki site hâlâ Zümrüt.
    await expect(sayfa.locator('[data-denetim-kutusu]')).toContainText('Mavi saat')
    const z = await ziyaretci.newPage()
    await z.goto('/tr')
    await expect(z.locator('html')).toHaveAttribute('data-tema', 'zumrut')
  } finally {
    await yonetici.close()
    await ziyaretci.close()
  }
})

test('örtü kaydırıcısı: değer ve tahmin gösterilir; parlak görselde engel, önerilen değer uygulanınca temizlenir', async ({ browser }) => {
  const yonetici = await rolBaglami(browser, 'yonetici')
  try {
    await varsayilanaDondur(yonetici)
    const parlak = await gorselYukle(yonetici, { r: 250, g: 250, b: 250 })
    const onceki = await taslakOku(yonetici)
    await taslakYaz(yonetici, { hero: { image: parlak, position: 'odak', overlay: 40 } })
    expect(onceki.hero.overlay).toBe(60)

    const sayfa = await ac(yonetici)
    await sekme(sayfa, 'Ana gösterim').click()
    const kaydirici = sayfa.locator('[data-ortu-kaydirici]')
    await expect(kaydirici.locator('[data-ortu-degeri]')).toContainText('40')
    await expect(kaydirici.locator('[data-ortu-durum]')).toHaveAttribute('data-ortu-durum', 'engel', { timeout: 30_000 })
    await expect(kaydirici.locator('[data-ortu-oneri]')).toContainText('80')
    // Denetim kutusunda engel; yayın düğmesi pasif görünür.
    await expect(sayfa.locator('[data-denetim-kutusu]')).toContainText('Bu hâliyle yayınlanamaz', { timeout: 30_000 })
    await expect(sayfa.locator(YAYIN_DUGMESI)).toHaveAttribute('aria-disabled', 'true', { timeout: 30_000 })

    await kaydirici.getByRole('button', { name: '80 yap' }).click()
    await expect(kaydirici.locator('[data-ortu-degeri]')).toContainText('80')
    await expect(kaydirici.locator('[data-ortu-durum]')).toHaveAttribute('data-ortu-durum', 'tamam')
    await expect(sayfa.locator(YAYIN_DUGMESI)).not.toHaveAttribute('aria-disabled', 'true', { timeout: 30_000 })
  } finally {
    await yonetici.close()
  }
})

test('Ana sayfa bölümleri: satırlarda ad ve "Gizli" etiketi; "Sırayı sıfırla" tasarımdaki sırayı taslağa yazar', async ({ browser }) => {
  const yonetici = await rolBaglami(browser, 'yonetici')
  try {
    await varsayilanaDondur(yonetici)
    await taslakYaz(yonetici, {
      homeSections: [
        { section: 'vecize', visible: true },
        { section: 'risale', visible: true },
        { section: 'kayit', visible: true },
        { section: 'dersler', visible: true },
        { section: 'hizmetler', visible: true },
        { section: 'medreseler', visible: true },
        { section: 'akis', visible: false },
      ],
    })
    const sayfa = await ac(yonetici)
    await sekme(sayfa, 'Ana sayfa bölümleri').click()
    const satirlar = sayfa.locator('[data-bolum-satiri]')
    await expect(satirlar).toHaveCount(7)
    await expect(satirlar.first()).toContainText('Ayet, hadis, vecize')
    await expect(sayfa.locator('[data-bolum-satiri="akis"] [data-bolum-gizli]')).toHaveText('Gizli')
    await expect(sayfa.locator('[data-bolum-satiri="kayit"]')).toContainText('Kapatılamaz')

    await sayfa.locator('#varsayilana-don-ac-appearance-homeSections').click()
    await sayfa.locator('#varsayilana-don-onayla-appearance-homeSections').click()
    await expect.poll(async () => (await taslakOku(yonetici)).homeSections.map((b) => `${b.section}:${b.visible}`).join(','), { timeout: 30_000 }).toBe(
      'risale:true,kayit:true,dersler:true,hizmetler:true,medreseler:true,akis:true,vecize:true',
    )
  } finally {
    await yonetici.close()
  }
})

test('"Varsayılana dön": tema, ton ve örtü taslakta varsayılana döner; yayındaki site değişmez', async ({ browser }) => {
  const yonetici = await rolBaglami(browser, 'yonetici')
  try {
    await taslakYaz(yonetici, { theme: 'komur', heroTone: 'mavisaat' })
    const sayfa = await ac(yonetici)
    await sayfa.locator('#varsayilana-don-ac-appearance').click()
    await expect(sayfa.locator('[data-varsayilana-don-penceresi]').first()).toContainText('taslak olarak')
    await sayfa.locator('#varsayilana-don-onayla-appearance').click()
    await expect.poll(async () => (await taslakOku(yonetici)).theme, { timeout: 30_000 }).toBe('zumrut')
    const t = await taslakOku(yonetici)
    expect(t.heroTone).toBe('gunbatimi')
    expect(t.hero.overlay).toBe(60)
    expect(t.hero.position).toBe('tasarim')
    const yayinda = (await (await yonetici.request.get('/api/globals/appearance?draft=false&depth=0&locale=tr')).json()) as Taslak
    expect(yayinda.theme).toBe('zumrut')
  } finally {
    await yonetici.close()
  }
})

test('editör Görünüm\'ü salt okunur görür: kartlar pasif, "Varsayılana dön" ve "Marka yazısını düzenle" yok', async ({ browser }) => {
  const editor = await rolBaglami(browser, 'editor')
  try {
    const sayfa = await ac(editor)
    await sekme(sayfa, 'Tema').click()
    await expect(sayfa.locator('[data-tema-secici="theme"] [data-secenek="lacivert"]')).toBeDisabled()
    await expect(sayfa.locator('[data-varsayilana-don]')).toHaveCount(0)
    await sekme(sayfa, 'Marka').click()
    await expect(sayfa.locator('[data-marka-yazisi]')).toHaveCount(0)
  } finally {
    await editor.close()
  }
})
