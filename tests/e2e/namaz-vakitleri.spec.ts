import { expect, test, type Page, type Route } from '@playwright/test'
import ar from '../../src/messages/ar.json' with { type: 'json' }
import tr from '../../src/messages/tr.json' with { type: 'json' }

// Namaz vakitleri. Başlıklar "namaz-vakitleri" içerir (`pnpm test:e2e --grep namaz-vakitleri`). Sunucu: `pnpm start:test` (sabit an 27.10.2026 16.28;
// Merkez'in vakitleri tohumdan gelir). Başka yerler `/api/vakitler`'den gelir: dış servise (Diyanet, Aladhan) bağlanılmaması için istek taklit edilir.
const SABIT_AN = new Date('2026-10-27T16:28:00+03:00')

type Yer = { kaynak?: 'diyanet' | 'aladhan'; aksam?: string; imsak?: string }

function yanit(yer: string, { kaynak = 'diyanet', aksam = '17:55', imsak = '05:40' }: Yer = {}) {
  const gun = (tarih: string) => ({ tarih, imsak, gunes: '07:00', ogle: '12:30', ikindi: '15:30', aksam, yatsi: '19:10' })
  return { yer, kaynak, bugun: gun('2026-10-27'), yarin: gun('2026-10-28') }
}

// Her yerin yanıtı verilir; verilmeyen yer 503 döner. Dönen dizi, gelen isteklerin yer kodlarıdır.
async function vakitleriTaklitEt(page: Page, yerler: Record<string, Yer | 'hata'>, bekle?: Promise<void>): Promise<string[]> {
  const istekler: string[] = []
  await page.route('**/api/vakitler**', async (rota: Route) => {
    const yer = new URL(rota.request().url()).searchParams.get('yer') ?? ''
    istekler.push(yer)
    if (bekle) await bekle
    const ayar = yerler[yer]
    if (!ayar || ayar === 'hata') return rota.fulfill({ status: 503, contentType: 'application/json', body: JSON.stringify({ hata: 'yok' }) })
    return rota.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(yanit(yer, ayar)) })
  })
  return istekler
}

// Sayfa açılır ve vakit kartı bağlanana (hidrasyon) kadar beklenir: bağlanmadan seçim yapmak olayı kaçırır.
async function ac(page: Page, adres = '/tr') {
  await page.clock.setFixedTime(SABIT_AN)
  await page.goto(adres)
  await page.waitForFunction(() => {
    const secim = document.querySelector('#vakitler select')
    return secim !== null && Object.keys(secim).some((k) => k.startsWith('__reactProps'))
  })
}

const kartSecimi = (page: Page, ad: string = tr.prayer.placeSelect) => page.locator('#vakitler').getByRole('combobox', { name: ad })
const serit = (page: Page) => page.locator('[data-kabuk="ust-serit"]').getByRole('group', { name: tr.topStrip.prayerGroup })
const cip = (page: Page) => page.locator('header a[href$="#vakitler"]')

function masaustu(testInfo: { project: { name: string } }): boolean {
  return testInfo.project.name === 'masaustu'
}

