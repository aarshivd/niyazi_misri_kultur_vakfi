import { expect, test, type Page } from '@playwright/test'
import { rolBaglami } from '../panel/yardimci'
import { RAPOR_KLASORU, konsolDinle, rapora, sayfayiDenetle, sayfayiHazirla, type DayanikBulgu } from './denetimler'

// Dayanıklılık (docs/10 → "Zorlama verisi ve dayanıklılık"): `pnpm seed --zorlama` verisiyle (sınırların en fazla değerleri, görselsiz kartlar, öntanımlı olmayan bölüm sırası) bütün sayfalar
// Türkçe ve Arapça, projenin genişliğinde (1440 · 768 · 390) taşma, kırık görsel, işlenmemiş değer ve konsol hatası olmadan açılır; ders ve medrese panelleri de dahil.
const DILLER = ['tr', 'ar'] as const

const SAYFALAR: { ad: string; yol: string; durum?: number }[] = [
  { ad: 'ana-sayfa', yol: '' },
  { ad: 'vakfimiz', yol: '/vakfimiz' },
  { ad: 'risale-i-nur', yol: '/risale-i-nur' },
  { ad: 'programlar', yol: '/programlar' },
  { ad: 'medreseler', yol: '/medreseler' },
  { ad: 'duyurular', yol: '/duyurular' },
  { ad: 'kayit-ve-iletisim', yol: '/kayit-ve-iletisim' },
  { ad: 'kvkk', yol: '/kvkk' },
  { ad: 'cerez-politikasi', yol: '/cerez-politikasi' },
  { ad: 'kunye', yol: '/kunye' },
  { ad: 'zorlama-sayfasi', yol: '/zorlama' },
  { ad: '404', yol: '/yok-boyle', durum: 404 },
]

let ders = ''
let medrese = ''
let duyuru = ''

test.beforeAll(async ({ browser }) => {
  const yonetici = await rolBaglami(browser, 'yonetici')
  const ilk = async (koleksiyon: string): Promise<string> => {
    const y = await yonetici.request.get(`/api/${koleksiyon}?limit=1&depth=0&where[_status][equals]=published&sort=createdAt`)
    return ((await y.json()) as { docs?: { slug?: string }[] }).docs?.[0]?.slug ?? ''
  }
  ;[ders, medrese, duyuru] = [await ilk('lessons'), await ilk('madrasas'), await ilk('announcements')]
  await yonetici.close()
})

function genislik(): number {
  return test.info().project.use.viewport?.width ?? 1440
}

async function incele(page: Page, dil: string, ad: string, yol: string, beklenenDurum = 200, panel = false): Promise<void> {
  const w = genislik()
  const konsol = konsolDinle(page)
  const yanit = await page.goto(`/${dil}${yol}`, { waitUntil: 'load', timeout: 150_000 })
  expect(yanit?.status(), `${dil}${yol} durumu`).toBe(beklenenDurum)
  if (panel) await page.getByRole('dialog').first().waitFor({ state: 'visible', timeout: 60_000 })
  await sayfayiHazirla(page)
  const bulgular: DayanikBulgu[] = await sayfayiDenetle(page)
  for (const h of konsol.hatalar) bulgular.push({ seviye: 'error', kod: 'konsol-hatasi', ileti: h })
  konsol.kapat()
  const goruntu = `${RAPOR_KLASORU}/${w}/${dil}-${ad}.jpg`
  await page.screenshot({ path: goruntu, fullPage: true, type: 'jpeg', quality: 55 }).catch(() => undefined)
  rapora({ sayfa: `/${dil}${yol}`, genislik: w, dil, bulgular, goruntu })
  const hatalar = bulgular.filter((b) => b.seviye === 'error')
  expect(hatalar.map((b) => `${b.kod}: ${b.ileti}`), `${w}px ${dil}${yol}`).toEqual([])
}

for (const dil of DILLER) {
  test.describe(dil, () => {
    for (const s of SAYFALAR) {
      test(`${s.ad}`, async ({ page }) => {
        await incele(page, dil, s.ad, s.yol, s.durum ?? 200)
      })
    }
    test('duyuru ayrıntısı', async ({ page }) => {
      test.skip(!duyuru, 'yayında duyuru yok')
      await incele(page, dil, 'duyuru-ayrintisi', `/duyurular/${duyuru}`)
    })
    test('ders paneli açık', async ({ page }) => {
      test.skip(!ders, 'yayında ders yok')
      await incele(page, dil, 'ders-paneli', `/programlar?ders=${ders}`, 200, true)
    })
    test('medrese paneli açık', async ({ page }) => {
      test.skip(!medrese, 'yayında medrese yok')
      await incele(page, dil, 'medrese-paneli', `/medreseler?medrese=${medrese}`, 200, true)
    })
  })
}
