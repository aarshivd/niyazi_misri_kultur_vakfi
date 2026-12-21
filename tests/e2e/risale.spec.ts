import { expect, test, type Page } from '@playwright/test'
import ar from '../../src/messages/ar.json' with { type: 'json' }
import en from '../../src/messages/en.json' with { type: 'json' }
import tr from '../../src/messages/tr.json' with { type: 'json' }
import eserSeed from '../../seed/eser-tanitimlari.json' with { type: 'json' }
import risale from '../../seed/risale-sayfasi.json' with { type: 'json' }

// Risale-i Nur (docs/04-sayfalar/03-risale-i-nur.md). Başlıklar "risale" içerir (`pnpm test:e2e --grep risale`). Sunucu: `pnpm start:test`
// (VISUAL_TEST=1, sabit an, görsel test verisi). Yalnızca salt okunur testler: eser sırasını değiştiren senaryo `tests/e2e-sira/` altında.
const SABIT_AN = new Date('2026-10-27T16:28:00+03:00')

const veri = risale.veri as unknown as { history: unknown[]; lifeEvents: unknown[]; topics: unknown[]; facts: unknown[]; joinSteps: unknown[]; translationStatus: Record<string, string | undefined> }
const kayitlar = eserSeed.kayitlar as unknown as { kind: string; name: { tr: string }; description?: { tr: string } }[]
const ESERLER = kayitlar.filter((k) => k.kind === 'eser')
const BASLANGICLAR = kayitlar.filter((k) => k.kind === 'baslangic')
const DURAK_SAYISI = veri.history.length
const OLAY_SAYISI = veri.lifeEvents.length

// Sayfa açılır ve sayfa içi gezinme bağlanana (hidrasyon) kadar beklenir: bağlanmadan düğmeler çalışmaz.
async function ac(page: Page, adres: string) {
  await page.clock.setFixedTime(SABIT_AN)
  await page.goto(adres)
  await page.waitForFunction(() => {
    const oge = document.querySelector('main > nav a')
    return oge !== null && Object.keys(oge).some((k) => k.startsWith('__reactProps'))
  })
}

const telefonMu = (page: Page) => (page.viewportSize()?.width ?? 1440) <= 700

// "rgb(r, g, b)" ya da "color(srgb r g b)" → 0-1 arası göreli parlaklık.
function parlaklik(renk: string): number {
  const sayilar = (renk.match(/[\d.]+/g) ?? []).slice(0, 3).map(Number)
  expect(sayilar, `renk çözülemedi: ${renk}`).toHaveLength(3)
  const olcek = renk.startsWith('color(') ? 1 : 255
  const [r, g, b] = sayilar.map((s) => {
    const c = s / olcek
    return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4
  }) as [number, number, number]
  return 0.2126 * r + 0.7152 * g + 0.0722 * b
}

const BOLUMLER = ['nedir', 'icerik', 'bediuzzaman', 'tarihce', 'eserler', 'baslangic', 'dersler'] as const
const ACIK = ['nedir', 'icerik', 'tarihce', 'baslangic'] as const
const KOYU = ['bediuzzaman', 'eserler', 'dersler'] as const

