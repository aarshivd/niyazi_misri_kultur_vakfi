import { expect, test, type Page } from '@playwright/test'
import tr from '../../src/messages/tr.json' with { type: 'json' }
import medreseler from '../../seed/medreseler.json' with { type: 'json' }

// Ana sayfa. Başlıklar "ana-sayfa" içerir (`pnpm test:e2e --grep ana-sayfa`). Sunucu: `pnpm start:test` (VISUAL_TEST=1, sabit an 27.10.2026 16.28,
// görsel test verisi). Saate bağlı değerler istemcide `page.clock` ile denenir.
const SABIT_AN = new Date('2026-10-27T16:28:00+03:00')

// Sayfa açılır ve React bağlanana (hidrasyon) kadar beklenir: bağlanmadan tıklamak olayı kaçırır.
async function ac(page: Page, adres = '/tr', an: Date = SABIT_AN) {
  await page.clock.setFixedTime(an)
  await page.goto(adres)
  await page.waitForFunction(() => {
    // Etkileşimli bölümlerin hepsi bağlanmış olmalı (sekme, ders çipi, ilçe çipi): bağlanmadan tıklamak olayı kaçırır.
    return ['#kayit [role="tab"]', '#dersler button', '#medreseler button'].every((sec) => {
      const oge = document.querySelector(sec)
      return oge !== null && Object.keys(oge).some((k) => k.startsWith('__reactProps'))
    })
  })
}

