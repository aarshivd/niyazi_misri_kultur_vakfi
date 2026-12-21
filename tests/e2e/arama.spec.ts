import { expect, test, type Page, type Route, type TestInfo } from '@playwright/test'
import ar from '../../src/messages/ar.json' with { type: 'json' }
import tr from '../../src/messages/tr.json' with { type: 'json' }

// Site içi arama penceresi (docs/04-sayfalar/00-ortak-bilesenler.md → "Arama penceresi"). Başlıklar "arama" ile başlar
// (`pnpm test:e2e --grep arama`). Sunucu: `pnpm start:test` (VISUAL_TEST=1, sabit an, görsel test verisi). Salt okunur.
// Hız sınırı (geliştirmede ortak "yerel" kovası, dakikada 30) tüketilmesin diye her `/api/ara` isteği kendi `x-forwarded-for` değerini
// taşır; hız sınırının kendisi bütünleşik testtedir (`tests/integration/ara-route.int.test.ts`).
const SABIT_AN = new Date('2026-10-27T16:28:00+03:00')

test.describe.configure({ timeout: 90_000 })
expect.configure({ timeout: 15_000 })

let istekNo = 0

type Ozel = (url: URL, route: Route) => Promise<boolean>

// `/api/ara` isteklerini sayar; `ozel` isteği ele alırsa `true` döner, yoksa istek gerçek sunucuya özgün IP'siz kovayla gider.
async function aramaIzle(page: Page, testInfo: TestInfo, ozel?: Ozel) {
  const istekler: string[] = []
  await page.route(/\/api\/ara\?/, async (route) => {
    const url = new URL(route.request().url())
    istekler.push(url.searchParams.get('q') ?? '')
    if (ozel && (await ozel(url, route))) return
    istekNo++
    await route.continue({
      headers: {
        ...route.request().headers(),
        'x-forwarded-for': `10.20.${testInfo.parallelIndex}.${istekNo % 250}`,
      },
    })
  })
  return istekler
}

const aramaDugmesi = (page: Page) => page.getByRole('button', { name: tr.header.search })
const pencere = (page: Page) => page.getByRole('dialog', { name: tr.search.title })
const girdi = (page: Page) => pencere(page).getByRole('combobox', { name: tr.search.title })

// Sayfa açılır ve arama düğmesi bağlanana (hidrasyon) kadar beklenir: bağlanmadan tıklamak olayı kaçırır.
async function ac(page: Page, adres = '/tr/vakfimiz', etiket = tr.header.search) {
  await page.clock.setFixedTime(SABIT_AN)
  await page.goto(adres)
  await page.waitForFunction((ad) => {
    const oge = document.querySelector(`button[aria-label="${ad}"]`)
    return oge !== null && Object.keys(oge).some((k) => k.startsWith('__reactProps'))
  }, etiket)
}

async function pencereAc(page: Page) {
  await aramaDugmesi(page).click()
  await expect(girdi(page)).toBeFocused()
}

async function yaz(page: Page, metin: string) {
  await girdi(page).pressSequentially(metin, { delay: 25 })
}

const SAHTE = (sonuclar: unknown[]) => JSON.stringify({ sonuclar })

