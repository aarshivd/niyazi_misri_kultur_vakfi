import { expect, test } from '@playwright/test'
import { BASE_URL, duyuruOlustur, rolBaglami } from './yardimci'

// Adres değişikliği (docs/12 → "Adres değişince"): kısa ad değişince eski adres yeni adrese kalıcı yönlendirilir; eski `?medrese=` bağlantısı da yeni kısa ada düşer.
test('duyurunun kısa adı değişince eski adres 308 ile yeni adrese gider', async ({ browser }) => {
  const editor = await rolBaglami(browser, 'editor')
  try {
    const d = await duyuruOlustur(editor, 'Adres değişikliği duyurusu')
    const eski = d.slug
    const yeni = `${eski}-yeni-adres`
    const y = await editor.request.patch(`/api/announcements/${d.id}?locale=tr`, { data: { slug: yeni, _status: 'published' } })
    expect(y.status(), await y.text()).toBe(200)

    const ziyaretci = await browser.newContext({ baseURL: BASE_URL })
    try {
      const yonlendirme = await ziyaretci.request.get(`/tr/duyurular/${eski}`, { maxRedirects: 0 })
      expect(yonlendirme.status()).toBe(308)
      expect(yonlendirme.headers().location).toContain(`/tr/duyurular/${yeni}`)
      const hedef = await ziyaretci.request.get(`/tr/duyurular/${yeni}`)
      expect(hedef.status()).toBe(200)
    } finally {
      await ziyaretci.close()
    }
  } finally {
    await editor.close()
  }
})

test('medrese kısa adı değişince eski ?medrese= bağlantısı yeni kısa ada düşer', async ({ browser }) => {
  const editor = await rolBaglami(browser, 'editor')
  try {
    // Fikstür: var olan bir görselle yeni medrese (seed medreselerinin adresi başka testlerde kullanılır; onlara dokunulmaz).
    const gorseller = (await (await editor.request.get('/api/media?limit=1&depth=0&where[packageDefault][equals]=true')).json()) as { docs: { id: number }[] }
    const olustur = await editor.request.post('/api/madrasas?locale=tr', {
      data: { name: 'Adres Deneme Medresesi', district: 'battalgazi', neighborhood: 'Deneme', photos: [gorseller.docs[0]!.id], _status: 'published' },
    })
    expect(olustur.status(), await olustur.text()).toBe(201)
    const medrese = ((await olustur.json()) as { doc: { id: number; slug: string } }).doc
    const eski = medrese.slug
    const yeni = `${eski}-yeni`
    const guncelle = await editor.request.patch(`/api/madrasas/${medrese.id}?locale=tr`, { data: { slug: yeni, _status: 'published' } })
    expect(guncelle.status(), await guncelle.text()).toBe(200)

    const ziyaretci = await browser.newContext({ baseURL: BASE_URL, locale: 'tr-TR', timezoneId: 'Europe/Istanbul' })
    try {
      const sayfa = await ziyaretci.newPage()
      await sayfa.goto(`/tr/medreseler?medrese=${eski}`)
      await expect(sayfa).toHaveURL(new RegExp(`medrese=${yeni}($|&)`), { timeout: 60_000 })
      await expect(sayfa.getByRole('dialog').getByText('Adres Deneme Medresesi').first()).toBeVisible()
    } finally {
      await ziyaretci.close()
    }
  } finally {
    await editor.close()
  }
})
