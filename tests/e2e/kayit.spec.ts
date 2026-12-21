import { expect, test, type Page } from '@playwright/test'
import ar from '../../src/messages/ar.json' with { type: 'json' }
import tr from '../../src/messages/tr.json' with { type: 'json' }
import medreseler from '../../seed/medreseler.json' with { type: 'json' }

// Kayıt ve İletişim (docs/04-sayfalar/07-kayit-ve-iletisim.md). Başlıklar "kayit" ile başlar (`pnpm test:e2e --grep kayit`).
// Sunucu: `pnpm start:test` (VISUAL_TEST=1, sabit an 27.10.2026 16.28, görsel test verisi). Salt okunur: veritabanı değiştirilmez. Seed'deki
// numaralar yer tutucu olduğundan `wa.me` biçimi ve 18 birleşim birim testtedir (tests/unit/kayit.test.ts, kayit-sayfa.test.tsx); burada
// adres, etkileşim, erişilebilirlik ve gizlilik doğrulanır.
const SABIT_AN = new Date('2026-10-27T16:28:00+03:00')
const SAYFA = '/tr/kayit-ve-iletisim'
const R = tr.registration

test.describe.configure({ timeout: 90_000 })
expect.configure({ timeout: 15_000 })

const tasma = (page: Page) => page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth)
const bolgeAdi = (kod: keyof typeof tr.regions) => tr.regions[kod]

async function ac(page: Page, adres: string = SAYFA) {
  await page.clock.setFixedTime(SABIT_AN)
  const yanit = await page.goto(adres)
  await expect(page.getByRole('radio').first()).toBeVisible()
  return yanit
}

// İstemci bileşeni bağlanana kadar tıklama kaçabilir: tıkla, adres istenen hâle gelene kadar yeniden dene.
async function tiklaVeAdreseBak(page: Page, tikla: () => Promise<void>, adres: RegExp) {
  await expect(async () => {
    await tikla()
    await expect(page).toHaveURL(adres, { timeout: 2_000 })
  }).toPass({ timeout: 30_000 })
}

const program = (page: Page, ad: RegExp | string) => page.getByRole('radio', { name: ad })
const bolge = (page: Page, ad: string) => page.getByRole('button', { name: ad, exact: true })

