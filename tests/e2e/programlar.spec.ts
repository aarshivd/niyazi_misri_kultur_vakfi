import { expect, test, type Locator, type Page } from '@playwright/test'
import ar from '../../src/messages/ar.json' with { type: 'json' }
import en from '../../src/messages/en.json' with { type: 'json' }
import ku from '../../src/messages/ku.json' with { type: 'json' }
import tr from '../../src/messages/tr.json' with { type: 'json' }
import zza from '../../src/messages/zza.json' with { type: 'json' }
import medreseler from '../../seed/medreseler.json' with { type: 'json' }

// Programlar sayfası, ders paneli ve takvim uç noktaları (docs/04-sayfalar/04-programlar.md). Başlıklar "programlar" ile başlar
// (`pnpm test:e2e --grep programlar`). Sunucu: `pnpm start:test` (VISUAL_TEST=1, sabit an 27.10.2026 16.28, görsel test verisi).
// Yalnızca salt okunur testler: veritabanı değiştirilmez.
const SABIT_AN = new Date('2026-10-27T16:28:00+03:00')

const SAYFA = '/tr/programlar'
const ISLER = {
  iman: { slug: 'risale-i-nurda-iman-ve-ahlak', baslik: "Risale-i Nur'da İman ve Ahlak" },
  hekimhan: { slug: 'hekimhan-mahalle-dersi', baslik: 'Hekimhan Mahalle Dersi' },
}

// Sayfa açılır ve filtre çubuğu bağlanana kadar beklenir. Suspense yedeği (ISR HTML'i) de bağlandığı için kesin sinyal değildir:
// etkileşim adımları `tikla` ile yeniden denenir.
async function ac(page: Page, adres: string) {
  await page.clock.setFixedTime(SABIT_AN)
  const yanit = await page.goto(adres)
  await page.waitForFunction(() => {
    const oge = document.querySelector('main select')
    return oge !== null && Object.keys(oge).some((k) => k.startsWith('__reactProps'))
  })
  return yanit
}

const telefonMu = (page: Page) => (page.viewportSize()?.width ?? 1440) <= 700

/** İstemci bağlanmadan yapılan tıklama kaybolabilir: tıkla + sonucu bekle, olmazsa yeniden dene. */
async function tikla(dugme: Locator, sonuc: () => Promise<void>) {
  await expect(async () => {
    await dugme.click({ timeout: 2_000 })
    await sonuc()
  }).toPass({ timeout: 15_000, intervals: [250, 500, 1_000] })
}

const KISA = { timeout: 1_500 }

// Filtre çubuğu
const donemSecimi = (page: Page, ad: string) => page.getByRole('radiogroup', { name: tr.periods.groupLabel }).getByRole('radio', { name: ad })
const gorunumSecimi = (page: Page, ad: string) => page.getByRole('radiogroup', { name: tr.programs.viewLabel }).getByRole('radio', { name: ad })
const turCipi = (page: Page, ad: string) => page.getByRole('group', { name: tr.home.lessons.typeLabel }).getByRole('button', { name: ad, exact: true })
const ilceSecimi = (page: Page) => page.getByRole('combobox', { name: tr.districts.select })
const gunCipi = (page: Page, ad: string) => page.getByRole('group', { name: tr.programs.dayLabel }).getByRole('button', { name: ad, exact: true })

// Masaüstü takvimi: gün sütunu (başlıktaki <time datetime>'in iki üstü) ve bütün takvim kabı
const kolon = (page: Page, gun: string) => page.locator(`main time[datetime="${gun}"]`).locator('xpath=../..')
const takvimKabi = (page: Page) => page.locator('main [data-bugun]').locator('xpath=..')
// Çizilen ders düğmeleri: masaüstünde takvim, telefonda ajanda (çipler `aria-pressed` taşır, dersler taşımaz)
const gorunenAlan = (page: Page) => (telefonMu(page) ? page.getByRole('group', { name: tr.programs.dayLabel }).locator('xpath=..') : takvimKabi(page))
const dersDugmeleri = (page: Page) => gorunenAlan(page).locator('button:not([aria-pressed])')
const dersDugmesi = (page: Page, baslik: string | RegExp) => dersDugmeleri(page).filter({ hasText: baslik })

const panel = (page: Page) => page.getByRole('dialog')
const panelSatiri = (page: Page, etiket: string) => panel(page).getByRole('listitem').filter({ has: page.getByText(etiket, { exact: true }) })

const gecmisUzunlugu = (page: Page) => page.evaluate(() => window.history.length)
const tasma = (page: Page) => page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth)

// Haftanın 9 oturumu, sıralı (tarih → saat → başlık); Hekimhan dersi 29 Ekim yerine 30 Ekim cuma.
const HAFTA_OTURUMLARI = [
  { gun: '2026-10-26', slug: 'mahalle-dersi-lemalar-merkez', baslik: "Mahalle Dersi: Lem'alar'dan Okumalar" },
  { gun: '2026-10-27', slug: 'risale-i-nurda-iman-ve-ahlak', baslik: "Risale-i Nur'da İman ve Ahlak" },
  { gun: '2026-10-28', slug: 'mahalle-dersi-sozler-yesilyurt', baslik: "Mahalle Dersi: Sözler'den Okumalar" },
  { gun: '2026-10-30', slug: 'genclik-bulusmasi-kitap-okuma-halkasi', baslik: 'Gençlik Buluşması: Kitap Okuma Halkası' },
  { gun: '2026-10-30', slug: 'hekimhan-mahalle-dersi', baslik: 'Hekimhan Mahalle Dersi' },
  { gun: '2026-10-31', slug: 'kuran-i-kerim-tecvid-grubu', baslik: "Kur'an-ı Kerim: Tecvid Grubu" },
  { gun: '2026-10-31', slug: 'akcadag-koy-dersi', baslik: 'Akçadağ Köy Dersi' },
  { gun: '2026-11-01', slug: 'universiteliler-sabah-sohbeti', baslik: 'Üniversiteliler Sabah Sohbeti' },
  { gun: '2026-11-01', slug: 'darende-umumi-dersi', baslik: 'Darende Umumi Dersi' },
]
const HAFTA_GUNLERI = [
  ['2026-10-26', 'pzt'],
  ['2026-10-27', 'sal'],
  ['2026-10-28', 'car'],
  ['2026-10-29', 'per'],
  ['2026-10-30', 'cum'],
  ['2026-10-31', 'cmt'],
  ['2026-11-01', 'paz'],
] as const
const GUN_ADLARI = tr.days.long
const GUN_KISA = tr.days.short

