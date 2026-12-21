import { expect, test, type Page } from '@playwright/test'
import ar from '../../src/messages/ar.json' with { type: 'json' }
import en from '../../src/messages/en.json' with { type: 'json' }
import tr from '../../src/messages/tr.json' with { type: 'json' }
import medreseler from '../../seed/medreseler.json' with { type: 'json' }
import vakfimiz from '../../seed/vakfimiz-sayfasi.json' with { type: 'json' }

// Vakfımız (docs/04-sayfalar/02-vakfimiz.md). Başlıklar "vakfimiz" içerir (`pnpm test:e2e --grep vakfimiz`). Sunucu: `pnpm start:test`
// (VISUAL_TEST=1, sabit an, görsel test verisi). Yalnızca salt okunur testler: veriyi değiştiren senaryolar (üye ekleme/sıralama, zorlama) bu dosyada yok.
const SABIT_AN = new Date('2026-10-27T16:28:00+03:00')

// Seed'de yalnızca Türkçe metin ve Türkçe çeviri durumu var; İngilizce/Arapça için beklenti buradan çıkar (varsayılmaz).
const seed = vakfimiz.veri as unknown as {
  historyMarkdown: Record<string, string | undefined>
  translationStatus: Record<string, string | undefined>
}

// Sayfa açılır ve sayfa içi gezinme bağlanana (hidrasyon) kadar beklenir: bağlanmadan etkin öğe güncellenmez.
async function ac(page: Page, adres: string) {
  await page.clock.setFixedTime(SABIT_AN)
  await page.goto(adres)
  await page.waitForFunction(() => {
    const oge = document.querySelector('main > nav a')
    return oge !== null && Object.keys(oge).some((k) => k.startsWith('__reactProps'))
  })
}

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

const BOLUM_KIMLIKLERI = ['tarihce', 'amac', 'neler', 'yonetim'] as const

const HIZMETLER = [
  { baslik: 'Risale-i Nur Dersleri', baglanti: 'Ders programı', href: '/tr/programlar' },
  { baslik: "Kur'an-ı Kerim Eğitimi", baglanti: 'Kayıt ve iletişim', href: '/tr/kayit-ve-iletisim?program=kuran#kayit' },
  { baslik: 'Medreseler', baglanti: 'Medreselerimiz', href: '/tr/medreseler' },
  { baslik: 'Gençlik ve Öğrenci', baglanti: 'Programlara başvur', href: '/tr/kayit-ve-iletisim?program=universite#kayit' },
  { baslik: 'Kültür ve Sohbet', baglanti: 'Etkinlikler', href: '/tr/duyurular?kategori=etkinlik' },
  { baslik: 'Yaz ve Yarıyıl Programları', baglanti: 'Dönemlik programlar', href: '/tr/programlar?donem=donemlik' },
] as const

const GOREVLER = ['Yönetim Kurulu Başkanı', 'Başkan Yardımcısı', 'Genel Sekreter', 'Sayman', 'Üye'] as const