test.describe('risale · yapı', () => {
  test('risale: tek h1, bölüm sırası ve sayfa yolu', async ({ page }) => {
    await ac(page, '/tr/risale-i-nur')
    await expect(page.locator('h1')).toHaveCount(1)
    await expect(page.locator('h1')).toHaveText(tr.risale.title)
    await expect(page.locator('main')).not.toContainText(/undefined|NaN|\[object/)

    const sira = await page
      .locator('main > section, main > nav')
      .evaluateAll((l) => l.map((e) => `${e.tagName.toLowerCase()}#${e.id}${e.querySelector('h1') ? '+h1' : ''}`))
    expect(sira).toEqual(['section#+h1', 'nav#', ...BOLUMLER.map((k) => `section#${k}`)])

    const yol = page.getByRole('navigation', { name: tr.nav.breadcrumb })
    await expect(yol.getByRole('link', { name: tr.nav.home })).toHaveAttribute('href', '/tr')
    await expect(yol.locator('[aria-current="page"]')).toHaveText(tr.risale.title)
  })

  test('risale: zemin ritmi açık-açık-koyu-açık-koyu-açık-koyu', async ({ page }) => {
    await ac(page, '/tr/risale-i-nur')
    const renkler = await page.evaluate((kimlikler) => {
      const al = (e: Element) => getComputedStyle(e).backgroundColor
      return { html: al(document.documentElement), bolumler: Object.fromEntries(kimlikler.map((k) => [k, al(document.getElementById(k)!)])) }
    }, [...BOLUMLER])
    const b = renkler.bolumler as Record<(typeof BOLUMLER)[number], string>
    for (const k of ACIK) expect(b[k], k).toBe(b.nedir)
    for (const k of KOYU) expect(b[k], k).toBe(b.bediuzzaman)
    expect(parlaklik(b.nedir)).toBeGreaterThan(parlaklik(b.bediuzzaman) + 0.3)
    expect(b.bediuzzaman).toBe(renkler.html)
  })

  test('risale: başlık düğmeleri ve kemer görseli; yasak ifadeler yok', async ({ page }) => {
    await ac(page, '/tr/risale-i-nur')
    const baslik = page.locator('main > section').first()
    await expect(baslik.getByRole('link', { name: tr.risale.whereToStart })).toHaveAttribute('href', '#baslangic')
    await expect(baslik.getByRole('link', { name: tr.risale.joinLesson })).toHaveAttribute('href', '/tr/programlar')
    await expect(baslik.locator('.risale-kemer img')).toHaveCount(1)
    await expect(baslik.getByText(risale.veri.heroLead.tr)).toBeVisible()

    // docs/04/03: okuma odası, lügat, okuma, satın alma ve indirme yok; Risale-i Nur'dan uzun metin yok.
    const metin = (await page.locator('main').innerText()).toLowerCase()
    for (const yasak of ['okumaya başla', 'okuma odası', 'lügat', 'satın al', 'indir']) expect(metin, yasak).not.toContain(yasak)
    await expect(page.locator('main a[download]')).toHaveCount(0)
    await expect(page.locator('main a[href$=".pdf"]')).toHaveCount(0)
  })
})

test.describe('risale · nedir ve konular', () => {
  test('risale: 4 bilgi kutusu seed simgeleriyle, etiketler büyük harf', async ({ page }) => {
    await ac(page, '/tr/risale-i-nur')
    const kutular = page.locator('#nedir dl > div')
    await expect(kutular).toHaveCount(veri.facts.length)
    for (const [sira, simge] of ['user', 'cal', 'book', 'lamp'].entries()) {
      await expect(kutular.nth(sira).locator(`svg use[href$="#i-${simge}"]`)).toHaveCount(1)
      await expect(kutular.nth(sira).locator('dt')).toHaveCSS('text-transform', 'uppercase')
      await expect(kutular.nth(sira).locator('dd')).not.toBeEmpty()
    }
    await expect(page.locator('#nedir p', { hasText: 'tahkiki iman' })).toBeVisible()
  })

  test('risale: 6 konu kartı; açıklama masaüstünde görünür, telefonda gizli', async ({ page }) => {
    await ac(page, '/tr/risale-i-nur')
    const kartlar = page.locator('#icerik article')
    await expect(kartlar).toHaveCount(veri.topics.length)
    for (const [sira, simge] of ['star', 'mushaf', 'sun', 'mosque', 'lamp', 'users'].entries()) {
      await expect(kartlar.nth(sira).locator(`svg use[href$="#i-${simge}"]`)).toHaveCount(1)
    }
    const aciklama = kartlar.first().locator('p')
    if (telefonMu(page)) await expect(aciklama).toBeHidden()
    else await expect(aciklama).toBeVisible()
  })
})

test.describe('risale · Bediüzzaman çizelgesi (telefonda aç-kapa)', () => {
  test('risale: hayatından önemli tarihler masaüstünde hep açık, telefonda düğmeyle açılır ve kapanır', async ({ page }) => {
    await ac(page, '/tr/risale-i-nur')
    const liste = page.locator('#hayat-cizelgesi')
    const dugme = page.getByRole('button', { name: tr.risale.lifeTitle })
    if (!telefonMu(page)) {
      await expect(dugme).toBeHidden()
      await expect(liste).toBeVisible()
      await expect(liste.locator('li')).toHaveCount(OLAY_SAYISI)
      return
    }
    await expect(dugme).toBeVisible()
    await expect(dugme).toHaveAttribute('aria-expanded', 'false')
    await expect(dugme).toHaveAttribute('aria-controls', 'hayat-cizelgesi')
    await expect(liste).toBeHidden()

    await dugme.click()
    await expect(dugme).toHaveAttribute('aria-expanded', 'true')
    await expect(liste).toBeVisible()
    await expect(liste.locator('li')).toHaveCount(OLAY_SAYISI)
    await expect(liste.locator('li').last()).toContainText('1960')

    await dugme.click()
    await expect(dugme).toHaveAttribute('aria-expanded', 'false')
    await expect(liste).toBeHidden()
  })

  test('risale: yıllar bdi ile yalıtılır ve son olay vurgulanır', async ({ page }) => {
    await ac(page, '/tr/risale-i-nur')
    await expect(page.locator('#hayat-cizelgesi li bdi[dir="ltr"]')).toHaveCount(OLAY_SAYISI)
    const nokta = await page.locator('#hayat-cizelgesi li').last().evaluate((e) => getComputedStyle(e, '::before').backgroundColor)
    const oncekiNokta = await page.locator('#hayat-cizelgesi li').first().evaluate((e) => getComputedStyle(e, '::before').backgroundColor)
    expect(nokta).not.toBe(oncekiNokta)
  })
})

test.describe('risale · tarihçe', () => {
  test('risale: tarihçe duraklarının hepsi sayfada; masaüstünde 8 durak görünür, telefonda ilk 3 + "Tüm tarihçeyi göster"', async ({ page }) => {
    await ac(page, '/tr/risale-i-nur')
    const duraklar = page.locator('#tarihce-duraklari > li')
    await expect(duraklar).toHaveCount(DURAK_SAYISI)
    const dugme = page.getByRole('button', { name: tr.risale.historyMore })
    if (!telefonMu(page)) {
      await expect(dugme).toBeHidden()
      for (let i = 0; i < DURAK_SAYISI; i++) await expect(duraklar.nth(i)).toBeVisible()
      return
    }
    await expect(dugme).toHaveAttribute('aria-expanded', 'false')
    await expect(dugme).toHaveAttribute('aria-controls', 'tarihce-duraklari')
    for (let i = 0; i < DURAK_SAYISI; i++) await expect(duraklar.nth(i)).toBeVisible({ visible: i < 3 })

    await dugme.click()
    const acik = page.getByRole('button', { name: tr.risale.historyLess })
    await expect(acik).toHaveAttribute('aria-expanded', 'true')
    for (let i = 0; i < DURAK_SAYISI; i++) await expect(duraklar.nth(i)).toBeVisible()

    await acik.click()
    await expect(page.getByRole('button', { name: tr.risale.historyMore })).toHaveAttribute('aria-expanded', 'false')
    await expect(duraklar.nth(3)).toBeHidden()
  })

  test('risale: masaüstünde kartlar iki yana dağılır (çift kartlar aşağı kayık), son durak vurgulu', async ({ page }) => {
    test.skip(telefonMu(page), 'masaüstü yerleşimi')
    await ac(page, '/tr/risale-i-nur')
    const duraklar = page.locator('#tarihce-duraklari > li')
    const k0 = (await duraklar.nth(0).boundingBox())!
    const k1 = (await duraklar.nth(1).boundingBox())!
    const k2 = (await duraklar.nth(2).boundingBox())!
    expect(k1.x).toBeGreaterThan(k0.x + k0.width) // ikinci kart sağ sütunda
    expect(Math.abs(k2.x - k0.x)).toBeLessThanOrEqual(2) // üçüncü yine sol sütunda
    expect(k1.y - k0.y).toBeGreaterThan(80) // çiftler 100 px aşağı kayık
    const son = await duraklar.last().evaluate((e) => getComputedStyle(e, '::before').backgroundColor)
    const ilk = await duraklar.first().evaluate((e) => getComputedStyle(e, '::before').backgroundColor)
    expect(son).not.toBe(ilk)
  })

  test('risale: kaynak notu ve yıl/yer çipleri', async ({ page }) => {
    await ac(page, '/tr/risale-i-nur')
    await expect(page.locator('#tarihce')).toContainText('TDV İslâm Ansiklopedisi')
    const ilk = page.locator('#tarihce-duraklari > li').first()
    await expect(ilk).toContainText('1926')
    await expect(ilk.locator('svg use[href$="#i-pin"]')).toHaveCount(1)
    await expect(page.locator('#tarihce-duraklari > li').last().locator('svg use[href$="#i-globe"]')).toHaveCount(1)
    await expect(page.locator('#tarihce-duraklari > li').nth(6).locator('svg use[href$="#i-book"]')).toHaveCount(1)
  })
})

test.describe('risale · JavaScript kapalı (ilerleyici geliştirme)', () => {
  test.use({ javaScriptEnabled: false, viewport: { width: 390, height: 844 } })

  test('risale: telefonda bile bütün tarihçe durakları ve hayat çizelgesi görünür, düğmeler gizli', async ({ page }) => {
    await page.goto('/tr/risale-i-nur')
    const duraklar = page.locator('#tarihce-duraklari > li')
    await expect(duraklar).toHaveCount(DURAK_SAYISI)
    for (let i = 0; i < DURAK_SAYISI; i++) await expect(duraklar.nth(i)).toBeVisible()
    await expect(page.locator('#hayat-cizelgesi')).toBeVisible()
    await expect(page.locator('#hayat-cizelgesi li')).toHaveCount(OLAY_SAYISI)
    await expect(page.getByRole('button', { name: tr.risale.lifeTitle })).toBeHidden()
    await expect(page.getByRole('button', { name: tr.risale.historyMore })).toBeHidden()
    // Çizelgenin başlığını telefonda düğme taşır; düğme yokken eyebrow görünür.
    await expect(page.locator('#bediuzzaman').getByText(tr.risale.lifeEyebrow, { exact: true })).toBeVisible()
  })
})

test.describe('risale · eserler ve başlangıç', () => {
  test('risale: 9 eser kartı cilt kapağıyla, bağlantısız; sırası seed ile aynı', async ({ page }) => {
    await ac(page, '/tr/risale-i-nur')
    const kartlar = page.locator('#eserler article')
    await expect(kartlar).toHaveCount(ESERLER.length)
    for (const [sira, eser] of ESERLER.entries()) {
      await expect(kartlar.nth(sira).locator('h3')).toHaveText(eser.name.tr)
      await expect(kartlar.nth(sira).locator('.cilt b')).toHaveText(eser.name.tr)
      if (eser.description) await expect(kartlar.nth(sira).locator('p')).toHaveText(eser.description.tr)
    }
    await expect(page.locator('#eserler a')).toHaveCount(0)
    await expect(page.locator('#eserler .cilt[aria-hidden="true"]')).toHaveCount(ESERLER.length)
  })

  test('risale: eserler telefonda yatay kayar ve ipucu görünür, sayfada yatay taşma yok; masaüstünde ızgara', async ({ page }) => {
    await ac(page, '/tr/risale-i-nur')
    const kap = page.locator('#eserler [role="group"]')
    const ipucu = page.getByText(tr.risale.worksSwipe, { exact: true }).last()
    if (telefonMu(page)) {
      const o = await kap.evaluate((e) => ({ tasan: e.scrollWidth > e.clientWidth + 1, kaydirma: getComputedStyle(e).overflowX, snap: getComputedStyle(e).scrollSnapType }))
      expect(o.tasan).toBe(true)
      expect(o.kaydirma).toBe('auto')
      expect(o.snap).toContain('x')
      await expect(ipucu).toBeVisible()
      await expect(kap).toHaveAttribute('tabindex', '0')
    } else {
      await expect(ipucu).toBeHidden()
      const sutunlar = await kap.evaluate((e) => getComputedStyle(e).gridTemplateColumns.split(' ').length)
      expect(sutunlar).toBe(3)
    }
    const tasma = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)
    expect(tasma).toBeLessThanOrEqual(0)
  })

  test('risale: nereden başlamalı 5 kart; ilki büyük ve cilt kapaklı, kitle çipleri seed simgeleriyle, öneri kutusu', async ({ page }) => {
    await ac(page, '/tr/risale-i-nur')
    const kartlar = page.locator('#baslangic article')
    await expect(kartlar).toHaveCount(BASLANGICLAR.length)
    for (const [sira, eser] of BASLANGICLAR.entries()) await expect(kartlar.nth(sira).locator('h3')).toHaveText(eser.name.tr)
    await expect(kartlar.first().locator('.cilt-buyuk')).toHaveCount(1)
    await expect(page.locator('#baslangic .cilt')).toHaveCount(1)
    const simgeler = await kartlar.evaluateAll((l) => l.map((k) => k.querySelector('span.rounded-full svg use')?.getAttribute('href')?.split('#i-')[1]))
    expect(simgeler).toEqual(['lamp', 'grad', 'star', 'user', 'users'])
    // Öne çıkan kart masaüstünde diğerlerinden yüksek (iki satıra yayılır)
    if (!telefonMu(page) && (page.viewportSize()?.width ?? 0) > 1100) {
      const buyuk = (await kartlar.first().boundingBox())!
      const kucuk = (await kartlar.nth(1).boundingBox())!
      expect(buyuk.height).toBeGreaterThan(kucuk.height * 1.5)
    }

    const oneri = page.locator('#baslangic').getByText('Önerimiz:')
    await expect(oneri).toBeVisible()
    await expect(oneri).toHaveCSS('font-weight', '700')
    await expect(page.locator('#baslangic').getByRole('link', { name: tr.risale.startNearest })).toHaveAttribute('href', '/tr/medreseler')
  })

  test('risale: bir derse katılın 3 adım ve iki düğme; "Ders programı" bağlantısı telefonda gizli', async ({ page }) => {
    await ac(page, '/tr/risale-i-nur')
    const adimlar = page.locator('#dersler ol > li')
    await expect(adimlar).toHaveCount(veri.joinSteps.length)
    for (const [sira, n] of ['01', '02', '03'].entries()) await expect(adimlar.nth(sira)).toContainText(n)
    await expect(page.locator('#dersler').getByRole('link', { name: tr.risale.joinPrograms, exact: true }).last()).toHaveAttribute('href', '/tr/programlar')
    await expect(page.locator('#dersler').getByRole('link', { name: tr.risale.joinMadrasas })).toHaveAttribute('href', '/tr/medreseler')
    const ustBaglanti = page.locator('#dersler').getByRole('link', { name: tr.risale.joinSchedule, exact: true })
    if (telefonMu(page)) await expect(ustBaglanti).toBeHidden()
    else await expect(ustBaglanti).toBeVisible()
  })
})

