import { expect, test, type BrowserContext } from '@playwright/test'
import sharp from 'sharp'
import { ZORLAMA_BOLUM_SIRASI } from '../../src/seed/zorlama'
import { rolBaglami } from '../panel/yardimci'
import { RAPOR_KLASORU, rapora, sayfayiHazirla } from './denetimler'

// Ana sayfanın ilk ekranları (docs/12 → "Ana sayfa bölümleri" madde 3): ana gösterimden sonraki ilk görünür bölüm yalnızca koyu zeminli bölümlerden biri olabilir
// (`risale`, `dersler`, `medreseler`, `vecize`). Her biri için bölüm sırası yönetici hesabıyla REST'ten yayınlanır; ana gösterimle ilk bölüm arasında sert kenar olmamalı,
// ilk bölüm koyu zeminli olmalı. Görüntüler `test-results/dayaniklilik/<genislik>/ilk-bolum-<bolum>.jpg` altında gözle incelenir.
const ILK_BOLUMLER = ['risale', 'dersler', 'medreseler', 'vecize'] as const
const DIGERLERI = ['risale', 'kayit', 'dersler', 'hizmetler', 'medreseler', 'akis', 'vecize']

async function sirayiYayinla(yonetici: BrowserContext, bolumler: { section: string; visible: boolean }[]): Promise<void> {
  const y = await yonetici.request.post('/api/globals/appearance?locale=tr', { data: { homeSections: bolumler, _status: 'published' } })
  expect(y.status(), await y.text()).toBe(200)
}

const parlaklik = (r: number, g: number, b: number): number => 0.2126 * r + 0.7152 * g + 0.0722 * b

test.describe('ana sayfa ilk bölüm', () => {
  test.describe.configure({ mode: 'serial' })
  let yonetici: BrowserContext

  test.beforeAll(async ({ browser }) => {
    yonetici = await rolBaglami(browser, 'yonetici')
  })
  test.afterAll(async () => {
    // Zorlama verisinin bölüm sırası geri konur: sonraki dosyalar aynı veriyi görsün.
    await sirayiYayinla(yonetici, ZORLAMA_BOLUM_SIRASI.map((s) => ({ ...s })))
    await yonetici.close()
  })

  for (const ilk of ILK_BOLUMLER) {
    test(`ilk bölüm: ${ilk}`, async ({ page }) => {
      const genislik = test.info().project.use.viewport?.width ?? 1440
      await sirayiYayinla(yonetici, [ilk, ...DIGERLERI.filter((b) => b !== ilk)].map((section) => ({ section, visible: true })))
      await page.goto('/tr', { waitUntil: 'load', timeout: 150_000 })
      await sayfayiHazirla(page)

      // İlk görünür bölüm beklenen bölümdür ve koyu zeminlidir (`bg-night`/`bg-night-2` belirteci).
      const bolum = page.locator(`main section#${ilk}`).first()
      await expect(bolum).toBeVisible()
      const renk = await bolum.evaluate((el) => getComputedStyle(el).backgroundColor)
      const [r, g, b] = (renk.match(/\d+(\.\d+)?/g) ?? ['255', '255', '255']).slice(0, 3).map(Number) as [number, number, number]
      expect(parlaklik(r, g, b), `${ilk} zemini koyu olmalı (${renk})`).toBeLessThan(80)

      // Ana gösterimle ilk bölüm arasında sert kenar yok: sınırın iki yanındaki piksel ortalamaları birbirine yakın (görüntü ayrıca gözle incelenir).
      const sinir = await bolum.evaluate((el) => Math.round(el.getBoundingClientRect().top + window.scrollY))
      const goruntu = `${RAPOR_KLASORU}/${genislik}/ilk-bolum-${ilk}.jpg`
      const tampon = await page.screenshot({ path: goruntu, fullPage: true, type: 'jpeg', quality: 60 })
      const meta = await sharp(tampon).metadata()
      const olcek = (meta.width ?? genislik) / genislik
      const satirOrtalamasi = async (y: number): Promise<number> => {
        const top = Math.max(0, Math.min((meta.height ?? 1) - 2, Math.round(y * olcek)))
        const { data } = await sharp(tampon).extract({ left: 0, top, width: meta.width ?? genislik, height: 2 }).resize(1, 1, { fit: 'fill' }).raw().toBuffer({ resolveWithObject: true })
        return parlaklik(data[0] ?? 0, data[1] ?? 0, data[2] ?? 0)
      }
      const fark = Math.abs((await satirOrtalamasi(sinir - 6)) - (await satirOrtalamasi(sinir + 6)))
      const bulgular = fark > 70 ? [{ seviye: 'warning' as const, kod: 'sert-kenar', ileti: `Ana gösterim ile "${ilk}" bölümü arasında parlaklık farkı ${Math.round(fark)}; görüntüyü inceleyin.` }] : []
      rapora({ sayfa: `/tr (ilk bölüm: ${ilk})`, genislik, dil: 'tr', bulgular, goruntu })
      expect(fark, `${ilk}: ana gösterim ile ilk bölüm arasında sert kenar`).toBeLessThan(120)
    })
  }
})