test.describe('vakfimiz · yapı', () => {
  test('vakfimiz: tek h1, bölüm sırası ve sayfa yolu', async ({ page }) => {
    await ac(page, '/tr/vakfimiz')
    await expect(page.locator('h1')).toHaveCount(1)
    await expect(page.locator('h1')).toHaveText(tr.about.title)
    await expect(page.locator('main')).not.toContainText(/undefined|NaN|\[object/)

    // phero (kimliksiz, h1 içerir) → subnav → tarihçe → amaç → neler → yönetim
    const sira = await page
      .locator('main > section, main > nav')
      .evaluateAll((l) => l.map((e) => `${e.tagName.toLowerCase()}#${e.id}${e.querySelector('h1') ? '+h1' : ''}`))
    expect(sira).toEqual(['section#+h1', 'nav#', 'section#tarihce', 'section#amac', 'section#neler', 'section#yonetim'])

    const yol = page.getByRole('navigation', { name: tr.nav.breadcrumb })
    await expect(yol.getByRole('link', { name: tr.nav.home })).toHaveAttribute('href', '/tr')
    await expect(yol.locator('[aria-current="page"]')).toHaveText(tr.about.title)
  })

  test('vakfimiz: zemin ritmi açık-koyu-açık-koyu', async ({ page }) => {
    await ac(page, '/tr/vakfimiz')
    const renkler = await page.evaluate((kimlikler) => {
      const al = (e: Element) => getComputedStyle(e).backgroundColor
      return {
        html: al(document.documentElement),
        bolumler: kimlikler.map((k) => al(document.getElementById(k)!)),
      }
    }, [...BOLUM_KIMLIKLERI])
    const [tarihce, amac, neler, yonetim] = renkler.bolumler as [string, string, string, string]

    // Açıklar birbirinin aynı, koyular birbirinin aynı; açık olan koyudan belirgin parlak.
    expect(neler).toBe(tarihce)
    expect(yonetim).toBe(amac)
    expect(amac).not.toBe(tarihce)
    expect(parlaklik(tarihce)).toBeGreaterThan(parlaklik(amac) + 0.3)
    // Koyu bölüm zemini sayfa zeminiyle (html, night belirteci) aynı; açık bölüm değil.
    expect(amac).toBe(renkler.html)
    expect(tarihce).not.toBe(renkler.html)
  })

  test('vakfimiz: yönetim kurulu 5 üye görev sırasıyla, fotoğrafsız üyede kullanıcı simgesi', async ({ page }) => {
    await ac(page, '/tr/vakfimiz')
    const uyeler = page.locator('#yonetim article')
    await expect(uyeler).toHaveCount(5)
    for (const [sira, gorev] of GOREVLER.entries()) {
      const uye = uyeler.nth(sira)
      await expect(uye.locator(':scope > span').last()).toHaveText(gorev)
      // Ad boş değil (panelden gelir; yer tutucu değeri kodda aranmaz)
      await expect(uye.locator('b')).not.toBeEmpty()
      // Fotoğraf varsa yuvarlak fotoğraf, yoksa kullanıcı simgesi: ikisi birden olmaz
      const fotograf = await uye.locator('img').count()
      const simge = await uye.locator('svg use[href$="#i-user"]').count()
      expect(fotograf + simge, `${gorev}: fotoğraf ya da simge`).toBe(1)
    }
    // Seed'deki üyelerin hepsi fotoğrafsız
    await expect(page.locator('#yonetim article svg use[href$="#i-user"]')).toHaveCount(5)
  })

  test('vakfimiz: kilometre taşları 5 madde, sonuncusunun yılı BUGÜN', async ({ page }) => {
    await ac(page, '/tr/vakfimiz')
    await expect(page.locator('#tarihce')).toContainText(tr.about.milestones)
    const maddeler = page.locator('#tarihce ol > li')
    await expect(maddeler).toHaveCount(5)
    await expect(maddeler.last().locator('b')).toHaveText('BUGÜN')
    // Öncekilerin yılı BUGÜN değil
    for (let i = 0; i < 4; i++) await expect(maddeler.nth(i).locator('b')).not.toHaveText('BUGÜN')
    // Her maddenin metni dolu
    for (let i = 0; i < 5; i++) await expect(maddeler.nth(i).locator('span').last()).not.toBeEmpty()
  })

  test('vakfimiz: dört amaç kartı seed simgeleriyle', async ({ page }) => {
    await ac(page, '/tr/vakfimiz')
    const kartlar = page.locator('#amac article')
    await expect(kartlar).toHaveCount(4)
    for (const [sira, simge] of ['book', 'lamp', 'mosque', 'users'].entries()) {
      await expect(kartlar.nth(sira).locator(`svg use[href$="#i-${simge}"]`)).toHaveCount(1)
    }
    await expect(kartlar.nth(0).locator('h3')).toHaveText('İman ve ilim')
    await expect(kartlar.nth(3).locator('h3')).toHaveText('Kardeşlik')
  })
})

test.describe('vakfimiz · hizmet kartları ve katılım çağrısı', () => {
  test('vakfimiz: 6 hizmet kartı, başlık, bağlantı yazısı ve adres', async ({ page }) => {
    await ac(page, '/tr/vakfimiz')
    const kartlar = page.locator('#neler a:has(h3)')
    await expect(kartlar).toHaveCount(6)
    for (const [sira, h] of HIZMETLER.entries()) {
      const kart = kartlar.nth(sira)
      await expect(kart.locator('h3')).toHaveText(h.baslik)
      await expect(kart).toContainText(h.baglanti)
      await expect(kart).toHaveAttribute('href', h.href)
    }
  })

  test('vakfimiz: kart yerleşimi (masaüstünde görsel üstte 190 px, telefonda solda 112 px)', async ({ page }, testInfo) => {
    await ac(page, '/tr/vakfimiz')
    const kart = page.locator('#neler a:has(h3)').first()
    await kart.scrollIntoViewIfNeeded()
    const kutu = (await kart.boundingBox())!
    const gorsel = (await kart.locator(':scope > div').first().boundingBox())!
    const icerik = (await kart.locator(':scope > div').last().boundingBox())!
    if (testInfo.project.name === 'telefon') {
      expect(gorsel.width).toBeGreaterThanOrEqual(111)
      expect(gorsel.width).toBeLessThanOrEqual(113)
      expect(gorsel.x - kutu.x).toBeLessThanOrEqual(2) // başlangıç kenarında (tr: solda)
      expect(icerik.x).toBeGreaterThanOrEqual(gorsel.x + gorsel.width - 1) // metin görselin yanında
      expect(Math.abs(icerik.y - gorsel.y)).toBeLessThanOrEqual(2) // aynı satırda
    } else {
      expect(gorsel.height).toBeGreaterThanOrEqual(189)
      expect(gorsel.height).toBeLessThanOrEqual(191)
      expect(gorsel.width).toBeGreaterThan(200)
      expect(icerik.y).toBeGreaterThanOrEqual(gorsel.y + gorsel.height - 1) // metin görselin altında
    }
  })

  test('vakfimiz: katılım çağrısı iki düğmeyle', async ({ page }) => {
    await ac(page, '/tr/vakfimiz')
    const bolum = page.locator('#yonetim')
    await expect(bolum.getByRole('heading', { name: tr.about.ctaTitle })).toBeVisible()
    await expect(bolum.getByText(tr.about.ctaText)).toBeVisible()
    await expect(bolum.getByRole('link', { name: tr.about.ctaPrograms })).toHaveAttribute('href', '/tr/programlar')
    await expect(bolum.getByRole('link', { name: tr.about.ctaContact })).toHaveAttribute('href', '/tr/kayit-ve-iletisim#iletisim')
  })

  test('vakfimiz: sayfa içi gezinmedeki "Bize Ulaşın" masaüstünde görünür, telefonda gizli', async ({ page }, testInfo) => {
    await ac(page, '/tr/vakfimiz')
    const dugme = page.locator('main > nav').getByRole('link', { name: tr.about.subnav.contact, includeHidden: true })
    await expect(dugme).toHaveAttribute('href', '/tr/kayit-ve-iletisim#iletisim')
    if (testInfo.project.name === 'telefon') await expect(dugme).toBeHidden()
    else await expect(dugme).toBeVisible()
  })
})

test.describe('vakfimiz · sayfa içi gezinme', () => {
  test('vakfimiz: her bağlantı bölüm başlığını yapışkan çubuğun altında görünür alana getirir, etkin öğe değişir', async ({ page }) => {
    await ac(page, '/tr/vakfimiz')
    const gezinme = page.locator('main > nav')
    const adlar: Record<(typeof BOLUM_KIMLIKLERI)[number], string> = {
      tarihce: tr.about.subnav.history,
      amac: tr.about.subnav.aims,
      neler: tr.about.subnav.services,
      yonetim: tr.about.subnav.board,
    }
    await expect(gezinme.locator('a')).toHaveCount(5) // 4 bölüm + Bize Ulaşın (telefonda gizli ama DOM'da)
    // Açılışta ilk bölüm etkin ve tek
    await expect(gezinme.locator('[aria-current="true"]')).toHaveCount(1)
    await expect(gezinme.getByRole('link', { name: adlar.tarihce, exact: true })).toHaveAttribute('aria-current', 'true')

    // Önce aşağıdakilere, sonra başa dönerek: etkin öğe her seferinde değişir
    for (const id of ['amac', 'neler', 'yonetim', 'tarihce'] as const) {
      const baglanti = gezinme.getByRole('link', { name: adlar[id], exact: true })
      await baglanti.click()
      await expect(page).toHaveURL(new RegExp(`#${id}$`))

      await expect
        .poll(
          async () =>
            page.evaluate((kimlik) => {
              const cubuk = document.querySelector('main > nav')!.getBoundingClientRect()
              const bolum = document.getElementById(kimlik)!.getBoundingClientRect()
              const baslik = document.querySelector(`#${kimlik} h2`)!.getBoundingClientRect()
              return {
                // Bölüm üst kenarı çubuğun alt kenarından küçük olmamalı (1 px yuvarlama payı)
                bolumCubukAltinda: bolum.top >= cubuk.bottom - 1,
                baslikCubukAltinda: baslik.top >= cubuk.bottom - 1,
                baslikGorunur: baslik.bottom <= window.innerHeight && baslik.height > 0,
                // Çubuğun hemen altına inmiş (kaydırma yetersiz kalmamış)
                yakin: bolum.top - cubuk.bottom <= 32,
                cubukUstte: cubuk.top >= -1 && cubuk.top <= 61,
              }
            }, id),
          { message: `#${id} çubuğun altında görünmeli` },
        )
        .toEqual({ bolumCubukAltinda: true, baslikCubukAltinda: true, baslikGorunur: true, yakin: true, cubukUstte: true })

      await expect(baglanti).toHaveAttribute('aria-current', 'true')
      await expect(gezinme.locator('[aria-current="true"]')).toHaveCount(1)
    }
  })
})

test.describe('vakfimiz · çeviri notu ve dil yedeği', () => {
  test('vakfimiz: /tr de çeviri notu yok, tarihçe gövdesi dil işaretsiz', async ({ page }) => {
    await ac(page, '/tr/vakfimiz')
    await expect(page.locator('#tarihce')).not.toContainText(tr.common.untranslated)
    await expect(page.getByText(tr.common.untranslated)).toHaveCount(0)
    await expect(page.locator('#tarihce [lang]')).toHaveCount(0)
    await expect(page.locator('#tarihce p', { hasText: /\S/ }).first()).toBeVisible()
  })

  test('vakfimiz: /en de çeviri notu gövdenin başında, Türkçeye düşen gövde lang="tr"', async ({ page }) => {
    await ac(page, '/en/vakfimiz')
    const notVar = seed.translationStatus.en !== 'tamam'
    const govdeTurkce = !seed.historyMarkdown.en
    const not = page.locator('#tarihce').getByText(en.common.untranslated)
    if (!notVar) {
      await expect(not).toHaveCount(0)
      return
    }
    await expect(not).toHaveCount(1)
    await expect(not).toBeVisible()
    // Not gövdeden önce gelir: kardeşi olan gövde kutusu notun altında
    const govde = page.locator('#tarihce div.mt-6 > div').last()
    const notKutusu = (await not.boundingBox())!
    const govdeKutusu = (await govde.boundingBox())!
    expect(notKutusu.y + notKutusu.height).toBeLessThanOrEqual(govdeKutusu.y + 1)
    if (govdeTurkce) {
      await expect(govde).toHaveAttribute('lang', 'tr')
      await expect(govde.locator('p')).toHaveCount(3)
    }
    // Üç paragraflı gövdede çeviri notu tek: ana başlık ve kartlar için ayrı not çıkmaz
    await expect(page.getByText(en.common.untranslated)).toHaveCount(1)
  })
})

test.describe('vakfimiz · arapça', () => {
  test('vakfimiz: /ar sağdan sola, kilometre taşı çizgisi ve noktaları başlangıç (sağ) kenarında', async ({ page }) => {
    await ac(page, '/ar/vakfimiz')
    await expect(page.locator('html')).toHaveAttribute('dir', 'rtl')
    await expect(page.locator('html')).toHaveAttribute('lang', 'ar')
    await expect(page.locator('h1')).toHaveText(ar.about.title)

    const olcu = await page.evaluate(() => {
      const liste = document.querySelector('#tarihce ol')!
      const madde = liste.querySelector('li')!
      const cizgi = getComputedStyle(liste, '::before')
      const nokta = getComputedStyle(madde, '::before')
      const stil = getComputedStyle(liste)
      return {
        dolguSag: stil.paddingRight,
        dolguSol: stil.paddingLeft,
        cizgiSag: cizgi.right,
        nokta: nokta.right,
        noktaSol: nokta.left,
        yazi: getComputedStyle(madde).textAlign,
      }
    })
    // Liste soldaki değil sağdaki kenardan içeri alınır; çizgi sağ kenara 9 px, nokta sağ taşmada -30 px
    expect(olcu.dolguSag).toBe('34px')
    expect(olcu.dolguSol).toBe('0px')
    expect(parseFloat(olcu.cizgiSag)).toBeCloseTo(9, 0)
    expect(parseFloat(olcu.nokta)).toBeCloseTo(-30, 0)
    expect(parseFloat(olcu.noktaSol)).toBeGreaterThan(0)
    expect(['start', 'right']).toContain(olcu.yazi)
  })

  test('vakfimiz: /ar de kart okları aynalanır, /tr de aynalanmaz', async ({ page }) => {
    await ac(page, '/tr/vakfimiz')
    const trOlcek = await page.locator('#neler a:has(h3) svg:has(use[href$="#i-arrow"])').first().evaluate((e) => getComputedStyle(e).scale)
    expect(trOlcek === 'none' || parseFloat(trOlcek) > 0).toBe(true)

    await ac(page, '/ar/vakfimiz')
    const oklar = page.locator('#neler a:has(h3) svg:has(use[href$="#i-arrow"])')
    await expect(oklar).toHaveCount(6)
    for (let i = 0; i < 6; i++) {
      const olcek = await oklar.nth(i).evaluate((e) => getComputedStyle(e).scale)
      expect(parseFloat(olcek), `ok ${i}: scale=${olcek}`).toBeLessThan(0)
    }
  })

  test('vakfimiz: /ar de Türkçeye düşen gövde lang="tr" dir="ltr", çeviri notu Arapça', async ({ page }) => {
    await ac(page, '/ar/vakfimiz')
    const notVar = seed.translationStatus.ar !== 'tamam'
    const not = page.locator('#tarihce').getByText(ar.common.untranslated)
    await expect(not).toHaveCount(notVar ? 1 : 0)
    if (!seed.historyMarkdown.ar) {
      const govde = page.locator('#tarihce div[lang="tr"]')
      await expect(govde).toHaveCount(1)
      await expect(govde).toHaveAttribute('dir', 'ltr')
    }
  })

  test('vakfimiz: /ar de yatay taşma yok', async ({ page }) => {
    await ac(page, '/ar/vakfimiz')
    const tasma = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)
    expect(tasma).toBeLessThanOrEqual(0)
  })
})