test.describe('kayit · sayfa ve seçim', () => {
  test('kayit: sayfada form, e-posta alanı ve onay kutusu yok (yalnızca kabuktaki arama penceresi)', async ({ page }) => {
    await ac(page)
    await expect(page.locator('form')).toHaveCount(0)
    await expect(page.locator('textarea, select, input[type="checkbox"], input[type="email"]')).toHaveCount(0)
    // Tek `input`, kabuktaki arama penceresindedir.
    await expect(page.locator('input:not(dialog input)')).toHaveCount(0)
    await expect(page.getByRole('heading', { level: 1 })).toHaveText(R.title)
  })

  test('kayit: varsayılan seçim açık ilk program ve Merkez; sorumlu ve hazır mesaj görünür', async ({ page }) => {
    await ac(page)
    await expect(program(page, /Kur'an-ı Kerim Eğitimi/)).toHaveAttribute('aria-checked', 'true')
    await expect(bolge(page, bolgeAdi('merkez'))).toHaveAttribute('aria-pressed', 'true')
    await expect(page.getByText("Kur'an-ı Kerim kayıt sorumlusu").first()).toBeVisible()
    await expect(page.getByText(`Merhaba, Kur'an-ı Kerim Eğitimi için kayıt olmak istiyorum. Bölgem: ${bolgeAdi('merkez')}.`)).toBeVisible()
    await expect(page.getByText(R.fallback)).toBeVisible()
    // Her programın durumu ve son başvuru satırı
    await expect(program(page, /Kur'an-ı Kerim Eğitimi/)).toContainText('Kayıtlar açık')
    await expect(program(page, /Kur'an-ı Kerim Eğitimi/)).toContainText('Son başvuru: 15 Kasım 2026 Pazar, saat 23.59')
    await expect(program(page, /Lise Gençlik Programı/)).toContainText('Veli onayıyla')
  })

  test('kayit: seçim adrese yazılır (program + bölge), geçmişe kayıt eklenmez ve yenilemede korunur', async ({ page }) => {
    await ac(page)
    const gecmis = await page.evaluate(() => window.history.length)
    await tiklaVeAdreseBak(page, () => program(page, /Üniversite Öğrenci Programı/).click(), /program=universite&bolge=merkez/)
    await tiklaVeAdreseBak(page, () => bolge(page, 'Darende').click(), /program=universite&bolge=darende/)
    await expect(page.getByText('Üniversite programı · ilçeler').first()).toBeVisible()
    await expect(page.getByText(`Merhaba, Üniversite Öğrenci Programı için kayıt olmak istiyorum. Bölgem: Darende.`)).toBeVisible()
    expect(await page.evaluate(() => window.history.length)).toBe(gecmis)
    await page.reload()
    await expect(program(page, /Üniversite Öğrenci Programı/)).toHaveAttribute('aria-checked', 'true')
    await expect(bolge(page, 'Darende')).toHaveAttribute('aria-pressed', 'true')
  })

  test('kayit: adresle gelen seçim uygulanır; geçersiz değerler varsayılana düşer', async ({ page }) => {
    await ac(page, `${SAYFA}?program=lise&bolge=hekimhan#kayit`)
    await expect(program(page, /Lise Gençlik Programı/)).toHaveAttribute('aria-checked', 'true')
    await expect(bolge(page, 'Hekimhan')).toHaveAttribute('aria-pressed', 'true')
    await expect(page.getByText('Lise programı · ilçeler').first()).toBeVisible()
    await expect(page.locator('#kayit')).toBeInViewport()
    // Seçim yapılınca #kayit adreste kalır (paylaşılan bağlantı kayıt bölümüne açılır)
    await tiklaVeAdreseBak(page, () => bolge(page, 'Darende').click(), /program=lise&bolge=darende#kayit$/)

    await ac(page, `${SAYFA}?program=yok&bolge=mars`)
    await expect(program(page, /Kur'an-ı Kerim Eğitimi/)).toHaveAttribute('aria-checked', 'true')
    await expect(bolge(page, bolgeAdi('merkez'))).toHaveAttribute('aria-pressed', 'true')
  })

  test('kayit: Lise seçilince veli maddesi, Üniversite seçilince barınma maddesi görünür', async ({ page }) => {
    await ac(page, `${SAYFA}?program=lise&bolge=darende`)
    const yan = page.locator('aside')
    await expect(yan.getByText(R.checklistParent)).toBeVisible()
    await expect(yan.getByText(R.checklistHousing)).toHaveCount(0)
    await tiklaVeAdreseBak(page, () => program(page, /Üniversite Öğrenci Programı/).click(), /program=universite/)
    await expect(yan.getByText(R.checklistHousing)).toBeVisible()
    await expect(yan.getByText(R.checklistParent)).toHaveCount(0)
    await expect(yan.getByText('Barınma ihtiyacınızı kayıt görüşmesinde belirtebilirsiniz.')).toBeVisible()
    // Barınma vaadi yok: kapasite, ücret, yurt
    await expect(page.locator('main')).not.toContainText(/(^|[s(])(yurt|kapasite|ücretsiz)/i)
  })

  test('kayit: program seçimi klavyeyle (ok tuşları, tek sekme durağı)', async ({ page }) => {
    await ac(page)
    const kuran = program(page, /Kur'an-ı Kerim Eğitimi/)
    await expect(page.locator('[role="radio"][tabindex="0"]')).toHaveCount(1)
    await expect(async () => {
      await kuran.focus()
      await page.keyboard.press('ArrowRight')
      await expect(program(page, /Üniversite Öğrenci Programı/)).toHaveAttribute('aria-checked', 'true', { timeout: 2_000 })
    }).toPass({ timeout: 30_000 })
    await expect(program(page, /Üniversite Öğrenci Programı/)).toBeFocused()
    await page.keyboard.press('End')
    await expect(program(page, /Lise Gençlik Programı/)).toHaveAttribute('aria-checked', 'true')
  })

  test('kayit: yer tutucu numara bağlantısız ama görünür (WhatsApp ve Ara)', async ({ page }) => {
    await ac(page)
    const kart = page.locator('article').filter({ hasText: R.readyMessage }).first()
    const yaz = kart.getByRole('button', { name: R.writeWhatsapp })
    await expect(yaz).toBeVisible()
    await expect(yaz).toHaveAttribute('aria-disabled', 'true')
    await expect(kart.getByRole('button', { name: R.call })).toHaveAttribute('aria-disabled', 'true')
    await expect(kart.getByRole('link', { name: R.writeWhatsapp })).toHaveCount(0)
  })
})

test.describe('kayit · genel iletişim, SSS ve gezinme', () => {
  test('kayit: genel iletişim dört yol, mini harita, ziyaret saatleri; konum yalnızca yönlendirmeyle', async ({ page }) => {
    await ac(page)
    const bolum = page.locator('#iletisim')
    for (const baslik of [R.wayPhone, R.wayWhatsapp, R.wayEmail, R.wayLocation]) await expect(bolum.getByText(baslik, { exact: true })).toBeVisible()
    await expect(bolum.getByText(R.hoursTitle)).toBeVisible()
    await expect(bolum.getByText('Hafta içi')).toBeVisible()
    // Konum kutusu ve "Haritada Aç" düğmesi: ikisi de yalnızca sunucudaki yönlendirmeye gider (yeni sekme)
    const haritalar = bolum.locator('a[href="/api/harita/merkez"]')
    await expect(haritalar).toHaveCount(2)
    for (const h of await haritalar.all()) {
      await expect(h).toHaveAttribute('target', '_blank')
      await expect(h).toHaveAttribute('rel', /nofollow/)
    }
    await expect(bolum.getByRole('link', { name: tr.actions.openInMapsTitle, exact: true })).toBeVisible()
    await expect(bolum.locator('svg[aria-hidden="true"] path').first()).toBeAttached()
  })

  test('kayit: sık sorulanlar panelden gelir; ilk soru açık; FAQPage yapısal verisi', async ({ page }) => {
    await ac(page)
    const detaylar = page.locator('#sss details')
    await expect(detaylar).toHaveCount(5)
    await expect(detaylar.first()).toHaveAttribute('open', '')
    await expect(detaylar.nth(1)).not.toHaveAttribute('open', '')
    await detaylar.nth(3).locator('summary').click()
    await expect(detaylar.nth(3)).toHaveAttribute('open', '')
    const ld = await page.locator('script[type="application/ld+json"]').allTextContents()
    const faq = ld.map((m) => JSON.parse(m) as { '@type': string; mainEntity?: { name: string; acceptedAnswer: { text: string } }[] }).find((m) => m['@type'] === 'FAQPage')
    // Seed'deki yer tutuculu iki cevap (ücret, belgeler) yapılandırılmış veriye girmez
    expect(faq?.mainEntity).toHaveLength(3)
    expect(faq?.mainEntity?.[0]?.name).toBe('Kayıt için form doldurmam gerekir mi?')
    expect(faq?.mainEntity?.[0]?.acceptedAnswer.text).toContain('form yoktur')
  })

  test('kayit: medrese çağrı kutusu Medreseler sayfasına, başlık düğmeleri bölümlere gider', async ({ page }) => {
    await ac(page)
    await expect(page.locator('#sss').getByRole('link', { name: R.findAction })).toHaveAttribute('href', '/tr/medreseler')
    await expect(page.locator('main').getByRole('link', { name: R.registerCta })).toHaveAttribute('href', '#kayit')
    await expect(page.locator('main').getByRole('link', { name: R.generalCta })).toHaveAttribute('href', '#iletisim')
    const gezinme = page.getByRole('navigation', { name: tr.nav.pageSections })
    for (const [ad, id] of [[R.subnav.register, 'kayit'], [R.subnav.general, 'iletisim'], [R.subnav.faq, 'sss']] as const) {
      await expect(gezinme.getByRole('link', { name: ad })).toHaveAttribute('href', `#${id}`)
    }
    // Sağdaki "WhatsApp Hattı": genel hat yer tutucu olduğundan bağlantısız ama görünür (masaüstü)
    if ((page.viewportSize()?.width ?? 1440) > 700) await expect(gezinme.getByRole('button', { name: R.subnav.whatsappLine })).toBeVisible()
  })

  test('kayit: sayfa içi gezinme bölüme kaydırır', async ({ page }) => {
    await ac(page)
    await page.getByRole('navigation', { name: tr.nav.pageSections }).getByRole('link', { name: R.subnav.faq }).click()
    await expect(page.locator('#sss')).toBeInViewport()
  })
})

test.describe('kayit · dil, taşma ve gizlilik', () => {
  test('kayit: yatay taşma yok (Türkçe)', async ({ page }) => {
    await ac(page)
    expect(await tasma(page)).toBeLessThanOrEqual(0)
    await ac(page, `${SAYFA}?program=lise&bolge=diger`)
    expect(await tasma(page)).toBeLessThanOrEqual(0)
  })

  test('kayit: Arapça sayfa sağdan sola; hazır mesaj Arapça; taşma yok', async ({ page }) => {
    await ac(page, '/ar/kayit-ve-iletisim')
    await expect(page.locator('html')).toHaveAttribute('dir', 'rtl')
    const mesaj = ar.whatsapp.register.replace('{program}', 'تعليم القرآن الكريم').replace('{bolge}', ar.regions.merkez)
    await expect(page.getByText(mesaj)).toBeVisible()
    // Telefon, WhatsApp ve e-posta değerleri sol-sağ yalıtılır (Arapçada aynalanmaz)
    await expect(page.locator('#iletisim bdi[dir="ltr"]')).toHaveCount(3)
    expect(await tasma(page)).toBeLessThanOrEqual(0)
  })

  test('kayit: HTML ve RSC verisinde koordinat ve açık adres yok', async ({ request }) => {
    const kayitlar = medreseler.kayitlar as unknown as { location?: { lat: number; lng: number } }[]
    const konumlar = kayitlar.flatMap((k) => (k.location ? [k.location] : []))
    expect(konumlar.length).toBeGreaterThan(0)
    for (const adres of [SAYFA, `${SAYFA}?program=lise&bolge=darende`, '/ar/kayit-ve-iletisim']) {
      const html = await (await request.get(adres)).text()
      for (const { lat, lng } of konumlar) {
        // Tam değerler ve kısaltılmış (ilk 4 ondalık) değerler
        for (const v of [lat, lng]) {
          expect(html).not.toContain(String(v))
          expect(html).not.toContain(v.toFixed(4))
        }
      }
      expect(html).not.toMatch(/google\.com\/maps|maps\.apple\.com|geo:/)
    }
  })
})