test.describe('risale · sayfa içi gezinme', () => {
  test('risale: her bağlantı bölümü yapışkan çubuğun altına getirir, etkin öğe değişir', async ({ page }) => {
    await ac(page, '/tr/risale-i-nur')
    const gezinme = page.locator('main > nav')
    const adlar: Record<string, string> = {
      nedir: tr.risale.subnav.whatIs,
      bediuzzaman: tr.risale.subnav.author,
      tarihce: tr.risale.subnav.history,
      eserler: tr.risale.subnav.works,
      baslangic: tr.risale.subnav.start,
      dersler: tr.risale.subnav.lessons,
    }
    await expect(gezinme.locator('a')).toHaveCount(7) // 6 bölüm + Bir Derse Katılın (telefonda gizli ama DOM'da)
    await expect(gezinme.locator('[aria-current="true"]')).toHaveCount(1)
    await expect(gezinme.getByRole('link', { name: adlar.nedir, exact: true })).toHaveAttribute('aria-current', 'true')
    const eylem = gezinme.getByRole('link', { name: tr.risale.joinLesson, includeHidden: true })
    await expect(eylem).toHaveAttribute('href', '/tr/programlar')
    if (telefonMu(page)) await expect(eylem).toBeHidden()
    else await expect(eylem).toBeVisible()

    for (const id of ['bediuzzaman', 'tarihce', 'eserler', 'baslangic', 'dersler', 'nedir'] as const) {
      const baglanti = gezinme.getByRole('link', { name: adlar[id], exact: true })
      await baglanti.click()
      await expect(page).toHaveURL(new RegExp(`#${id}$`))
      await expect
        .poll(async () =>
          page.evaluate((kimlik) => {
            const cubuk = document.querySelector('main > nav')!.getBoundingClientRect()
            const bolum = document.getElementById(kimlik)!.getBoundingClientRect()
            const baslik = document.querySelector(`#${kimlik} h2`)!.getBoundingClientRect()
            return {
              bolumCubukAltinda: bolum.top >= cubuk.bottom - 1,
              baslikCubukAltinda: baslik.top >= cubuk.bottom - 1,
              baslikGorunur: baslik.bottom <= window.innerHeight && baslik.height > 0,
              yakin: bolum.top - cubuk.bottom <= 32,
            }
          }, id),
        )
        .toEqual({ bolumCubukAltinda: true, baslikCubukAltinda: true, baslikGorunur: true, yakin: true })
      await expect(baglanti).toHaveAttribute('aria-current', 'true')
      await expect(gezinme.locator('[aria-current="true"]')).toHaveCount(1)
    }
  })

  test('risale: "Nereden Başlamalı?" düğmesi başlangıç bölümüne götürür', async ({ page }) => {
    await ac(page, '/tr/risale-i-nur')
    await page.locator('main > section').first().getByRole('link', { name: tr.risale.whereToStart }).click()
    await expect(page).toHaveURL(/#baslangic$/)
    await expect(page.locator('#baslangic h2')).toBeInViewport()
  })
})

test.describe('risale · çeviri notu ve dil yedeği', () => {
  test('risale: /tr de çeviri notu yok', async ({ page }) => {
    await ac(page, '/tr/risale-i-nur')
    await expect(page.getByText(tr.common.untranslated)).toHaveCount(0)
    await expect(page.locator('#nedir [lang]')).toHaveCount(0)
  })

  test('risale: /en de çeviri notu tek, Türkçeye düşen içerik lang="tr"', async ({ page }) => {
    await ac(page, '/en/risale-i-nur')
    const notVar = veri.translationStatus.en !== 'tamam'
    await expect(page.getByText(en.common.untranslated)).toHaveCount(notVar ? 1 : 0)
    await expect(page.locator('h1')).toHaveText(en.risale.title)
    // Seed yalnızca Türkçe içerik taşır: durak başlıkları ve eser adları Türkçe işaretli gelir.
    await expect(page.locator('#tarihce-duraklari h3').first()).toHaveAttribute('lang', 'tr')
    await expect(page.locator('#eserler h3').first()).toHaveAttribute('lang', 'tr')
  })
})

test.describe('risale · arapça', () => {
  test('risale: /ar sağdan sola; çizelge çizgisi ve noktaları sağ kenarda, yıllar yalıtılmış', async ({ page }) => {
    await ac(page, '/ar/risale-i-nur')
    await expect(page.locator('html')).toHaveAttribute('dir', 'rtl')
    await expect(page.locator('html')).toHaveAttribute('lang', 'ar')
    await expect(page.locator('h1')).toHaveText(ar.risale.title)

    // Hayat çizelgesi telefonda kapalı gelir; ölçüm için açılır.
    if (telefonMu(page)) await page.getByRole('button', { name: ar.risale.lifeTitle }).click()
    const olcu = await page.evaluate(() => {
      const liste = document.querySelector('#hayat-cizelgesi')!
      const madde = liste.querySelector('li')!
      return {
        dolguSag: getComputedStyle(liste).paddingRight,
        dolguSol: getComputedStyle(liste).paddingLeft,
        cizgiSag: getComputedStyle(liste, '::before').right,
        nokta: getComputedStyle(madde, '::before').right,
      }
    })
    expect(olcu.dolguSag).toBe('34px')
    expect(olcu.dolguSol).toBe('0px')
    expect(parseFloat(olcu.cizgiSag)).toBeCloseTo(9, 0)
    expect(parseFloat(olcu.nokta)).toBeCloseTo(-30, 0)
    await expect(page.locator('#tarihce-duraklari bdi[dir="ltr"]').first()).toHaveText('1926')
  })

  test('risale: /ar de tarihçe bağlantı çizgileri kartın uç (merkeze bakan) kenarında; ilk kart sağ sütunda', async ({ page }) => {
    test.skip(telefonMu(page), 'masaüstü yerleşimi')
    await ac(page, '/ar/risale-i-nur')
    const duraklar = page.locator('#tarihce-duraklari > li')
    const k0 = (await duraklar.nth(0).boundingBox())!
    const k1 = (await duraklar.nth(1).boundingBox())!
    expect(k0.x).toBeGreaterThan(k1.x) // RTL: ilk kart sağda
    // Tek sıradaki (1.) kartın düğümü merkeze bakan sol kenarda (negatif sol), 2. kartın düğümü sağ kenarda
    const sol = await duraklar.nth(0).evaluate((e) => getComputedStyle(e, '::before').left)
    const sag = await duraklar.nth(1).evaluate((e) => getComputedStyle(e, '::before').right)
    expect(parseFloat(sol)).toBeLessThan(-30)
    expect(parseFloat(sag)).toBeLessThan(-30)
  })

  test('risale: /ar de oklar aynalanır; Türkçeye düşen eser adları lang="tr" dir="ltr"; yatay taşma yok', async ({ page }) => {
    await ac(page, '/ar/risale-i-nur')
    const ok = page.locator('#dersler svg:has(use[href$="#i-arrow"])').first()
    expect(parseFloat(await ok.evaluate((e) => getComputedStyle(e).scale))).toBeLessThan(0)
    const baslik = page.locator('#eserler h3').first()
    await expect(baslik).toHaveAttribute('lang', 'tr')
    await expect(baslik).toHaveAttribute('dir', 'ltr')
    const tasma = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)
    expect(tasma).toBeLessThanOrEqual(0)
  })
})

test.describe('risale · taşma ve gizlilik', () => {
  for (const dil of ['tr', 'en', 'ku', 'zza'] as const) {
    test(`risale: /${dil} de yatay taşma yok`, async ({ page }) => {
      await ac(page, `/${dil}/risale-i-nur`)
      const tasma = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)
      expect(tasma).toBeLessThanOrEqual(0)
    })
  }

  test('risale: HTML, gömülü RSC akışı ve RSC yanıtında koordinat anahtarı yok', async ({ request }) => {
    // HTML'e gömülü RSC akışında tırnaklar kaçışlıdır (\"lat\"); düz RSC yanıtında kaçışsızdır. İkisi de yakalanır.
    const yasak = /\?"(lat|lng|latitude|longitude|location|coordinates)\?"/
    for (const adres of ['/tr/risale-i-nur', '/en/risale-i-nur', '/ar/risale-i-nur']) {
      const html = await (await request.get(adres)).text()
      expect(html, `${adres} (HTML)`).not.toMatch(yasak)
      const rsc = await (await request.get(adres, { headers: { RSC: '1', Accept: 'text/x-component' } })).text()
      expect(rsc, `${adres} (RSC)`).not.toMatch(yasak)
    }
  })
})
