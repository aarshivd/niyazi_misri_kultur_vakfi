import { expect, test, type BrowserContext } from '@playwright/test'
import sharp from 'sharp'
import { rolBaglami } from './yardimci'

// Acil kaldır (docs/12 → "Görsel kuralları"): yalnızca yönetici; onay penceresi kullananları listeler; görsel kalkar, `/_next/image` artık vermez, bekleyen taslak korunur.
let sayac = 0

async function gorselYukle(baglam: BrowserContext): Promise<{ id: number; filename: string }> {
  sayac++
  const veri = await sharp({ create: { width: 1300, height: 900, channels: 3, background: { r: 40 + sayac, g: 80, b: 120 } } }).jpeg().toBuffer()
  const y = await baglam.request.post('/api/media', {
    multipart: {
      file: { name: `acil-panel-${Date.now()}-${sayac}.jpg`, mimeType: 'image/jpeg', buffer: veri },
      _payload: JSON.stringify({ alt: 'Acil kaldır panel denemesi', rulesConfirmed: true }),
    },
  })
  expect(y.status(), await y.text()).toBe(201)
  return ((await y.json()) as { doc: { id: number; filename: string } }).doc
}

const gorselAdresi = (ad: string) => `/_next/image?url=${encodeURIComponent(`/api/media/file/${ad}`)}&w=640&q=75`

test('yönetici dışındakiler Acil kaldır düğmesini görmez', async ({ browser }) => {
  const yonetici = await rolBaglami(browser, 'yonetici')
  const editor = await rolBaglami(browser, 'editor')
  try {
    const g = await gorselYukle(yonetici)
    const sayfa = await editor.newPage()
    await sayfa.goto(`/admin/collections/media/${g.id}?locale=tr`)
    await expect(sayfa.getByRole('heading', { name: 'Nerede kullanılıyor?' })).toBeVisible({ timeout: 90_000 })
    await expect(sayfa.locator('#acil-kaldir-ac')).toHaveCount(0)
    // Uç nokta da yöneticiye özeldir.
    expect((await editor.request.post('/api/panel/acil-kaldir', { data: { id: g.id } })).status()).toBe(403)
  } finally {
    await editor.close()
    await yonetici.close()
  }
})

test('yönetici Acil kaldır: pencere kullananları listeler; görsel kalkar, /_next/image vermez, bekleyen taslak korunur', async ({ browser }) => {
  const yonetici = await rolBaglami(browser, 'yonetici')
  try {
    const g = await gorselYukle(yonetici)
    // Yayındaki duyuru görseli kullanıyor ve bekleyen taslağı var.
    const olustur = await yonetici.request.post('/api/announcements?locale=tr', { data: { title: 'Acil kaldır panel duyurusu', category: 'duyuru', coverImage: g.id, _status: 'published' } })
    expect(olustur.status(), await olustur.text()).toBe(201)
    const duyuru = ((await olustur.json()) as { doc: { id: number } }).doc
    const taslak = await yonetici.request.patch(`/api/announcements/${duyuru.id}?draft=true&autosave=true&locale=tr`, { data: { title: 'Acil kaldır bekleyen taslak', _status: 'draft' } })
    expect(taslak.status()).toBe(200)

    // Görsel şimdi sunuluyor.
    const once = await yonetici.request.get(gorselAdresi(g.filename))
    expect(once.status()).toBe(200)

    const sayfa = await yonetici.newPage()
    await sayfa.goto(`/admin/collections/media/${g.id}?locale=tr`)
    await sayfa.locator('#acil-kaldir-ac').click({ timeout: 90_000 })
    const pencere = sayfa.locator('[data-acil-kaldir-penceresi]')
    await expect(pencere).toBeVisible()
    await expect(pencere.locator('[data-acil-kullananlar]')).toContainText('Acil kaldır panel duyurusu', { timeout: 15_000 })
    // Vazgeçmek hiçbir şeyi silmez.
    await pencere.locator('#acil-kaldir-vazgec').click()
    await expect(pencere).toBeHidden()
    expect((await yonetici.request.get(`/api/media/${g.id}`)).status()).toBe(200)

    await sayfa.locator('#acil-kaldir-ac').click()
    await expect(pencere.locator('[data-acil-kullananlar]')).toBeVisible({ timeout: 15_000 })
    await pencere.locator('#acil-kaldir-onayla').click()
    await expect(sayfa).toHaveURL(/\/admin\/collections\/media(\?|$)/, { timeout: 60_000 })

    // Medya kaydı yok, dosya ve /_next/image vermiyor.
    expect((await yonetici.request.get(`/api/media/${g.id}?trash=true`)).status()).toBe(404)
    await expect.poll(async () => (await yonetici.request.get(gorselAdresi(g.filename))).status(), { timeout: 20_000 }).not.toBe(200)
    expect((await yonetici.request.get(`/api/media/file/${g.filename}`)).status()).not.toBe(200)

    // Yayındaki duyuru görselsiz, bekleyen taslak korunmuş ve yayına girmemiş.
    const yayinda = (await (await yonetici.request.get(`/api/announcements/${duyuru.id}?draft=false&depth=0&locale=tr`)).json()) as { title: string; coverImage?: unknown; _status: string }
    expect(yayinda.coverImage ?? null).toBeNull()
    expect(yayinda.title).toBe('Acil kaldır panel duyurusu')
    expect(yayinda._status).toBe('published')
    const bekleyen = (await (await yonetici.request.get(`/api/announcements/${duyuru.id}?draft=true&depth=0&locale=tr`)).json()) as { title: string }
    expect(bekleyen.title).toBe('Acil kaldır bekleyen taslak')

    // Değişiklik günlüğü.
    const gunluk = await yonetici.request.get(`/api/audit-logs?where[action][equals]=emergencyRemove&where[docId][equals]=${g.id}&depth=0`)
    expect(((await gunluk.json()) as { totalDocs: number }).totalDocs).toBe(1)
  } finally {
    await yonetici.close()
  }
})