test.describe('ana-sayfa · bölümler', () => {
  test('ana-sayfa: dokuz bölüm tasarım sırasında, kimlikler ve tek h1', async ({ page }) => {
    await ac(page)
    const kimlikler = await page.locator('main > section').evaluateAll((l) => l.map((s) => s.id))
    expect(kimlikler).toEqual(['', 'risale', 'kayit', 'dersler', 'hizmetler', 'medreseler', 'akis', 'vecize'])
    await expect(page.locator('h1')).toHaveCount(1)
    await expect(page.locator('main')).not.toContainText(/undefined|NaN|\[object/)
  })

  test('ana-sayfa: kayıt kartında üç sekme çalışır, geri sayım 19 gün', async ({ page }) => {
    await ac(page)
    const kart = page.locator('#kayit')
    const sekmeler = kart.getByRole('tablist', { name: tr.home.registration.programs })
    await expect(sekmeler.getByRole('tab')).toHaveCount(3)
    await expect(sekmeler.getByRole('tab', { selected: true })).toContainText("Kur'an-ı Kerim")
    const baslik = kart.locator('article').first().getByRole('heading', { level: 3 })
    await expect(baslik).toContainText(/Kur'an-ı Kerim/)
    await expect(kart).toContainText('19')
    await expect(kart).toContainText('Son başvuru')

    await sekmeler.getByRole('tab', { name: /Üniversite/ }).click()
    await expect(baslik).toContainText(/Üniversite/)
    await expect(kart).toContainText('34') // 30 Kasım: 34 gün
    await sekmeler.getByRole('tab', { name: /Lise/ }).click()
    await expect(baslik).toContainText(/Lise/)
    await expect(kart).toContainText('26')
  })

  test('ana-sayfa: son başvuru geçince "Kayıtlar kapandı", geri sayım gizli', async ({ page }) => {
    // Sunucu çıktısı 27 Ekim'e göre; istemci bağlanınca tarayıcı saatine (16 Kasım) geçer.
    await ac(page, '/tr', new Date('2026-11-16T10:00:00+03:00'))
    const kart = page.locator('#kayit')
    await expect(kart).toContainText(tr.home.registration.closed)
    await expect(kart).not.toContainText(tr.home.registration.lastDay)
  })

  test('ana-sayfa: kayıt eylemleri yer tutucu numarada bağlantısız ama görünür', async ({ page }) => {
    await ac(page)
    const kart = page.locator('#kayit')
    // Seed numaraları yer tutucu: düğmeler çizilir, bağlantı yok (yanlış numaraya gidilmez).
    await expect(kart.getByText(tr.home.registration.whatsapp)).toBeVisible()
    await expect(kart.locator('a[href^="https://wa.me"]')).toHaveCount(0)
    await expect(kart.getByRole('link', { name: tr.home.registration.byRegion })).toHaveAttribute('href', /\/tr\/kayit-ve-iletisim\?program=kuran#kayit$/)
  })

  test('ana-sayfa: son 4 duyuru kayıt bölümünde, ayrıntıya bağlı', async ({ page }) => {
    await ac(page)
    const liste = page.locator('#kayit').getByRole('complementary', { name: tr.home.registration.latestLabel })
    await expect(liste.getByRole('link')).toHaveCount(5) // 4 duyuru + "Tümü"
    await expect(liste.getByRole('link', { name: /Tümü/ })).toHaveAttribute('href', '/tr/duyurular')
    const ilk = await liste.getByRole('link').nth(1).getAttribute('href')
    expect(ilk).toMatch(/^\/tr\/duyurular\/[a-z0-9-]+$/)
  })

  test('ana-sayfa: ders kartlarında geçmiş oturum yok, dönem ve tür seçimi kartları değiştirir', async ({ page }) => {
    await ac(page)
    const bolum = page.locator('#dersler')
    const kartlar = bolum.locator('article')
    await expect(kartlar).toHaveCount(3)
    // Pazartesi 26 Ekim 19.30 dersi geçmişte kaldı; salı akşam dersi sırada.
    await expect(bolum).not.toContainText("Lem'alar")
    await expect(kartlar.first()).toContainText("Risale-i Nur'da İman ve Ahlak")
    // Taşınan Hekimhan dersi 30 Ekim cuma gününde, 29 Ekim'de değil.
    await expect(bolum).not.toContainText('Hekimhan Mahalle Dersi')
    await expect(kartlar.nth(2)).toContainText('30')
    await expect(kartlar.first().getByRole('link', { name: tr.actions.details })).toHaveAttribute('href', /\/tr\/programlar\?ders=[a-z0-9-]+$/)

    // Tür: Kur'an-ı Kerim
    await bolum.getByRole('button', { name: tr.lessonTypes.filter.kuran }).click()
    await expect(bolum.getByRole('button', { name: tr.lessonTypes.filter.kuran })).toHaveAttribute('aria-pressed', 'true')
    await expect(bolum).not.toContainText("Risale-i Nur'da İman ve Ahlak")
    // Dönem: Aylık
    await bolum.getByRole('button', { name: tr.lessonTypes.filter.tumu }).click()
    await bolum.getByRole('radio', { name: tr.periods.aylik }).click()
    await expect(bolum.getByRole('radio', { name: tr.periods.aylik })).toBeChecked()
    await expect(bolum).toContainText(/Kasım 2026 aylık programları/)
    await expect(kartlar).toHaveCount(3)
  })

  test('ana-sayfa: ders yoksa boş durum ve "Tüm programı görün"', async ({ page }) => {
    // Pazar gecesi haftada ders kalmaz: sunucu çıktısı 27 Ekim, istemci bağlanınca 1 Kasım 23.30.
    await ac(page, '/tr', new Date('2026-11-01T23:30:00+03:00'))
    const bolum = page.locator('#dersler')
    await expect(bolum).toContainText(tr.home.lessons.empty)
    await expect(bolum.getByRole('link', { name: tr.home.lessons.seeAll })).toHaveAttribute('href', '/tr/programlar')
  })

  test('ana-sayfa: ilçe çipi listeyi filtreler, harita ilçeyi seçer, boş ilçede metin çıkar', async ({ page }) => {
    await ac(page)
    const bolum = page.locator('#medreseler')
    const liste = bolum.locator('article')
    await expect(liste).toHaveCount(3)
    const cipler = bolum.getByRole('group', { name: tr.home.madrasas.districtLabel })
    await cipler.getByRole('button', { name: 'Hekimhan' }).click()
    await expect(cipler.getByRole('button', { name: 'Hekimhan' })).toHaveAttribute('aria-pressed', 'true')
    await expect(liste).toHaveCount(1)
    await expect(liste.first()).toContainText('Hekimhan')

    // Haritada ilçeye dokunmak seçimi değiştirir (yollar alfabetik: akcadag, arapgir, arguvan, battalgazi, darende, …, kale = 8)
    await bolum.locator('svg path').nth(8).dispatchEvent('click')
    await expect(cipler.getByRole('button', { name: 'Kale' })).toHaveAttribute('aria-pressed', 'true')
    await expect(bolum).toContainText('Kale için ders programı hazırlanıyor')
    // Tekrar tıklamak seçimi kaldırır
    await bolum.locator('svg path').nth(8).dispatchEvent('click')
    await expect(cipler.getByRole('button', { name: tr.districts.all })).toHaveAttribute('aria-pressed', 'true')
    await expect(liste).toHaveCount(3)
  })

  test('ana-sayfa: vakit kartı sıradaki vakti ve kalan süreyi gösterir, yer seçilir', async ({ page }) => {
    await ac(page)
    const kart = page.locator('#vakitler')
    await expect(kart).toContainText('27 Ekim 2026')
    await expect(kart).toContainText('17:40')
    await expect(kart).toContainText(tr.prayer.next)
    await expect(kart).toContainText(/1 sa 12 dk/)
    await expect(kart).toContainText('Kaynak: Diyanet İşleri Başkanlığı')
    // Başka yer `/api/vakitler`'den gelir (ayrıntılı denemeler: namaz-vakitleri.spec.ts); servis yanıt vermezse yalnızca o yerde "yüklenemedi"
    await page.route('**/api/vakitler?yer=hekimhan', (rota) => rota.fulfill({ status: 503, contentType: 'application/json', body: '{}' }))
    await kart.getByRole('combobox', { name: tr.prayer.placeSelect }).selectOption('hekimhan')
    await expect(kart).toContainText(tr.prayer.unavailable)
  })

  test('ana-sayfa: tanıtım filmi yalnızca tıklayınca YouTube\'a istek gider', async ({ page }) => {
    const istekler: string[] = []
    page.on('request', (r) => {
      if (/youtube/.test(new URL(r.url()).hostname)) istekler.push(r.url())
    })
    await ac(page)
    await page.waitForTimeout(500)
    expect(istekler).toEqual([])
    await page.getByRole('button', { name: tr.home.hero.filmLabel }).first().click()
    const iframe = page.locator('iframe[src*="youtube-nocookie.com/embed/"]')
    await expect(iframe).toHaveAttribute('src', /autoplay=1/)
    await page.keyboard.press('Escape')
    await expect(iframe).toHaveCount(0)
  })

  test('ana-sayfa: HTML ve RSC verisinde medrese koordinatı yok', async ({ request }) => {
    const koordinatlar: number[] = []
    for (const kayit of medreseler.kayitlar as { location?: { lat: number; lng: number } }[]) {
      if (kayit.location) koordinatlar.push(kayit.location.lat, kayit.location.lng)
    }
    expect(koordinatlar.length).toBeGreaterThan(0)
    for (const yol of ['/tr', '/ar']) {
      const govde = await (await request.get(yol)).text()
      for (const sayi of koordinatlar) {
        for (const ondalik of [5, 4, 3]) {
          expect(govde, `${yol} içinde ${sayi.toFixed(ondalik)}`).not.toContain(sayi.toFixed(ondalik))
        }
      }
    }
  })

  test('ana-sayfa: Organization yapısal verisi var, konum ve numara yok', async ({ request }) => {
    const govde = await (await request.get('/tr')).text()
    const m = /<script type="application\/ld\+json">(\{"@context":"https:\/\/schema\.org","@type":"Organization".*?)<\/script>/.exec(govde)
    expect(m).not.toBeNull()
    const veri = JSON.parse(m![1]!) as Record<string, unknown>
    expect(veri.name).toBe(tr.meta.siteName)
    expect(JSON.stringify(veri)).not.toMatch(/telephone|geo|latitude|\[Telefon\]/)
  })
})

test.describe('ana-sayfa · arapça', () => {
  test('ana-sayfa: /ar sağdan sola, Arapça yazı tipi, yatay taşma yok, harita aynalanmaz', async ({ page }) => {
    await ac(page, '/ar')
    await expect(page.locator('html')).toHaveAttribute('dir', 'rtl')
    await expect(page.locator('html')).toHaveAttribute('lang', 'ar')
    const yazi = await page.locator('main h1').evaluate((e) => getComputedStyle(e).fontFamily)
    expect(yazi).toMatch(/Amiri/)
    const tasma = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth)
    expect(tasma).toBeLessThanOrEqual(0)
    // Harita ve saatler aynalanmaz
    const donusum = await page.locator('#medreseler svg').first().evaluate((e) => getComputedStyle(e).transform)
    expect(donusum).toBe('none')
    await expect(page.locator('#vakitler')).toContainText('17:40')
  })
})

test.describe('ana-sayfa · telefon', () => {
  test.beforeEach(({}, testInfo) => {
    test.skip(testInfo.project.name !== 'telefon', 'yalnızca telefon')
  })

  test('ana-sayfa: yatay kaydırma çubuğu oluşmaz, vakit çipi bölüme bağlanır', async ({ page }) => {
    await ac(page)
    const tasma = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth)
    expect(tasma).toBeLessThanOrEqual(0)
    await expect(page.locator('header a[href$="#vakitler"]')).toBeVisible()
    // Ana gösterim kartı telefonda gösterilmez; kısayol şeridi yatay kayar
    await expect(page.locator('figure').first()).toBeHidden()
    await expect(page.getByRole('navigation', { name: tr.home.hero.quickLabel })).toBeVisible()
  })
})