test.describe('arama · masaüstü', () => {
  test.beforeEach(({}, testInfo) => {
    test.skip(testInfo.project.name !== 'masaustu', 'yalnızca masaüstü')
  })

  test('arama: düğme ve "/" tuşu pencereyi açar, odak alandadır; alan içinde "/" yazı olur', async ({
    page,
  }, testInfo) => {
    await aramaIzle(page, testInfo)
    await ac(page)
    await expect(pencere(page)).toHaveCount(0)

    await page.keyboard.press('/')
    await expect(pencere(page)).toBeVisible()
    await expect(girdi(page)).toBeFocused()

    await page.keyboard.press('/')
    await expect(girdi(page)).toHaveValue('/')
    await expect(pencere(page)).toBeVisible()
  })

  test('arama: tek karakterde istek atılmaz; hızlı yazım 250 ms sonra tek istek verir', async ({
    page,
  }, testInfo) => {
    const istekler = await aramaIzle(page, testInfo)
    await ac(page)
    await pencereAc(page)

    await yaz(page, 'k')
    await page.waitForTimeout(700)
    expect(istekler).toEqual([])

    await girdi(page).fill('')
    await yaz(page, 'darende')
    await expect(pencere(page).getByRole('option').first()).toBeVisible()
    expect(istekler).toEqual(['darende'])
  })

  test('arama: Türkçe karaktersiz yazım ve "Kur\'an" aynı gruplu sonucu verir', async ({
    page,
  }, testInfo) => {
    await aramaIzle(page, testInfo)
    await ac(page)
    await pencereAc(page)

    await yaz(page, 'kuran')
    const kutu = pencere(page).getByRole('listbox')
    await expect(kutu).toBeVisible()
    for (const grup of [
      tr.search.groups.announcements,
      tr.search.groups.lessons,
      tr.search.groups.madrasas,
    ]) {
      await expect(kutu.getByRole('group', { name: grup })).toBeVisible()
    }
    const kuran = await kutu.getByRole('option').allInnerTexts()

    await girdi(page).fill("Kur'an")
    await expect
      .poll(async () => (await kutu.getByRole('option').allInnerTexts()).join('|'))
      .toBe(kuran.join('|'))
    await expect(pencere(page).getByRole('status')).toHaveText(
      tr.search.resultCount.replace('{count}', String(kuran.length)),
    )
  })

  test('arama: gecikmiş eski yanıt yeni sonucu ezmez (yarış)', async ({ page }, testInfo) => {
    await aramaIzle(page, testInfo, async (url, route) => {
      if (url.searchParams.get('q') !== 'da') return false
      await new Promise((bitti) => setTimeout(bitti, 2500))
      await route
        .fulfill({
          contentType: 'application/json',
          body: SAHTE([
            {
              tur: 'duyuru',
              baslik: { text: 'ESKI SONUC', lang: 'tr' },
              alt: null,
              href: '/duyurular/eski',
            },
          ]),
        })
        .catch(() => undefined)
      return true
    })
    await ac(page)
    await pencereAc(page)

    await yaz(page, 'da')
    await page.waitForTimeout(400)
    await yaz(page, 'rende')
    await expect(pencere(page).getByRole('option').first()).toBeVisible()
    await page.waitForTimeout(3000)
    await expect(pencere(page).getByText('ESKI SONUC')).toHaveCount(0)
    await expect(pencere(page).getByRole('option').first()).toBeVisible()
  })

  test('arama: "Sayfalar" grubu ve tür etiketi çizilir; bağlantı dil önekli', async ({
    page,
  }, testInfo) => {
    await aramaIzle(page, testInfo, async (_url, route) => {
      await route.fulfill({
        contentType: 'application/json',
        body: SAHTE([
          {
            tur: 'sayfa',
            baslik: { text: 'Yaz Okulu', lang: 'tr' },
            alt: null,
            href: '/yaz-okulu',
          },
          {
            tur: 'medrese',
            baslik: { text: 'Deneme Medresesi', lang: 'tr' },
            alt: { text: 'Darende', lang: 'tr' },
            href: '/medreseler?medrese=deneme',
          },
        ]),
      })
      return true
    })
    await ac(page)
    await pencereAc(page)

    await yaz(page, 'yaz')
    const sayfalar = pencere(page).getByRole('group', { name: tr.search.groups.pages })
    await expect(sayfalar).toBeVisible()
    await expect(sayfalar.getByRole('option', { name: 'Yaz Okulu' })).toHaveAttribute(
      'href',
      '/tr/yaz-okulu',
    )
    await expect(pencere(page).getByRole('option', { name: /Deneme Medresesi/ })).toHaveAttribute(
      'href',
      '/tr/medreseler?medrese=deneme',
    )
  })

  test('arama: ↑↓ etkin seçeneği değiştirir, Enter gider, pencere kapanır ve kaydırma kilidi kalkar', async ({
    page,
  }, testInfo) => {
    await aramaIzle(page, testInfo)
    await ac(page)
    await pencereAc(page)

    await yaz(page, 'darende')
    const secenekler = pencere(page).getByRole('option')
    await expect(secenekler.first()).toBeVisible()
    const adet = await secenekler.count()
    expect(adet).toBeGreaterThan(1)

    await page.keyboard.press('ArrowDown')
    await expect(secenekler.nth(0)).toHaveAttribute('aria-selected', 'true')
    await expect(girdi(page)).toHaveAttribute(
      'aria-activedescendant',
      (await secenekler.nth(0).getAttribute('id'))!,
    )
    await page.keyboard.press('ArrowDown')
    await expect(secenekler.nth(1)).toHaveAttribute('aria-selected', 'true')
    await expect(secenekler.nth(0)).toHaveAttribute('aria-selected', 'false')
    // Yukarı ok başa, bir daha yukarı sona sarar.
    await page.keyboard.press('ArrowUp')
    await page.keyboard.press('ArrowUp')
    await expect(secenekler.nth(adet - 1)).toHaveAttribute('aria-selected', 'true')
    await page.keyboard.press('ArrowDown')
    await expect(secenekler.nth(0)).toHaveAttribute('aria-selected', 'true')

    const href = (await secenekler.nth(0).getAttribute('href'))!
    await page.keyboard.press('Enter')
    await expect(page).toHaveURL(new RegExp(`${href.replace(/[?]/g, '\\?')}$`))
    await expect(pencere(page)).toHaveCount(0)
    expect(await page.evaluate(() => document.documentElement.style.overflow)).not.toBe('hidden')
  })

  test('arama: seçili seçenek yokken ↑ son seçeneği seçer; seçili satır altın çerçeve taşır', async ({
    page,
  }, testInfo) => {
    await aramaIzle(page, testInfo)
    await ac(page)
    await pencereAc(page)
    await yaz(page, 'darende')
    const secenekler = pencere(page).getByRole('option')
    await expect(secenekler.first()).toBeVisible()
    const adet = await secenekler.count()

    await page.keyboard.press('ArrowUp')
    await expect(secenekler.nth(adet - 1)).toHaveAttribute('aria-selected', 'true')
    // Seçili satır yalnızca zeminle değil çerçeveyle de ayrılır (WCAG 1.4.11); seçili olmayan satırda çerçeve yok.
    await expect(secenekler.nth(adet - 1)).toHaveCSS('outline-width', '2px')
    await expect(secenekler.nth(0)).toHaveCSS('outline-style', 'none')
  })

  test('arama: yeni sorgu yazılınca eski sonuca Enter ile gidilmez (bayat liste)', async ({
    page,
  }, testInfo) => {
    await aramaIzle(page, testInfo, async (url, route) => {
      if (url.searchParams.get('q') !== 'darende') return false
      await new Promise((bitti) => setTimeout(bitti, 1500))
      await route
        .continue({
          headers: {
            ...route.request().headers(),
            'x-forwarded-for': `10.77.${testInfo.parallelIndex}.1`,
          },
        })
        .catch(() => undefined)
      return true
    })
    await ac(page)
    await pencereAc(page)
    await yaz(page, 'kuran')
    const secenekler = pencere(page).getByRole('option')
    await expect(secenekler.first()).toBeVisible()
    await page.keyboard.press('ArrowDown')
    await expect(secenekler.first()).toHaveAttribute('aria-selected', 'true')

    // Yeni sorgu: yanıt gelene kadar eski liste görünür kalır ama seçim sıfırlanır ve Enter/oklar etkisizdir.
    await girdi(page).fill('darende')
    await expect(girdi(page)).not.toHaveAttribute('aria-activedescendant', /.+/)
    await page.keyboard.press('ArrowDown')
    await page.keyboard.press('Enter')
    await page.waitForTimeout(300)
    await expect(pencere(page)).toBeVisible()
    await expect(page).toHaveURL(/\/tr\/vakfimiz$/)

    // Yanıt gelince yeni sonuçlar için gezinme çalışır.
    await expect(pencere(page).locator('a[role="option"][href$="medrese=darende"]')).toBeVisible()
    await page.keyboard.press('ArrowDown')
    await expect(secenekler.first()).toHaveAttribute('aria-selected', 'true')
  })

  test('arama: etkin seçenek yokken Enter hiçbir yere gitmez', async ({ page }, testInfo) => {
    await aramaIzle(page, testInfo)
    await ac(page)
    await pencereAc(page)
    await yaz(page, 'darende')
    await expect(pencere(page).getByRole('option').first()).toBeVisible()
    await page.keyboard.press('Enter')
    await expect(pencere(page)).toBeVisible()
    await expect(page).toHaveURL(/\/tr\/vakfimiz$/)
  })

  test('arama: medrese sonucu Medreseler sayfasındayken paneli açar', async ({
    page,
  }, testInfo) => {
    await aramaIzle(page, testInfo)
    await ac(page, '/tr/medreseler')
    await pencereAc(page)

    await yaz(page, 'darende')
    await pencere(page).locator('a[role="option"][href$="medrese=darende"]').click()
    await expect(page).toHaveURL(/\/tr\/medreseler\?medrese=darende$/)
    await expect(pencere(page)).toHaveCount(0)
    await expect(page.getByRole('dialog')).toBeVisible()
  })

  test('arama: Esc, × ve arka plan pencereyi kapatır; Esc/× odağı düğmeye döndürür', async ({
    page,
  }, testInfo) => {
    await aramaIzle(page, testInfo)
    await ac(page)

    await pencereAc(page)
    await page.keyboard.press('Escape')
    await expect(pencere(page)).toHaveCount(0)
    await expect(aramaDugmesi(page)).toBeFocused()

    await pencereAc(page)
    await pencere(page).getByRole('button', { name: tr.actions.close }).click()
    await expect(pencere(page)).toHaveCount(0)
    await expect(aramaDugmesi(page)).toBeFocused()

    await pencereAc(page)
    await page.mouse.click(4, 4)
    await expect(pencere(page)).toHaveCount(0)
  })

  test('arama: yeniden açılınca sorgu ve sonuçlar sıfırdır', async ({ page }, testInfo) => {
    await aramaIzle(page, testInfo)
    await ac(page)
    await pencereAc(page)
    await yaz(page, 'darende')
    await expect(pencere(page).getByRole('option').first()).toBeVisible()
    await page.keyboard.press('Escape')
    await pencereAc(page)
    await expect(girdi(page)).toHaveValue('')
    await expect(pencere(page).getByRole('option')).toHaveCount(0)
  })

  test('arama: Tab pencereden çıkmaz (odak hapsi); sonuç seçenekleri Tab durağı değildir', async ({
    page,
  }, testInfo) => {
    await aramaIzle(page, testInfo)
    await ac(page)
    await pencereAc(page)
    await yaz(page, 'darende')
    await expect(pencere(page).getByRole('option').first()).toBeVisible()

    for (let i = 0; i < 4; i++) {
      await page.keyboard.press('Tab')
      expect(
        await page.evaluate(() => document.activeElement?.closest('dialog') !== null),
        `Tab ${i + 1}`,
      ).toBe(true)
      expect(
        await page.evaluate(() => document.activeElement?.getAttribute('role')),
        `Tab ${i + 1}`,
      ).not.toBe('option')
    }
    for (let i = 0; i < 4; i++) {
      await page.keyboard.press('Shift+Tab')
      expect(
        await page.evaluate(() => document.activeElement?.closest('dialog') !== null),
        `Shift+Tab ${i + 1}`,
      ).toBe(true)
    }
  })

  test('arama: sonuç bulunamayınca ileti çıkar ve okuyucuya duyurulur', async ({
    page,
  }, testInfo) => {
    await aramaIzle(page, testInfo)
    await ac(page)
    await pencereAc(page)
    await yaz(page, 'zzxqwv')
    await expect(
      pencere(page).getByText(tr.search.noResults, { exact: true }).first(),
    ).toBeVisible()
    await expect(pencere(page).getByRole('status')).toHaveText(tr.search.noResults)
    await expect(pencere(page).getByRole('option')).toHaveCount(0)
  })

  test('arama: hata (500) iletisi ve "Yeniden dene" çalışır', async ({ page }, testInfo) => {
    let basarisiz = true
    await aramaIzle(page, testInfo, async (_url, route) => {
      if (!basarisiz) return false
      await route.fulfill({ status: 500, body: '' })
      return true
    })
    await ac(page)
    await pencereAc(page)
    await yaz(page, 'darende')
    await expect(pencere(page).getByText(tr.search.error, { exact: true }).first()).toBeVisible()
    await expect(pencere(page).getByRole('status')).toHaveText(tr.search.error)

    basarisiz = false
    await pencere(page).getByRole('button', { name: tr.actions.retry }).click()
    await expect(pencere(page).getByRole('option').first()).toBeVisible()
    await expect(pencere(page).getByText(tr.search.error, { exact: true })).toHaveCount(0)
  })

  test('arama: 429 yanıtı da hata iletisi gösterir', async ({ page }, testInfo) => {
    await aramaIzle(page, testInfo, async (_url, route) => {
      await route.fulfill({ status: 429, headers: { 'Retry-After': '30' }, body: '' })
      return true
    })
    await ac(page)
    await pencereAc(page)
    await yaz(page, 'darende')
    await expect(pencere(page).getByText(tr.search.error, { exact: true }).first()).toBeVisible()
  })

  test('arama: en uzun metinde satırlar taşmaz (başlık ve alt satır kırpılır)', async ({
    page,
  }, testInfo) => {
    const uzun = 'Çok'.repeat(80) + ' ' + 'uzun-başlık'.repeat(30)
    await aramaIzle(page, testInfo, async (_url, route) => {
      await route.fulfill({
        contentType: 'application/json',
        body: SAHTE(
          ['duyuru', 'ders', 'medrese', 'eser', 'sayfa'].flatMap((tur, i) => [
            {
              tur,
              baslik: { text: uzun, lang: 'tr' },
              alt: { text: uzun, lang: 'tr' },
              href: `/x${i}`,
            },
            { tur, baslik: { text: `${uzun}Z`, lang: 'tr' }, alt: null, href: `/y${i}` },
          ]),
        ),
      })
      return true
    })
    await ac(page)
    await pencereAc(page)
    await yaz(page, 'uzun')
    await expect(pencere(page).getByRole('option').first()).toBeVisible()
    const olcu = await pencere(page).evaluate((el) => ({
      tasma: el.scrollWidth - el.clientWidth,
      yukseklik: el.getBoundingClientRect().height,
    }))
    expect(olcu.tasma).toBeLessThanOrEqual(0)
    expect(olcu.yukseklik).toBeLessThanOrEqual(page.viewportSize()!.height * 0.76 + 1)
  })

  test('arama: /ar sayfasında pencere sağdan sola, taşma yok', async ({ page }, testInfo) => {
    await aramaIzle(page, testInfo)
    await ac(page, '/ar/vakfimiz', ar.header.search)
    await page.getByRole('button', { name: ar.header.search }).click()
    const kutu = page.getByRole('dialog', { name: ar.search.title })
    await expect(kutu).toBeVisible()
    await expect(kutu).toHaveCSS('direction', 'rtl')
    const girdisi = kutu.getByRole('combobox')
    await girdisi.pressSequentially('kuran', { delay: 25 })
    await expect(kutu.getByRole('option').first()).toBeVisible()
    expect(await kutu.evaluate((el) => el.scrollWidth - el.clientWidth)).toBeLessThanOrEqual(0)
    expect(
      await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth),
    ).toBeLessThanOrEqual(0)
  })
})

test.describe('arama · telefon', () => {
  test.beforeEach(({}, testInfo) => {
    test.skip(testInfo.project.name !== 'telefon', 'yalnızca telefon')
  })

  test('arama: telefonda üst çubuk arama düğmesi gizlidir (tasarımda yok)', async ({
    page,
  }, testInfo) => {
    await aramaIzle(page, testInfo)
    await page.clock.setFixedTime(SABIT_AN)
    await page.goto('/tr/vakfimiz')
    await expect(page.getByRole('main')).toBeVisible()
    await expect(aramaDugmesi(page)).toBeHidden()
  })
})