test.describe('namaz-vakitleri', () => {
  test('namaz-vakitleri: Merkez seçiliyken ağ isteği atılmaz; kart, şerit ve çip sunucu verisini gösterir', async ({ page }, testInfo) => {
    const istekler = await vakitleriTaklitEt(page, {})
    await ac(page)
    const kart = page.locator('#vakitler')
    await expect(kart).toContainText('27 Ekim 2026')
    await expect(kart).toContainText('17:40')
    await expect(kart).toContainText(/Akşam namazına\s+1 sa 12 dk kaldı/)
    await expect(kart).toContainText(tr.prayer.source)
    if (masaustu(testInfo)) await expect(serit(page)).toContainText('Akşam 17:40')
    else await expect(cip(page)).toContainText('Akşam 17:40')
    expect(istekler).toEqual([])
  })

  test('namaz-vakitleri: yer değişince kart, kalan süre ve şerit/çip birlikte değişir', async ({ page }, testInfo) => {
    const istekler = await vakitleriTaklitEt(page, { darende: { aksam: '17:55' } })
    await ac(page)
    await kartSecimi(page).selectOption('darende')
    const kart = page.locator('#vakitler')
    await expect(kart).toContainText('17:55')
    await expect(kart).not.toContainText('17:40')
    await expect(kart).toContainText(/Akşam namazına\s+1 sa 27 dk kaldı/)
    if (masaustu(testInfo)) {
      await expect(serit(page)).toContainText('Darende')
      await expect(serit(page)).toContainText('Akşam 17:55')
    } else {
      await expect(cip(page)).toContainText('Akşam 17:55')
    }
    expect(istekler).toEqual(['darende'])
    // Merkez'e dönüş yeniden istek atmaz (sunucu verisi elde)
    await kartSecimi(page).selectOption('merkez')
    await expect(kart).toContainText('17:40')
    expect(istekler).toEqual(['darende'])
  })

  test('namaz-vakitleri: seçim yenilemeden sonra hatırlanır', async ({ page }, testInfo) => {
    await vakitleriTaklitEt(page, { kale: { aksam: '17:50' } })
    await ac(page)
    await kartSecimi(page).selectOption('kale')
    await expect(page.locator('#vakitler')).toContainText('17:50')
    await page.reload()
    await ac(page)
    await expect(kartSecimi(page)).toHaveValue('kale')
    await expect(page.locator('#vakitler')).toContainText('17:50')
    if (masaustu(testInfo)) await expect(serit(page)).toContainText('Kale')
    else await expect(cip(page)).toContainText('Akşam 17:50')
  })

  test('namaz-vakitleri: hesaplanmış kaynak satırı Aladhan yedeğinde görünür', async ({ page }) => {
    await vakitleriTaklitEt(page, { arguvan: { kaynak: 'aladhan' } })
    await ac(page)
    await expect(page.locator('#vakitler')).toContainText(tr.prayer.source)
    await kartSecimi(page).selectOption('arguvan')
    await expect(page.locator('#vakitler')).toContainText(tr.prayer.sourceFallback)
    await kartSecimi(page).selectOption('merkez')
    await expect(page.locator('#vakitler')).toContainText(tr.prayer.source)
    await expect(page.locator('#vakitler')).not.toContainText(tr.prayer.sourceFallback)
  })

  test('namaz-vakitleri: servis kapalıyken sayfa bozulmaz, kart "yüklenemedi" der, şerit ve çip gizlenir', async ({ page }, testInfo) => {
    await vakitleriTaklitEt(page, { hekimhan: 'hata' })
    await ac(page)
    await kartSecimi(page).selectOption('hekimhan')
    const kart = page.locator('#vakitler')
    await expect(kart).toContainText(tr.prayer.unavailable)
    await expect(kart).not.toContainText('17:40')
    await expect(page.locator('h1')).toHaveCount(1)
    await expect(page.locator('main')).not.toContainText(/undefined|NaN|\[object/)
    if (masaustu(testInfo)) await expect(serit(page)).toHaveCount(0)
    else await expect(cip(page)).toHaveCount(0)
    // Merkez'e dönünce her şey yerine gelir
    await kartSecimi(page).selectOption('merkez')
    await expect(kart).toContainText('17:40')
    await expect(kart).not.toContainText(tr.prayer.unavailable)
  })

  test('namaz-vakitleri: yer yüklenirken saatler "--:--" görünür, önceki yerin saati yeni yerin adıyla görünmez', async ({ page }) => {
    let birak!: () => void
    const bekle = new Promise<void>((coz) => {
      birak = coz
    })
    await vakitleriTaklitEt(page, { darende: { aksam: '17:55' } }, bekle)
    await ac(page)
    await kartSecimi(page).selectOption('darende')
    const kart = page.locator('#vakitler')
    await expect(kart.locator('ul[aria-busy="true"]')).toBeVisible()
    await expect(kart).toContainText('--:--')
    await expect(kart).not.toContainText('17:40')
    birak()
    await expect(kart).toContainText('17:55')
    await expect(kart.locator('ul[aria-busy="true"]')).toHaveCount(0)
  })

  test('namaz-vakitleri: geçersiz kayıtlı yer Merkez e düşer, ağ isteği atılmaz', async ({ page }) => {
    await page.addInitScript(() => window.localStorage.setItem('vakit-yeri', 'istanbul'))
    const istekler = await vakitleriTaklitEt(page, {})
    await ac(page)
    await expect(kartSecimi(page)).toHaveValue('merkez')
    await expect(page.locator('#vakitler')).toContainText('17:40')
    expect(istekler).toEqual([])
  })

  test('namaz-vakitleri: tarayıcı deposu erişilemezse seçim yine çalışır', async ({ page }) => {
    await page.addInitScript(() => {
      const hata = () => {
        throw new Error('depo kapalı')
      }
      Storage.prototype.getItem = hata
      Storage.prototype.setItem = hata
    })
    await vakitleriTaklitEt(page, { darende: { aksam: '17:55' } })
    await ac(page)
    await kartSecimi(page).selectOption('darende')
    await expect(page.locator('#vakitler')).toContainText('17:55')
  })

  test('namaz-vakitleri: Arapça sayfada saatler soldan sağa kalır ve metinde eksik değişken yok', async ({ page }) => {
    await vakitleriTaklitEt(page, { darende: { aksam: '17:55' } })
    await ac(page, '/ar')
    await kartSecimi(page, ar.prayer.placeSelect).selectOption('darende')
    const kart = page.locator('#vakitler')
    await expect(kart).toContainText('17:55')
    await expect(kart.locator('b[dir="ltr"]').filter({ hasText: '17:55' })).toHaveCount(1)
    await expect(kart).not.toContainText(/undefined|\{|\}/)
  })
})