// ---------------------------------------------------------------------------------------------------------------------------------
test.describe('programlar · yapı', () => {
  test('programlar: tek h1, ekmek kırıntısı, filtre çubuğu ve bilgi satırı', async ({ page }) => {
    await ac(page, SAYFA)
    await expect(page.locator('h1')).toHaveCount(1)
    await expect(page.locator('h1')).toHaveText(tr.programs.title)
    await expect(page.locator('main')).not.toContainText(/undefined|NaN|\[object/)

    const yol = page.getByRole('navigation', { name: tr.nav.breadcrumb })
    await expect(yol.getByRole('link', { name: tr.nav.home })).toHaveAttribute('href', '/tr')
    await expect(yol.locator('[aria-current="page"]')).toHaveText(tr.programs.title)

    // Dönem: Haftalık · Aylık · Dönemlik (öntanımlı haftalık)
    await expect(donemSecimi(page, tr.periods.haftalik)).toHaveAttribute('aria-checked', 'true')
    await expect(donemSecimi(page, tr.periods.aylik)).toHaveAttribute('aria-checked', 'false')
    await expect(donemSecimi(page, tr.periods.donemlik)).toHaveAttribute('aria-checked', 'false')
    // Tür çipleri: Tümü seçili
    const turler = page.getByRole('group', { name: tr.home.lessons.typeLabel }).getByRole('button')
    await expect(turler).toHaveText([
      tr.lessonTypes.filter.tumu,
      tr.lessonTypes.filter.umumi,
      tr.lessonTypes.filter.mahalle,
      tr.lessonTypes.filter.genclik,
      tr.lessonTypes.filter.kuran,
    ])
    await expect(turCipi(page, tr.lessonTypes.filter.tumu)).toHaveAttribute('aria-pressed', 'true')
    // İlçe: "Tüm ilçeler" + 13 ilçe
    await expect(ilceSecimi(page)).toHaveValue('tumu')
    await expect(ilceSecimi(page).locator('option')).toHaveCount(14)

    // Bilgi satırı
    await expect(page.locator('main')).toContainText(/26 Ekim\s*[–-]\s*1 Kasım 2026 haftası · Malatya geneli/)
  })

  test('programlar: Takvim · Liste anahtarı yalnızca masaüstünde ve haftalıkta', async ({ page }) => {
    await ac(page, SAYFA)
    const grup = page.getByRole('radiogroup', { name: tr.programs.viewLabel })
    if (telefonMu(page)) {
      await expect(grup).toBeHidden()
    } else {
      await expect(grup).toBeVisible()
      await expect(gorunumSecimi(page, tr.programs.viewCalendar)).toHaveAttribute('aria-checked', 'true')
      await expect(gorunumSecimi(page, tr.programs.viewList)).toHaveAttribute('aria-checked', 'false')
    }
    for (const donem of ['aylik', 'donemlik']) {
      await ac(page, `${SAYFA}?donem=${donem}`)
      await expect(donemSecimi(page, donem === 'aylik' ? tr.periods.aylik : tr.periods.donemlik)).toHaveAttribute('aria-checked', 'true')
      await expect(grup).toHaveCount(0)
    }
  })
})

// ---------------------------------------------------------------------------------------------------------------------------------
test.describe('programlar · haftalık takvim (masaüstü)', () => {
  test.beforeEach(({ page }) => {
    test.skip(telefonMu(page), 'masaüstü yerleşimi')
  })

  test('programlar: 7 gün sütunu Pazartesi 26 Ekim … Pazar 1 Kasım, bugün (Salı) vurgulu', async ({ page }) => {
    await ac(page, SAYFA)
    const sutunlar = takvimKabi(page).locator(':scope > div')
    await expect(sutunlar).toHaveCount(7)
    for (const [i, [gun, anahtar]] of HAFTA_GUNLERI.entries()) {
      const sutun = sutunlar.nth(i)
      await expect(sutun.locator(`time[datetime="${gun}"]`)).toBeVisible()
      await expect(sutun.locator('b').first()).toHaveText(GUN_ADLARI[anahtar])
    }
    await expect(sutunlar.nth(0).locator('time')).toHaveText('26 Ekim')
    await expect(sutunlar.nth(6).locator('time')).toHaveText('1 Kasım')

    // Bugün: yalnızca 27 Ekim salı sütunu işaretli ve arka planı ötekilerden farklı
    await expect(page.locator('[data-bugun]')).toHaveCount(1)
    await expect(kolon(page, '2026-10-27')).toHaveAttribute('data-bugun', 'true')
    const arkaplan = (sutun: Locator) => sutun.evaluate((e) => getComputedStyle(e).backgroundColor)
    expect(await arkaplan(kolon(page, '2026-10-27'))).not.toBe(await arkaplan(kolon(page, '2026-10-28')))
  })

  test('programlar: derslerin günleri; Hekimhan dersi perşembede değil, cuma 19.30 (ikinci sırada)', async ({ page }) => {
    await ac(page, SAYFA)
    for (const o of HAFTA_OTURUMLARI) {
      await expect(kolon(page, o.gun).getByRole('button').filter({ hasText: o.baslik }), `${o.baslik} ${o.gun}`).toHaveCount(1)
    }
    const kartlar = kolon(page, '2026-10-30').getByRole('button')
    await expect(kartlar).toHaveCount(2)
    await expect(kartlar.nth(0)).toContainText('Gençlik Buluşması') // aynı saat: başlığa göre sıra
    await expect(kartlar.nth(1)).toContainText(ISLER.hekimhan.baslik)
    await expect(kartlar.nth(1)).toContainText('19.30')
    await expect(kolon(page, '2026-10-29').getByRole('button')).toHaveCount(0)
    await expect(takvimKabi(page).getByRole('button')).toHaveCount(HAFTA_OTURUMLARI.length)
  })

  test('programlar: 29 Ekim gün notu ve "Bu gün için ders yok"; "29 Ekim yerine" takvimde yok, iptal yok', async ({ page }) => {
    await ac(page, SAYFA)
    const persembe = kolon(page, '2026-10-29')
    const baslik = persembe.getByText('Cumhuriyet Bayramı', { exact: true })
    await expect(baslik).toBeVisible()
    await expect(baslik).toHaveCSS('text-transform', 'uppercase')
    await expect(persembe).toContainText('Mahalle dersleri cuma gününe alındı')
    await expect(persembe).toContainText(tr.programs.noLessonDay)
    // Not yalnızca o günde
    await expect(takvimKabi(page).getByText('Cumhuriyet Bayramı', { exact: true })).toHaveCount(1)
    // Başka günlerde "ders yok" metni yalnızca dersi olmayan günde
    await expect(takvimKabi(page).getByText(tr.programs.noLessonDay)).toHaveCount(1)

    await expect(page.locator('main')).not.toContainText('29 Ekim yerine')
    await expect(page.locator('main')).not.toContainText(/iptal/i)
  })

  test('programlar: tür lejantı dört tür; telefon ajandası masaüstünde görünmez', async ({ page }) => {
    await ac(page, SAYFA)
    // Lejant, takvim kabının hemen ardındaki kaptır (başka yerdeki tür etiketlerinden ayrılır)
    const lejant = takvimKabi(page).locator('xpath=following-sibling::div[1]')
    for (const tur of ['umumi', 'mahalle', 'genclik', 'kuran'] as const) {
      await expect(lejant.getByText(tr.lessonTypes.legend[tur], { exact: true })).toBeVisible()
    }
    await expect(page.getByRole('group', { name: tr.programs.dayLabel })).toBeHidden()
  })
})

// ---------------------------------------------------------------------------------------------------------------------------------
test.describe('programlar · telefon ajandası', () => {
  test.beforeEach(({ page }) => {
    test.skip(!telefonMu(page), 'telefon yerleşimi')
  })

  const gunBasligi = (page: Page, ad: string) => page.getByRole('heading', { level: 3, name: new RegExp(`^${ad}(?=\\s|$)`) })
  const gorunen = (yer: Locator) => yer.filter({ visible: true })

  test('programlar: takvim ve lejant görünmez; gün çipleri Tümü · Pzt … Paz', async ({ page }) => {
    await ac(page, SAYFA)
    await expect(page.locator('[data-bugun]')).toBeHidden()
    await expect(page.getByText(tr.lessonTypes.legend.umumi, { exact: true })).toBeHidden()
    const cipler = page.getByRole('group', { name: tr.programs.dayLabel }).getByRole('button')
    await expect(cipler).toHaveText([tr.actions.all, ...Object.values(GUN_KISA)])
    await expect(gunCipi(page, tr.actions.all)).toHaveAttribute('aria-pressed', 'true')
  })

  test('programlar: "Tümü"de yalnızca dersi olan günler; dersi olmayan Perşembe başlığı ve notu yok', async ({ page }) => {
    await ac(page, SAYFA)
    for (const ad of [GUN_ADLARI.pzt, GUN_ADLARI.sal, GUN_ADLARI.car, GUN_ADLARI.cum, GUN_ADLARI.cmt, GUN_ADLARI.paz]) {
      await expect(gunBasligi(page, ad)).toHaveCount(1)
    }
    await expect(gunBasligi(page, GUN_ADLARI.per)).toHaveCount(0)
    await expect(gorunen(page.getByText('Cumhuriyet Bayramı', { exact: true }))).toHaveCount(0)
    await expect(dersDugmeleri(page)).toHaveCount(HAFTA_OTURUMLARI.length)
    // Ders satırı: saat solda
    await expect(dersDugmesi(page, ISLER.hekimhan.baslik)).toContainText('19.30')
    await expect(page.locator('main')).not.toContainText('29 Ekim yerine')
  })

  test('programlar: "Per" seçilince başlık + gün notu + boş durum; adres ?gun=per, geçmişe girmez', async ({ page }) => {
    await page.goto('/tr')
    await ac(page, SAYFA)
    const uzunluk = await gecmisUzunlugu(page)
    await tikla(gunCipi(page, GUN_KISA.per), () => expect(page).toHaveURL(/\/tr\/programlar\?gun=per$/, KISA))
    await expect(gunCipi(page, GUN_KISA.per)).toHaveAttribute('aria-pressed', 'true')
    await expect(gunBasligi(page, GUN_ADLARI.per)).toBeVisible()
    await expect(gunBasligi(page, GUN_ADLARI.per)).toContainText('29 Ekim')
    await expect(gorunen(page.getByText('Cumhuriyet Bayramı', { exact: true }))).toHaveCount(1)
    await expect(gorunen(page.getByText('Mahalle dersleri cuma gününe alındı'))).toHaveCount(1)
    await expect(page.getByText(tr.programs.noLessonSelectedDay)).toBeVisible()
    await expect(dersDugmeleri(page)).toHaveCount(0)

    await tikla(gunCipi(page, GUN_KISA.cum), () => expect(page).toHaveURL(/\?gun=cum$/, KISA))
    await expect(dersDugmeleri(page)).toHaveCount(2)
    await expect(dersDugmesi(page, ISLER.hekimhan.baslik)).toBeVisible()
    await expect(page.getByText(tr.programs.noLessonSelectedDay)).toHaveCount(0)
    await tikla(gunCipi(page, tr.actions.all), () => expect(page).toHaveURL(/\/tr\/programlar$/, KISA))

    expect(await gecmisUzunlugu(page)).toBe(uzunluk)
    await page.goBack()
    await expect(page).toHaveURL(/\/tr$/)
  })

  test('programlar: ?gun=per adresle gelince aynı görünüm; dönem değişince gün sıfırlanır', async ({ page }) => {
    await ac(page, `${SAYFA}?gun=per`)
    await expect(gunCipi(page, GUN_KISA.per)).toHaveAttribute('aria-pressed', 'true')
    await expect(gunBasligi(page, GUN_ADLARI.per)).toBeVisible()
    await expect(gorunen(page.getByText('Cumhuriyet Bayramı', { exact: true }))).toHaveCount(1)
    await expect(page.getByText(tr.programs.noLessonSelectedDay)).toBeVisible()

    await tikla(donemSecimi(page, tr.periods.aylik), () => expect(page).toHaveURL(/\/tr\/programlar\?donem=aylik$/, KISA))
  })

  test('programlar: ajandada tür ve ilçe süzgeci; bütün gün boşsa boş metin', async ({ page }) => {
    await ac(page, `${SAYFA}?tur=kuran&ilce=hekimhan`)
    await expect(turCipi(page, tr.lessonTypes.filter.kuran)).toHaveAttribute('aria-pressed', 'true')
    await expect(dersDugmeleri(page)).toHaveCount(0)
    await expect(page.getByText(tr.programs.noLessonSelectedDay)).toBeVisible()
  })
})

// ---------------------------------------------------------------------------------------------------------------------------------
test.describe('programlar · filtreler ve adres', () => {
  test('programlar: tür ve ilçe birlikte çalışır, adrese yazılır, geçmişe kayıt eklemez', async ({ page }) => {
    await page.goto('/tr')
    await ac(page, SAYFA)
    const uzunluk = await gecmisUzunlugu(page)

    await tikla(turCipi(page, tr.lessonTypes.filter.mahalle), () => expect(page).toHaveURL(/\/tr\/programlar\?tur=mahalle$/, KISA))
    await expect(turCipi(page, tr.lessonTypes.filter.mahalle)).toHaveAttribute('aria-pressed', 'true')
    await expect(turCipi(page, tr.lessonTypes.filter.tumu)).toHaveAttribute('aria-pressed', 'false')
    await expect(dersDugmeleri(page)).toHaveCount(4) // Lem'alar, Sözler (Yeşilyurt), Hekimhan, Akçadağ
    await expect(dersDugmesi(page, ISLER.iman.baslik)).toHaveCount(0)

    await ilceSecimi(page).selectOption('yesilyurt')
    await expect(page).toHaveURL(/\/tr\/programlar\?tur=mahalle&ilce=yesilyurt$/)
    await expect(dersDugmeleri(page)).toHaveCount(1)
    await expect(dersDugmesi(page, "Sözler'den Okumalar")).toHaveCount(1)

    // Varsayılana dönünce parametre adresten kalkar
    await tikla(turCipi(page, tr.lessonTypes.filter.tumu), () => expect(page).toHaveURL(/\/tr\/programlar\?ilce=yesilyurt$/, KISA))
    await expect(dersDugmeleri(page)).toHaveCount(3) // Yeşilyurt: Sözler + Gençlik Buluşması + Üniversiteliler
    await ilceSecimi(page).selectOption('tumu')
    await expect(page).toHaveURL(/\/tr\/programlar$/)
    await expect(dersDugmeleri(page)).toHaveCount(HAFTA_OTURUMLARI.length)

    // router.replace: geçmiş uzunluğu değişmez ve geri tuşu siteden önceki sayfaya (ana sayfa) döner
    expect(await gecmisUzunlugu(page)).toBe(uzunluk)
    await page.goBack()
    await expect(page).toHaveURL(/\/tr$/)
  })

  test('programlar: adresle gelince aynı görünüm (?tur=genclik&ilce=yesilyurt)', async ({ page }) => {
    await ac(page, `${SAYFA}?tur=genclik&ilce=yesilyurt`)
    await expect(turCipi(page, tr.lessonTypes.filter.genclik)).toHaveAttribute('aria-pressed', 'true')
    await expect(ilceSecimi(page)).toHaveValue('yesilyurt')
    await expect(dersDugmeleri(page)).toHaveCount(2)
    await expect(dersDugmesi(page, 'Gençlik Buluşması')).toHaveCount(1)
  })

  test('programlar: ilçe süzgeci medresenin ilçesine göre (hekimhan → yalnızca Hekimhan dersi)', async ({ page }) => {
    await ac(page, `${SAYFA}?ilce=hekimhan`)
    await expect(ilceSecimi(page)).toHaveValue('hekimhan')
    await expect(dersDugmeleri(page)).toHaveCount(1)
    await expect(dersDugmesi(page, ISLER.hekimhan.baslik)).toHaveCount(1)
  })

  test('programlar: bilinmeyen değerler varsayılana düşer', async ({ page }) => {
    await ac(page, `${SAYFA}?donem=yok&tur=yok&ilce=yok&gorunum=yok&gun=yok`)
    await expect(donemSecimi(page, tr.periods.haftalik)).toHaveAttribute('aria-checked', 'true')
    await expect(turCipi(page, tr.lessonTypes.filter.tumu)).toHaveAttribute('aria-pressed', 'true')
    await expect(ilceSecimi(page)).toHaveValue('tumu')
    await expect(dersDugmeleri(page)).toHaveCount(HAFTA_OTURUMLARI.length)
    await expect(page.locator('main')).not.toContainText(/undefined|NaN|\[object/)
  })

  test('programlar: boş sonuç metni (liste ve aylık görünümde)', async ({ page }) => {
    await ac(page, `${SAYFA}?tur=kuran&ilce=hekimhan&gorunum=liste`)
    await expect(page.getByText(tr.programs.empty)).toBeVisible()
    await expect(page.locator('main article')).toHaveCount(0)
    await ac(page, `${SAYFA}?tur=kuran&ilce=hekimhan&donem=aylik`)
    await expect(page.getByText(tr.programs.empty)).toBeVisible()
  })

  test('programlar: ?ders= parametresi filtre değişince korunur (panel açık kalır)', async ({ page }) => {
    await ac(page, `${SAYFA}?ders=${ISLER.iman.slug}`)
    await expect(panel(page)).toBeVisible()
    // Panel kipli diyalog: arkadaki sayfa etkisizdir; tıklamayı doğrudan düğmeye göndeririz.
    await turCipi(page, tr.lessonTypes.filter.umumi).dispatchEvent('click')
    await expect(page).toHaveURL(new RegExp(`\\?tur=umumi&ders=${ISLER.iman.slug}$`))
    await expect(panel(page)).toBeVisible()
  })
})

// ---------------------------------------------------------------------------------------------------------------------------------
test.describe('programlar · liste, aylık ve dönemlik', () => {
  test('programlar: liste görünümü sıralı (tarih → saat → başlık); Ayrıntılar ve Takvime ekle', async ({ page }) => {
    await ac(page, `${SAYFA}?gorunum=liste`)
    const satirlar = page.locator('main article')
    await expect(satirlar).toHaveCount(HAFTA_OTURUMLARI.length)
    await expect(satirlar.locator('h3')).toHaveText(HAFTA_OTURUMLARI.map((o) => o.baslik))
    for (const [i, o] of HAFTA_OTURUMLARI.entries()) {
      const satir = satirlar.nth(i)
      await expect(satir.locator(`time[datetime="${o.gun}"]`)).toHaveCount(1)
      await expect(satir.getByRole('button', { name: tr.actions.detailsLong })).toBeVisible()
      await expect(satir.getByRole('link', { name: /dersini takvime ekle/ })).toHaveAttribute('href', `/api/takvim/ders-${o.slug}.ics?tarih=${o.gun}`)
      await expect(satir.getByRole('link', { name: /dersini takvime ekle/ })).toContainText(tr.actions.addToCalendar)
    }
    // Liste görünümünde takvim sütunları çizilmez; bilgi satırı aynı
    await expect(page.locator('[data-bugun]')).toHaveCount(0)
    await expect(page.locator('main')).toContainText(/26 Ekim\s*[–-]\s*1 Kasım 2026 haftası/)
    await expect(page.locator('main')).not.toContainText('29 Ekim yerine')
  })

  test('programlar: masaüstünde Takvim ↔ Liste anahtarı adresi günceller', async ({ page }) => {
    test.skip(telefonMu(page), 'masaüstü anahtarı')
    await ac(page, SAYFA)
    await tikla(gorunumSecimi(page, tr.programs.viewList), () => expect(page).toHaveURL(/\/tr\/programlar\?gorunum=liste$/, KISA))
    await expect(page.locator('main article')).toHaveCount(HAFTA_OTURUMLARI.length)
    await tikla(gorunumSecimi(page, tr.programs.viewCalendar), () => expect(page).toHaveURL(/\/tr\/programlar$/, KISA))
    await expect(page.locator('[data-bugun]')).toHaveCount(1)
    await expect(page.locator('main article')).toHaveCount(0)
  })

  test('programlar: aylık — bugünden 60 gün içindeki aylık dersler, tarih rozetli', async ({ page }) => {
    await ac(page, `${SAYFA}?donem=aylik`)
    await expect(page.locator('main')).toContainText('Kasım 2026 aylık programları')
    const satirlar = page.locator('main article')
    const beklenen = [
      { gun: '2026-11-08', slug: 'aylik-umumi-ders-hasir-risalesi', baslik: 'Aylık Umumi Ders: Haşir Risalesi' },
      { gun: '2026-11-15', slug: 'universiteliler-kahvalti-ve-sohbet', baslik: 'Üniversiteliler Kahvaltı ve Sohbet' },
      { gun: '2026-11-22', slug: 'kuran-i-kerim-kis-donemi-acilisi', baslik: "Kur'an-ı Kerim Kış Dönemi Açılışı" },
      { gun: '2026-11-29', slug: 'ilceler-bulusmasi-dogansehir', baslik: 'İlçeler Buluşması: Doğanşehir' },
    ]
    await expect(satirlar).toHaveCount(beklenen.length)
    await expect(satirlar.locator('h3')).toHaveText(beklenen.map((b) => b.baslik))
    for (const [i, b] of beklenen.entries()) {
      await expect(satirlar.nth(i).locator(`time[datetime="${b.gun}"]`)).toBeVisible()
      await expect(satirlar.nth(i).getByRole('link', { name: /dersini takvime ekle/ })).toHaveAttribute('href', `/api/takvim/ders-${b.slug}.ics?tarih=${b.gun}`)
    }
    await expect(satirlar.nth(0).locator('time')).toContainText('8')
    await expect(satirlar.nth(0).locator('time')).toContainText('Kasım')
  })

  test('programlar: dönemlik — bitmemiş dönemlik programlar başlangıç sırasıyla, "Hafta sonları · 12 hafta"', async ({ page }) => {
    await ac(page, `${SAYFA}?donem=donemlik`)
    await expect(page.locator('main')).toContainText('2026–2027 eğitim dönemi')
    const satirlar = page.locator('main article')
    await expect(satirlar).toHaveCount(3)
    await expect(satirlar.locator('h3')).toHaveText(['Kur\'an-ı Kerim Eğitimi · Kış Dönemi', 'Yarıyıl Gençlik Programı', 'Bahar Dönemi Ders Halkaları'])
    await expect(satirlar.nth(0)).toContainText('Hafta sonları · 12 hafta')
    await expect(satirlar.nth(0)).toContainText('Merkez ve ilçe medreseleri')
    await expect(satirlar.nth(0).locator('time[datetime="2026-11-22"]')).toBeVisible()
    await expect(satirlar.nth(1)).toContainText('Malatya geneli')
    // Dönemlikte tek oturum yok: tarihsiz tek .ics bağlantısı
    await expect(satirlar.nth(0).getByRole('link', { name: /dersini takvime ekle/ })).toHaveAttribute('href', '/api/takvim/ders-kuran-i-kerim-egitimi-kis-donemi.ics')
    await expect(page.locator('[data-bugun]')).toHaveCount(0)
  })

  test('programlar: dönem değişimi adrese yazılır (?donem=aylik), Haftalık varsayılana döner', async ({ page }) => {
    await ac(page, SAYFA)
    await tikla(donemSecimi(page, tr.periods.aylik), () => expect(page).toHaveURL(/\/tr\/programlar\?donem=aylik$/, KISA))
    await expect(page.locator('main')).toContainText('Kasım 2026 aylık programları')
    await tikla(donemSecimi(page, tr.periods.donemlik), () => expect(page).toHaveURL(/\?donem=donemlik$/, KISA))
    await tikla(donemSecimi(page, tr.periods.haftalik), () => expect(page).toHaveURL(/\/tr\/programlar$/, KISA))
    await expect(page.locator('main')).toContainText('haftası · Malatya geneli')
  })
})

// ---------------------------------------------------------------------------------------------------------------------------------
test.describe('programlar · ders paneli', () => {
  test('programlar: ?ders= adresiyle panel açık gelir; satırlar, not ve eylemler', async ({ page }) => {
    await ac(page, `${SAYFA}?ders=${ISLER.iman.slug}`)
    const p = panel(page)
    await expect(p).toBeVisible()
    await expect(p).toHaveAttribute('aria-modal', 'true')
    await expect(p).toHaveAccessibleName(ISLER.iman.baslik)
    await expect(p.getByRole('heading', { level: 2 })).toHaveText(ISLER.iman.baslik)
    await expect(p.getByText(tr.lessonTypes.label.umumi, { exact: true })).toBeVisible()

    await expect(panelSatiri(page, tr.programs.panel.date)).toContainText('27 Ekim · Salı · 20.00')
    await expect(panelSatiri(page, tr.programs.panel.place)).toContainText('Vakıf Merkezi')
    await expect(panelSatiri(page, tr.programs.panel.place)).toContainText('Battalgazi')
    await expect(panelSatiri(page, tr.programs.panel.book)).toContainText('Sözler · Yirmi Üçüncü Söz')
    await expect(panelSatiri(page, tr.programs.panel.teacher)).toContainText('[İsim]')
    await expect(p.getByText(tr.programs.panel.note)).toBeVisible()
    await expect(p).not.toContainText('29 Ekim yerine')

    const takvim = p.getByRole('link', { name: tr.actions.addToCalendar })
    await expect(takvim).toHaveAttribute('href', `/api/takvim/ders-${ISLER.iman.slug}.ics?tarih=2026-10-27`)
    await expect(takvim).toHaveAttribute('download', '')
    await expect(p.getByRole('link', { name: tr.actions.openInMaps })).toHaveAttribute('href', '/api/harita/merkez')
    await expect(p.getByText(tr.programs.panel.ask)).toBeVisible()
    await expect(p.getByRole('button', { name: tr.actions.share })).toBeVisible()
    await expect(p.getByRole('button', { name: tr.actions.close })).toBeVisible()
    await expect(p).not.toContainText(/undefined|NaN|\[object/)
  })

  test('programlar: Hekimhan paneli "30 Ekim · Cuma · 19.30 · 29 Ekim yerine"', async ({ page }) => {
    await ac(page, `${SAYFA}?ders=${ISLER.hekimhan.slug}`)
    await expect(panel(page)).toBeVisible()
    await expect(panel(page)).toHaveAccessibleName(ISLER.hekimhan.baslik)
    await expect(panelSatiri(page, tr.programs.panel.date)).toContainText('30 Ekim · Cuma · 19.30 · 29 Ekim yerine')
    await expect(panel(page).getByRole('link', { name: tr.actions.addToCalendar })).toHaveAttribute('href', `/api/takvim/ders-${ISLER.hekimhan.slug}.ics?tarih=2026-10-30`)
    await expect(panel(page).getByRole('link', { name: tr.actions.openInMaps })).toHaveAttribute('href', '/api/harita/hekimhan')
  })

  test('programlar: karttan açılır (geçmişe girer), geri tuşu paneli kapatır', async ({ page }) => {
    await page.goto('/tr')
    await ac(page, SAYFA)
    const kart = dersDugmesi(page, ISLER.iman.baslik)
    await expect(kart).toHaveCount(1)
    await tikla(kart, () => expect(page).toHaveURL(new RegExp(`\\?ders=${ISLER.iman.slug}$`), KISA))
    await expect(panel(page)).toBeVisible()
    await expect(panel(page)).toHaveAccessibleName(ISLER.iman.baslik)

    await page.goBack()
    await expect(panel(page)).toHaveCount(0)
    await expect(page).toHaveURL(/\/tr\/programlar$/)
    await expect(page.locator('h1')).toHaveText(tr.programs.title)
    // İleri tuşu paneli yeniden açar
    await page.goForward()
    await expect(panel(page)).toBeVisible()
  })

  test('programlar: liste satırındaki Ayrıntılar paneli açar', async ({ page }) => {
    await ac(page, `${SAYFA}?gorunum=liste`)
    const satir = page.locator('main article').filter({ hasText: ISLER.hekimhan.baslik })
    await tikla(satir.getByRole('button', { name: tr.actions.detailsLong }), () => expect(page).toHaveURL(new RegExp(`ders=${ISLER.hekimhan.slug}$`), KISA))
    await expect(panel(page)).toBeVisible()
    await expect(panelSatiri(page, tr.programs.panel.date)).toContainText('30 Ekim · Cuma · 19.30')
  })

  test('programlar: adresle gelince Esc ve Kapat parametreyi siler, siteden çıkarmaz', async ({ page }) => {
    await page.goto('/tr')
    await ac(page, `${SAYFA}?ders=${ISLER.iman.slug}`)
    await expect(panel(page)).toBeVisible()
    const uzunluk = await gecmisUzunlugu(page)

    await page.keyboard.press('Escape')
    await expect(panel(page)).toHaveCount(0)
    await expect(page).toHaveURL(/\/tr\/programlar$/)
    expect(await gecmisUzunlugu(page)).toBe(uzunluk)

    await ac(page, `${SAYFA}?ders=${ISLER.hekimhan.slug}`)
    await expect(panel(page)).toBeVisible()
    await panel(page).getByRole('button', { name: tr.actions.close }).click()
    await expect(panel(page)).toHaveCount(0)
    await expect(page).toHaveURL(/\/tr\/programlar$/)
    await expect(page.locator('h1')).toHaveText(tr.programs.title)
  })

  test('programlar: bilinmeyen ?ders= sessizce silinir, panel açılmaz', async ({ page }) => {
    await ac(page, `${SAYFA}?ders=yok-boyle-bir-ders&tur=umumi`)
    await expect(page).not.toHaveURL(/ders=/)
    await expect(page).toHaveURL(/\/tr\/programlar\?tur=umumi$/)
    await expect(panel(page)).toHaveCount(0)
    await expect(page.locator('h1')).toHaveText(tr.programs.title)
  })

  test('programlar: panel yerleşimi — masaüstünde sağdan ~500 px, telefonda alttan tam genişlik', async ({ page }) => {
    await ac(page, `${SAYFA}?ders=${ISLER.iman.slug}`)
    const p = panel(page)
    await expect(p).toBeVisible()
    const olcu = async () => {
      const kutu = (await p.boundingBox())!
      const gorunum = page.viewportSize()!
      return { genislik: Math.round(kutu.width), sag: Math.round(kutu.x + kutu.width), alt: Math.round(kutu.y + kutu.height), sol: Math.round(kutu.x), gorunumG: gorunum.width, gorunumY: gorunum.height }
    }
    if (telefonMu(page)) {
      await expect.poll(async () => (await olcu()).alt).toBe(844)
      const o = await olcu()
      expect(o.genislik).toBe(o.gorunumG)
      expect(o.sol).toBe(0)
      expect(o.alt - (await p.boundingBox())!.y).toBeLessThan(o.gorunumY) // tam yükseklik değil, alt sayfa
    } else {
      // Sağ kenar görünüm kenarında (kaydırma çubuğu oluğu `scrollbar-gutter: stable` ile en fazla ~20 px içeride)
      await expect.poll(async () => 1440 - (await olcu()).sag).toBeLessThanOrEqual(20)
      const o = await olcu()
      expect(Math.abs(o.genislik - 500)).toBeLessThanOrEqual(2)
    }
  })

  test('programlar: ana sayfadaki ders kartının "Detaylar" bağlantısı paneli açık getirir', async ({ page }) => {
    await page.clock.setFixedTime(SABIT_AN)
    await page.goto('/tr')
    const baglanti = page.locator('#dersler article').first().getByRole('link', { name: tr.actions.details })
    await expect(baglanti).toHaveAttribute('href', `/tr/programlar?ders=${ISLER.iman.slug}`)
    await baglanti.click()
    await expect(page).toHaveURL(new RegExp(`/tr/programlar\\?ders=${ISLER.iman.slug}$`))
    await expect(panel(page)).toBeVisible()
    await expect(panel(page)).toHaveAccessibleName(ISLER.iman.baslik)
    await expect(panelSatiri(page, tr.programs.panel.date)).toContainText('27 Ekim · Salı · 20.00')
  })
})

// ---------------------------------------------------------------------------------------------------------------------------------
test.describe('programlar · takvim uç noktaları', () => {
  // Saf HTTP testleri: proje başına tekrarlanmasın.
  test.beforeEach(({}, testInfo) => {
    test.skip(testInfo.project.name !== 'masaustu', 'projeden bağımsız HTTP testi')
  })

  test('programlar: /api/takvim/tumu.ics geçerli text/calendar', async ({ request }) => {
    const yanit = await request.get('/api/takvim/tumu.ics')
    expect(yanit.status()).toBe(200)
    expect(yanit.headers()['content-type']).toContain('text/calendar')
    const govde = await yanit.text()
    expect(govde.startsWith('BEGIN:VCALENDAR\r\n')).toBe(true)
    expect(govde.trimEnd().endsWith('END:VCALENDAR')).toBe(true)
    expect(govde).toContain('BEGIN:VEVENT')
    expect(govde).toContain('RRULE:')
    // Konum gizliliği: açık adres ve koordinat yok
    const koordinatlar: number[] = []
    for (const kayit of medreseler.kayitlar as { location?: { lat: number; lng: number } }[]) if (kayit.location) koordinatlar.push(kayit.location.lat, kayit.location.lng)
    for (const sayi of koordinatlar) expect(govde).not.toContain(sayi.toFixed(3))
    expect(govde).not.toMatch(/^GEO:/m)
  })

  test('programlar: ders-hekimhan-mahalle-dersi.ics?tarih=2026-10-30 → 30 Ekim 19.30 (UTC 16.30), ek olarak iner', async ({ request }) => {
    const yanit = await request.get(`/api/takvim/ders-${ISLER.hekimhan.slug}.ics?tarih=2026-10-30`)
    expect(yanit.status()).toBe(200)
    expect(yanit.headers()['content-type']).toContain('text/calendar')
    expect(yanit.headers()['content-disposition']).toMatch(/^attachment; filename="ders-hekimhan-mahalle-dersi\.ics"/)
    const govde = await yanit.text()
    expect(govde).toContain('DTSTART:20261030T163000Z')
    expect(govde).toContain(ISLER.hekimhan.baslik)
    expect((govde.match(/BEGIN:VEVENT/g) ?? []).length).toBe(1)
    expect(govde).not.toContain('RRULE')
  })

  test('programlar: oturum olmayan gün, geçersiz tarih ve bilinmeyen ders 404', async ({ request }) => {
    const adresler = [
      `/api/takvim/ders-${ISLER.hekimhan.slug}.ics?tarih=2026-10-29`, // taşınan asıl gün
      `/api/takvim/ders-${ISLER.hekimhan.slug}.ics?tarih=2026-10-28`, // dersin günü değil
      `/api/takvim/ders-${ISLER.hekimhan.slug}.ics?tarih=2026-02-30`, // gerçek olmayan tarih
      `/api/takvim/ders-${ISLER.hekimhan.slug}.ics?tarih=yarin`,
      '/api/takvim/ders-yok-boyle-bir-ders.ics',
      '/api/takvim/medrese-yok-boyle-bir-medrese.ics',
      '/api/takvim/baska.ics',
    ]
    for (const adres of adresler) expect((await request.get(adres)).status(), adres).toBe(404)
  })

  test('programlar: bir haftalık ders için tarihsiz istek sıradaki oturumu verir', async ({ request }) => {
    const yanit = await request.get(`/api/takvim/ders-${ISLER.iman.slug}.ics`)
    expect(yanit.status()).toBe(200)
    expect(await yanit.text()).toContain('DTSTART:20261027T170000Z')
  })
})

test.describe('programlar · takvim bandı', () => {
  test('programlar: "Takvime Abone Ol" bağlantısı webcal://<alan>/api/takvim/tumu.ics olur', async ({ page }) => {
    await ac(page, SAYFA)
    const alan = new URL(page.url()).host
    const baglanti = page.locator('main').getByRole('link', { name: tr.actions.subscribeCalendar })
    await expect(baglanti).toHaveAttribute('href', `webcal://${alan}/api/takvim/tumu.ics`)
    await expect(page.locator('main').getByRole('link', { name: tr.programs.apply })).toHaveAttribute('href', '/tr/kayit-ve-iletisim#kayit')
  })

  test('programlar: "Bağlantıyı kopyala" https adresini panoya yazar ve bildirir', async ({ page, context }) => {
    try {
      await context.grantPermissions(['clipboard-read', 'clipboard-write'])
    } catch {
      test.skip(true, 'tarayıcı pano izni vermiyor')
    }
    await ac(page, SAYFA)
    const alan = new URL(page.url()).host
    const dugme = page.locator('main').getByRole('button', { name: tr.actions.copyLink })
    const durum = page.locator('main').getByRole('status').filter({ hasText: tr.actions.linkCopied })
    await tikla(dugme, () => expect(durum).toBeVisible(KISA))
    const pano = await page.evaluate(() => navigator.clipboard.readText()).catch(() => null)
    test.skip(pano === null, 'pano okunamadı')
    expect(pano).toBe(`https://${alan}/api/takvim/tumu.ics`)
  })
})

// ---------------------------------------------------------------------------------------------------------------------------------
test.describe('programlar · beş dil', () => {
  const MESAJLAR = { tr, en, ar, ku, zza } as const
  for (const dil of ['tr', 'en', 'ar', 'ku', 'zza'] as const) {
    test(`programlar: /${dil} 200, tek h1, yatay taşma yok`, async ({ page }) => {
      const yanit = await ac(page, `/${dil}/programlar`)
      expect(yanit?.status()).toBe(200)
      await expect(page.locator('html')).toHaveAttribute('lang', dil)
      await expect(page.locator('h1')).toHaveCount(1)
      await expect(page.locator('h1')).toHaveText(MESAJLAR[dil].programs.title)
      await expect(page.locator('main')).not.toContainText(/undefined|NaN|\[object/)
      expect(await tasma(page)).toBeLessThanOrEqual(0)
      // Liste ve aylık görünüm de taşmaz
      await ac(page, `/${dil}/programlar?gorunum=liste`)
      expect(await tasma(page)).toBeLessThanOrEqual(0)
    })
  }

  test('programlar: /ar sağdan sola, takvim sütun sırası aynalı, panel soldan açılır', async ({ page }) => {
    await ac(page, '/ar/programlar')
    await expect(page.locator('html')).toHaveAttribute('dir', 'rtl')
    await expect(page.locator('html')).toHaveAttribute('lang', 'ar')
    if (!telefonMu(page)) {
      const ilk = (await kolon(page, '2026-10-26').boundingBox())!
      const son = (await kolon(page, '2026-11-01').boundingBox())!
      expect(ilk.x).toBeGreaterThan(son.x) // RTL: Pazartesi sağda
      // Saatler yalıtılmış: "19.30" metni ltr okunur (Hekimhan kartı)
      await expect(kolon(page, '2026-10-30')).toContainText('19.30')
    }
    expect(await tasma(page)).toBeLessThanOrEqual(0)

    await ac(page, `/ar/programlar?ders=${ISLER.iman.slug}`)
    await expect(panel(page)).toBeVisible()
    if (!telefonMu(page)) {
      await expect.poll(async () => Math.round((await panel(page).boundingBox())!.x)).toBe(0)
    }
    expect(await tasma(page)).toBeLessThanOrEqual(0)
  })

  test('programlar: dil değiştirince filtre parametreleri korunur', async ({ page }) => {
    await ac(page, `${SAYFA}?tur=genclik&ilce=yesilyurt`)
    await expect(turCipi(page, tr.lessonTypes.filter.genclik)).toHaveAttribute('aria-pressed', 'true')
    if (telefonMu(page)) {
      await page.locator('[data-kabuk="sekme-cubugu"]').getByRole('button', { name: 'Menü' }).click()
      await page.getByRole('dialog', { name: 'Menü' }).getByRole('button', { name: 'English' }).click()
    } else {
      await page.getByRole('button', { name: 'Dil seçin: Türkçe' }).click()
      await page.getByRole('menuitemradio', { name: /English/ }).click()
    }
    await expect(page).toHaveURL(/\/en\/programlar\?tur=genclik&ilce=yesilyurt$/)
    await expect(page.locator('h1')).toHaveText(en.programs.title)
    await expect(page.getByRole('combobox', { name: en.districts.select })).toHaveValue('yesilyurt')
    await expect(page.getByRole('group', { name: en.home.lessons.typeLabel }).getByRole('button', { name: en.lessonTypes.filter.genclik, exact: true })).toHaveAttribute('aria-pressed', 'true')
  })
})

// ---------------------------------------------------------------------------------------------------------------------------------
test.describe('programlar · konum ve kişisel veri gizliliği', () => {
  const ANAHTAR = /\\?"(lat|lng|latitude|longitude|location|coordinates)\\?"\s*:/
  const IZINLI_DERS_ANAHTARLARI = new Set([
    'slug', 'slugAdlari', 'title', 'baslikDili', 'type', 'period', 'day', 'time', 'date', 'startDate', 'endDate', 'timeText', 'durationText', 'timeTextLang', 'durationTextLang',
    'exceptions', 'ilce', 'yerEtiketi', 'gorsel', 'madrasaSlug', 'kitap', 'hoca', 'haritaVar', 'waNumara', 'waVar',
  ])

  // `"anahtar":[ … ]` biçimindeki diziyi (kaçışsız RSC yanıtı) metinden ayıklar.
  function diziler(metin: string, anahtar: string): unknown[][] {
    const sonuc: unknown[][] = []
    const ara = `"${anahtar}":[`
    for (let i = metin.indexOf(ara); i !== -1; i = metin.indexOf(ara, i + 1)) {
      const bas = i + ara.length - 1
      let derinlik = 0
      let dize = false
      let kacis = false
      for (let j = bas; j < metin.length; j++) {
        const c = metin[j]
        if (dize) {
          if (kacis) kacis = false
          else if (c === '\\') kacis = true
          else if (c === '"') dize = false
        } else if (c === '"') dize = true
        else if (c === '[') derinlik++
        else if (c === ']' && --derinlik === 0) {
          try {
            sonuc.push(JSON.parse(metin.slice(bas, j + 1)) as unknown[])
          } catch {
            /* akış parçası JSON değil */
          }
          break
        }
      }
    }
    return sonuc
  }

  test('programlar: HTML ve RSC yanıtında medrese koordinatı ve konum anahtarı yok', async ({ request }) => {
    const koordinatlar: number[] = []
    for (const kayit of medreseler.kayitlar as { location?: { lat: number; lng: number } }[]) if (kayit.location) koordinatlar.push(kayit.location.lat, kayit.location.lng)
    expect(koordinatlar.length).toBeGreaterThan(0)
    for (const adres of [SAYFA, `${SAYFA}?ders=${ISLER.hekimhan.slug}`, '/ar/programlar', '/en/programlar']) {
      const html = await (await request.get(adres)).text()
      const rsc = await (await request.get(adres, { headers: { RSC: '1', Accept: 'text/x-component' } })).text()
      for (const [ad, govde] of [['HTML', html], ['RSC', rsc]] as const) {
        expect(govde, `${adres} (${ad}) anahtar`).not.toMatch(ANAHTAR)
        for (const sayi of koordinatlar) {
          for (const ondalik of [5, 4, 3]) expect(govde, `${adres} (${ad}) içinde ${sayi.toFixed(ondalik)}`).not.toContain(sayi.toFixed(ondalik))
        }
      }
    }
  })

  test('programlar: istemciye giden ders verisi yalnızca izinli alanları taşır (waNumara dışında kişisel veri ve kimlik yok)', async ({ request }) => {
    const rsc = await (await request.get(SAYFA, { headers: { RSC: '1', Accept: 'text/x-component' } })).text()
    const listeler = diziler(rsc, 'dersler')
    expect(listeler.length, 'RSC akışında "dersler" dizisi bulunamadı').toBeGreaterThan(0)
    for (const liste of listeler) {
      expect(liste.length).toBeGreaterThanOrEqual(HAFTA_OTURUMLARI.length)
      for (const ders of liste as Record<string, unknown>[]) {
        const fazla = Object.keys(ders).filter((k) => !IZINLI_DERS_ANAHTARLARI.has(k))
        expect(fazla, `${String(ders.slug)} izinsiz alan`).toEqual([])
        expect(ders).not.toHaveProperty('id')
        expect(ders).not.toHaveProperty('madrasa')
        expect(ders).not.toHaveProperty('location')
      }
    }
    const notlar = diziler(rsc, 'notlar')
    expect(notlar.length).toBeGreaterThan(0)
    for (const liste of notlar) for (const not of liste as Record<string, unknown>[]) expect(Object.keys(not).sort()).toEqual(['date', 'description', 'title'])
    // Sayfa verisinde ham belge kimliği yok
    expect(JSON.stringify(listeler)).not.toMatch(/"id":/)
    expect(JSON.stringify(notlar)).not.toMatch(/"id":/)
  })
})

// ---------------------------------------------------------------------------------------------------------------------------------
test.describe('programlar · JavaScript kapalı (ISR varsayılan görünümü)', () => {
  test.use({ javaScriptEnabled: false })

  test('programlar: sunucu çiziminde takvim/ajanda, gün notu ve dersler görünür', async ({ page }) => {
    await page.goto(SAYFA)
    await expect(page.locator('h1')).toHaveText(tr.programs.title)
    await expect(page.locator('main')).toContainText(/26 Ekim\s*[–-]\s*1 Kasım 2026 haftası · Malatya geneli/)
    if (telefonMu(page)) {
      await expect(page.getByRole('heading', { level: 3, name: new RegExp(`^${GUN_ADLARI.sal}`) })).toBeVisible()
      await expect(dersDugmesi(page, ISLER.hekimhan.baslik)).toBeVisible()
      await expect(page.getByRole('heading', { level: 3, name: new RegExp(`^${GUN_ADLARI.per}`) })).toHaveCount(0)
    } else {
      await expect(takvimKabi(page).locator(':scope > div')).toHaveCount(7)
      await expect(kolon(page, '2026-10-29').getByText('Cumhuriyet Bayramı', { exact: true })).toBeVisible()
      await expect(kolon(page, '2026-10-30').getByRole('button').filter({ hasText: ISLER.hekimhan.baslik })).toBeVisible()
      await expect(takvimKabi(page).getByRole('button')).toHaveCount(HAFTA_OTURUMLARI.length)
    }
    await expect(page.locator('main')).not.toContainText(/undefined|NaN|\[object/)
    await expect(panel(page)).toHaveCount(0)
  })
})