test.describe('vakfimiz · telefon', () => {
  test.beforeEach(({}, testInfo) => {
    test.skip(testInfo.project.name !== 'telefon', 'yalnızca telefon')
  })

  test('vakfimiz: 390 px yatay taşma yok (tr ve en)', async ({ page }) => {
    for (const adres of ['/tr/vakfimiz', '/en/vakfimiz']) {
      await ac(page, adres)
      const olcu = await page.evaluate(() => ({
        sayfa: document.documentElement.scrollWidth,
        gorunur: document.documentElement.clientWidth,
      }))
      expect(olcu.gorunur, adres).toBe(390)
      expect(olcu.sayfa, `${adres} scrollWidth`).toBeLessThanOrEqual(olcu.gorunur)
    }
  })

  test('vakfimiz: sayfa içi gezinme yatay kaydırılabilir, Bize Ulaşın gizli, üst çubuğun altında yapışır', async ({ page }) => {
    await ac(page, '/tr/vakfimiz')
    const gezinme = page.locator('main > nav')
    await expect(gezinme.getByRole('link', { name: tr.about.subnav.contact })).toBeHidden()
    await page.evaluate(() => window.scrollTo(0, document.getElementById('amac')!.offsetTop + 200))
    await expect
      .poll(async () => (await gezinme.boundingBox())!.y)
      .toBeGreaterThanOrEqual(59) // üst çubuk 60 px
    const y = (await gezinme.boundingBox())!.y
    expect(y).toBeLessThanOrEqual(61)
  })
})

test.describe('vakfimiz · konum gizliliği', () => {
  test('vakfimiz: HTML içinde medrese koordinatı yok', async ({ request }) => {
    const koordinatlar: number[] = []
    for (const kayit of medreseler.kayitlar as { location?: { lat: number; lng: number } }[]) {
      if (kayit.location) koordinatlar.push(kayit.location.lat, kayit.location.lng)
    }
    expect(koordinatlar.length).toBeGreaterThan(0)
    for (const yol of ['/tr/vakfimiz', '/ar/vakfimiz']) {
      const yanit = await request.get(yol)
      expect(yanit.status(), yol).toBe(200)
      const govde = await yanit.text()
      for (const sayi of koordinatlar) {
        for (const ondalik of [5, 4, 3]) {
          expect(govde, `${yol} içinde ${sayi.toFixed(ondalik)}`).not.toContain(sayi.toFixed(ondalik))
        }
      }
    }
  })
})
