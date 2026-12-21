import { expect, test, type BrowserContext, type Locator, type Page } from '@playwright/test'
import ar from '../../src/messages/ar.json' with { type: 'json' }
import en from '../../src/messages/en.json' with { type: 'json' }
import ku from '../../src/messages/ku.json' with { type: 'json' }
import tr from '../../src/messages/tr.json' with { type: 'json' }
import zza from '../../src/messages/zza.json' with { type: 'json' }
import medreseler from '../../seed/medreseler.json' with { type: 'json' }
import { haversineKm, kmYuvarla } from '../../src/lib/mesafe'

// Medreseler sayfası, medrese paneli, Haritada aç ve Bana en yakın (docs/04-sayfalar/05-medreseler.md). Başlıklar "medreseler" ile başlar
// (`pnpm test:e2e --grep medreseler`). Sunucu: `pnpm start:test` (VISUAL_TEST=1, sabit an 27.10.2026 16.28, görsel test verisi); hızlı turda
// `GORSEL_DEV=1` ile `pnpm dev:test` (3000). Salt okunur: veritabanı değiştirilmez. Hız sınırı sayaçları (/api/en-yakin dakikada 10, /api/harita 20;
// geliştirmede ortak "yerel" kovası) tüketilmesin diye her istek kendi `x-forwarded-for` değerini taşır; hız sınırının kendisi bütünleşik testtedir.
const SABIT_AN = new Date('2026-10-27T16:28:00+03:00')
const SAYFA = '/tr/medreseler'

test.describe.configure({ timeout: 90_000 })
expect.configure({ timeout: 15_000 })

type Kayit = { slug: string; name: { tr: string }; district: string; location?: { lat: number; lng: number } }
const KAYITLAR = medreseler.kayitlar as unknown as Kayit[]
const KONUMLAR = KAYITLAR.filter((k) => k.location).map((k) => ({ slug: k.slug, ...k.location! }))
const AD = (slug: string) => KAYITLAR.find((k) => k.slug === slug)!.name.tr

// Liste sırası (seed `order`): Vakıf Merkezi, Yeşilyurt, Gençlik, Darende, Akçadağ, Doğanşehir, Hekimhan
const VARSAYILAN_SIRA = ['merkez', 'yesilyurt', 'genclik', 'darende', 'akcadag', 'dogansehir', 'hekimhan']
const GUN_ADLARI = tr.days.long
const GUN_SIRASI = [GUN_ADLARI.pzt, GUN_ADLARI.sal, GUN_ADLARI.car, GUN_ADLARI.per, GUN_ADLARI.cum, GUN_ADLARI.cmt, GUN_ADLARI.paz]
// Haritadaki ilçe yolları ilçe koduna göre alfabetik: akcadag, arapgir, arguvan, battalgazi, darende, dogansehir, doganyol, hekimhan, kale, …
const YOL = { hekimhan: 7, kale: 8 } as const

const ANDROID = 'Mozilla/5.0 (Linux; Android 14; Pixel 7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Mobile Safari/537.36'
const IPHONE = 'Mozilla/5.0 (iPhone; CPU iPhone OS 17_4 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.4 Mobile/15E148 Safari/604.1'

const telefonMu = (page: Page) => (page.viewportSize()?.width ?? 1440) <= 700
const tasma = (page: Page) => page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth)
const gecmisUzunlugu = (page: Page) => page.evaluate(() => window.history.length)

// Sayfa açılır ve istemci bileşeni bağlanana kadar beklenir. Suspense yedeği (ISR HTML'i) salt okunur bir arama kutusu çizer; gerçek bileşen
// bağlanınca kutu `readonly` olmaz, bu yüzden kesin sinyal budur. Yine de etkileşimler `tikla` ile yeniden denenir.
async function ac(page: Page, adres: string = SAYFA) {
  await page.clock.setFixedTime(SABIT_AN)
  const yanit = await page.goto(adres)
  await page.waitForFunction(
    () => {
      const oge = document.querySelector('main input[type="search"]:not([readonly])')
      return oge !== null && Object.keys(oge).some((k) => k.startsWith('__reactProps'))
    },
    undefined,
    { timeout: 60_000 },
  )
  return yanit
}

async function acAnaSayfa(page: Page) {
  await page.clock.setFixedTime(SABIT_AN)
  await page.goto('/tr')
  await page.waitForFunction(() => {
    const oge = document.querySelector('#medreseler button')
    return oge !== null && Object.keys(oge).some((k) => k.startsWith('__reactProps'))
  })
}

/** İstemci bağlanmadan yapılan tıklama kaybolabilir: tıkla + sonucu bekle, olmazsa yeniden dene. */
async function tikla(dugme: Locator, sonuc: () => Promise<void>) {
  await expect(async () => {
    await dugme.click({ timeout: 2_000 })
    await sonuc()
  }).toPass({ timeout: 20_000, intervals: [250, 500, 1_000] })
}

const KISA = { timeout: 1_500 }

// ---- Seçiciler --------------------------------------------------------------------------------------------------------------------
const kartlar = (page: Page) => page.locator('main article[data-medrese]')
const kartSirasi = (page: Page) => kartlar(page).evaluateAll((l) => l.map((e) => (e as HTMLElement).dataset.medrese ?? ''))
const kart = (page: Page, slug: string) => page.locator(`main article[data-medrese="${slug}"]`)
const arama = (page: Page) => page.getByRole('searchbox', { name: tr.madrasas.searchLabel })
const cipGrubu = (page: Page) => page.getByRole('group', { name: tr.districts.selection })
const cip = (page: Page, ad: string) => cipGrubu(page).getByRole('button', { name: ad, exact: true })
const yakinDugmesi = (page: Page) => page.getByRole('button', { name: tr.madrasas.near, exact: true })
const harita = (page: Page) => page.locator('main svg:has(> g > path)').first()
const haritaKarti = (page: Page) => harita(page).locator('xpath=..')
const yol = (page: Page, sira: number) => harita(page).locator('> g:first-child > path').nth(sira)
const buHafta = (page: Page) => page.getByRole('heading', { level: 3, name: tr.madrasas.thisWeek }).locator('xpath=../..')
const buHaftaSatirlari = (page: Page) => buHafta(page).getByRole('listitem')
const panel = (page: Page) => page.locator('dialog[open]')
const panelBolumu = (page: Page, baslik: string) => panel(page).locator('section').filter({ has: page.getByRole('heading', { level: 3, name: baslik, exact: true }) })

// ---- Konum yardımcıları -----------------------------------------------------------------------------------------------------------
let ipSayaci = 0
const bagimsizIp = () => `203.0.${test.info().parallelIndex % 250}.${(++ipSayaci % 250) + 1}`

/** Sayfanın `/api/en-yakin` istekleri gerçek uç noktaya gider, ama ortak "yerel" hız kovasını tüketmez. */
async function enYakinBagimsiz(page: Page) {
  await page.route('**/api/en-yakin', (route) => route.continue({ headers: { ...route.request().headers(), 'x-forwarded-for': bagimsizIp() } }))
}

async function konumVer(context: BrowserContext, lat: number, lng: number) {
  await context.grantPermissions(['geolocation'])
  await context.setGeolocation({ latitude: lat, longitude: lng })
}

/** `getCurrentPosition` çağrılarını sayar; `red` kipinde izin reddi taklit edilir. */
async function konumIzle(page: Page, kip: 'gercek' | 'red') {
  await page.addInitScript((k) => {
    const w = window as unknown as { __konumCagrisi: number }
    w.__konumCagrisi = 0
    const cografya = navigator.geolocation
    const orijinal = cografya.getCurrentPosition.bind(cografya)
    cografya.getCurrentPosition = (basari, hata, secenek) => {
      w.__konumCagrisi += 1
      if (k === 'red') hata?.({ code: 1, message: 'izin yok', PERMISSION_DENIED: 1, POSITION_UNAVAILABLE: 2, TIMEOUT: 3 } as GeolocationPositionError)
      else orijinal(basari, hata, secenek)
    }
  }, kip)
}
const konumCagrilari = (page: Page) => page.evaluate(() => (window as unknown as { __konumCagrisi: number }).__konumCagrisi)

/** Beklenen sıra ve etiketler: sunucudaki hesapla aynı formül (Haversine, tam sayı km, eşitlikte kısa ad). */
function beklenenYakin(lat: number, lng: number) {
  return KONUMLAR.map((m) => ({ slug: m.slug, km: haversineKm({ lat, lng }, m) }))
    .sort((a, b) => a.km - b.km || a.slug.localeCompare(b.slug))
    .map((m) => ({ slug: m.slug, km: kmYuvarla(m.km) }))
}
/** Düğme açma/kapama gibi çalışır: yeniden denemeli `tikla` kullanılamaz (ikinci tıklama sıralamayı kaldırırdı). İstemci `ac` ile bağlanmıştır. */
const yakinaBas = (page: Page) => yakinDugmesi(page).click()
const mesafeEtiketi = (km: number) => (km === 0 ? tr.madrasas.distanceUnder1 : tr.madrasas.distance.replace('{km}', String(km)))

async function mesafeleriDogrula(page: Page, beklenen: { slug: string; km: number }[]) {
  await expect.poll(() => kartSirasi(page)).toEqual(beklenen.map((b) => b.slug))
  for (const b of beklenen) await expect(kart(page, b.slug)).toContainText(mesafeEtiketi(b.km))
}

// ---------------------------------------------------------------------------------------------------------------------------------
test.describe('medreseler · yapı', () => {
  test('medreseler: h1, 7 kart, ilçe çipleri, harita, "Bu hafta medreselerde" ve bilgi kutusu', async ({ page }) => {
    await ac(page)
    await expect(page.locator('h1')).toHaveCount(1)
    await expect(page.locator('h1')).toHaveText(tr.madrasas.title)
    await expect(page.locator('main')).not.toContainText(/undefined|NaN|\[object/)
    await expect(page.getByRole('navigation', { name: tr.nav.breadcrumb }).getByRole('link', { name: tr.nav.home })).toHaveAttribute('href', '/tr')

    await expect(kartlar(page)).toHaveCount(7)
    expect(await kartSirasi(page)).toEqual(VARSAYILAN_SIRA)

    // Tümü + 13 ilçe, Tümü seçili
    await expect(cipGrubu(page).getByRole('button')).toHaveCount(14)
    await expect(cip(page, tr.districts.all)).toHaveAttribute('aria-pressed', 'true')
    await expect(cip(page, 'Hekimhan')).toHaveAttribute('aria-pressed', 'false')
    await expect(arama(page)).toHaveAttribute('placeholder', tr.madrasas.searchPlaceholder)
    await expect(yakinDugmesi(page)).toHaveAttribute('aria-pressed', 'false')

    // Her kartta: Medreseyi İncele · Haritada aç (yönlendirme adresi) · Ara
    for (const slug of VARSAYILAN_SIRA) {
      const k = kart(page, slug)
      await expect(k.getByRole('button', { name: tr.madrasas.inspect })).toBeVisible()
      const haritaBaglantisi = k.locator(`a[href="/api/harita/${slug}"]`)
      await expect(haritaBaglantisi).toHaveCount(1)
      await expect(haritaBaglantisi).toHaveAttribute('target', '_blank')
      await expect(haritaBaglantisi).toHaveAttribute('rel', /nofollow/)
    }
    await expect(kart(page, 'merkez')).toContainText('[Mahalle] Mah. · Battalgazi')
    await expect(kart(page, 'merkez')).toContainText('Umumi ders · Kur\'an-ı Kerim')
    await expect(kart(page, 'merkez')).toContainText('Salı 20.00')

    await expect(harita(page)).toBeVisible()
    await expect(page.getByText(tr.map.attribution)).toBeVisible()
    await expect(buHafta(page)).toBeVisible()
    await expect(buHaftaSatirlari(page)).toHaveCount(5)
    await expect(buHafta(page).getByRole('link', { name: tr.madrasas.allPrograms })).toHaveAttribute('href', '/tr/programlar')
    await expect(page.getByText(tr.madrasas.visitTitle)).toBeVisible()
    await expect(page.locator('main a[href="/tr/kayit-ve-iletisim#iletisim"]').filter({ hasText: tr.madrasas.visitContact })).toBeVisible()
  })

  test('medreseler: yerleşim — telefonda harita kartların önünde, masaüstünde sağ sütunda', async ({ page }) => {
    await ac(page)
    const k = async (l: Locator) => (await l.boundingBox())!
    const ilkKart = await k(kartlar(page).first())
    const sonKart = await k(kartlar(page).last())
    const h = await k(haritaKarti(page))
    const bu = await k(buHafta(page))
    const cipler = await k(cipGrubu(page))
    const ziyaret = await k(page.getByText(tr.madrasas.visitTitle))

    if (telefonMu(page)) {
      // araçlar → çipler → harita → kartlar → Bu hafta → bilgi kutusu
      expect(cipler.y + cipler.height).toBeLessThanOrEqual(h.y + 1)
      expect(h.y + h.height).toBeLessThanOrEqual(ilkKart.y + 1)
      expect(sonKart.y + sonKart.height).toBeLessThanOrEqual(bu.y + 1)
      expect(bu.y + bu.height).toBeLessThanOrEqual(ziyaret.y + 1)
      // Tek sütun: harita ve kartlar aynı sütunda
      expect(Math.abs(h.x - ilkKart.x)).toBeLessThanOrEqual(2)
    } else {
      // İki sütun: liste solda, harita + Bu hafta + bilgi kutusu sağda
      expect(h.x).toBeGreaterThanOrEqual(ilkKart.x + ilkKart.width)
      expect(bu.x).toBeGreaterThanOrEqual(ilkKart.x + ilkKart.width)
      expect(ziyaret.x).toBeGreaterThanOrEqual(ilkKart.x + ilkKart.width)
      expect(h.y + h.height).toBeLessThanOrEqual(bu.y + 1)
      expect(bu.y + bu.height).toBeLessThanOrEqual(ziyaret.y + 1)
      expect(Math.abs(h.y - ilkKart.y)).toBeLessThanOrEqual(40)
    }
    expect(await tasma(page)).toBeLessThanOrEqual(0)
  })

  test('medreseler: Bu hafta — kalan ilk 5 oturum (27 Ekim Salı akşamından), tarih rozeti, tür, başlık, "Medrese · saat"', async ({ page }) => {
    await ac(page)
    const satirlar = buHaftaSatirlari(page)
    const beklenen = [
      { gun: '27', kisa: 'Sal', baslik: "Risale-i Nur'da İman ve Ahlak", meta: 'Vakıf Merkezi · 20.00', slug: 'risale-i-nurda-iman-ve-ahlak' },
      { gun: '28', kisa: 'Çar', baslik: "Mahalle Dersi: Sözler'den Okumalar", meta: 'Yeşilyurt Medresesi · 19.30', slug: 'mahalle-dersi-sozler-yesilyurt' },
      { gun: '30', kisa: 'Cum', baslik: 'Gençlik Buluşması: Kitap Okuma Halkası', meta: 'Gençlik Medresesi · 19.30', slug: 'genclik-bulusmasi-kitap-okuma-halkasi' },
      { gun: '30', kisa: 'Cum', baslik: 'Hekimhan Mahalle Dersi', meta: 'Hekimhan Ders Halkası · 19.30', slug: 'hekimhan-mahalle-dersi' },
      { gun: '31', kisa: 'Cmt', baslik: "Kur'an-ı Kerim: Tecvid Grubu", meta: 'Vakıf Merkezi · 10.00', slug: 'kuran-i-kerim-tecvid-grubu' },
    ]
    await expect(satirlar).toHaveCount(beklenen.length)
    for (const [i, b] of beklenen.entries()) {
      const satir = satirlar.nth(i)
      await expect(satir).toContainText(b.gun)
      await expect(satir).toContainText(b.kisa)
      await expect(satir).toContainText(b.baslik)
      await expect(satir).toContainText(b.meta)
      await expect(satir.getByRole('link')).toHaveAttribute('href', `/tr/programlar?ders=${b.slug}`)
    }
    // 26 Ekim Pazartesi dersi geçti; 29 Ekim'de ders yok
    await expect(buHafta(page)).not.toContainText("Lem'alar")
  })
})

// ---------------------------------------------------------------------------------------------------------------------------------
test.describe('medreseler · arama ve ilçe süzgeci', () => {
  test('medreseler: arama Türkçe karakter ve büyük-küçük harf duyarsız', async ({ page }) => {
    await ac(page)
    const dene = async (q: string, beklenen: string[]) => {
      await arama(page).fill(q)
      await expect.poll(() => kartSirasi(page), { message: `arama: ${q}` }).toEqual(beklenen)
    }
    await dene('yesilyurt', ['yesilyurt', 'genclik']) // ad (Yeşilyurt Medresesi) ve ilçe (Gençlik Medresesi)
    await dene('GENCLIK', ['genclik'])
    await dene('GENÇLİK', ['genclik'])
    await dene('Dogansehir', ['dogansehir'])
    await dene('DOĞANŞEHİR', ['dogansehir'])
    await dene('akcadag', ['akcadag'])
    await dene('Ders Halkası', ['hekimhan'])
    await dene('', VARSAYILAN_SIRA)
    // Arama adrese yazılır (geçmişe kayıt eklemeden)
    const uzunluk = await gecmisUzunlugu(page)
    await arama(page).fill('darende')
    await expect(page).toHaveURL(/\/tr\/medreseler\?q=darende$/)
    expect(await gecmisUzunlugu(page)).toBe(uzunluk)
    await expect(kartlar(page)).toHaveCount(1)
  })

  test('medreseler: arama ilçe çipiyle birlikte çalışır; sonuç yoksa "Aramanızla eşleşen medrese bulunamadı."', async ({ page }) => {
    await ac(page)
    await tikla(cip(page, 'Yeşilyurt'), () => expect(page).toHaveURL(/\?ilce=yesilyurt$/, KISA))
    await expect(cip(page, 'Yeşilyurt')).toHaveAttribute('aria-pressed', 'true')
    await expect.poll(() => kartSirasi(page)).toEqual(['yesilyurt', 'genclik'])

    await arama(page).fill('genclik')
    await expect.poll(() => kartSirasi(page)).toEqual(['genclik'])
    await arama(page).fill('darende') // Darende medresesi var ama Yeşilyurt seçili
    await expect(kartlar(page)).toHaveCount(0)
    await expect(page.getByText(tr.madrasas.emptySearch)).toBeVisible()
    await expect(page.getByText('için ders programı hazırlanıyor')).toHaveCount(0)

    await arama(page).fill('')
    await expect.poll(() => kartSirasi(page)).toEqual(['yesilyurt', 'genclik'])
    await arama(page).fill('zzzzzz')
    await expect(page.getByText(tr.madrasas.emptySearch)).toBeVisible()
  })

  test('medreseler: medresesi olmayan ilçe — "için ders programı hazırlanıyor" ve WhatsApp\'tan bilgi alın', async ({ page }, testInfo) => {
    await ac(page)
    await tikla(cip(page, 'Kale'), () => expect(page).toHaveURL(/\?ilce=kale$/, KISA))
    await expect(kartlar(page)).toHaveCount(0)
    const metin = tr.madrasas.emptyDistrict.replace('{district}', 'Kale')
    await expect(page.getByText(metin)).toBeVisible()
    await expect(page.getByText(tr.madrasas.emptySearch)).toHaveCount(0)
    await expect(page.getByText(tr.madrasas.noWeek)).toBeVisible()

    // Genel hattın numarası panel verisidir (seed'de yer tutucu: bağlantı çizilmez, "undefined" görünmez). Numara varsa hazır mesajla wa.me.
    const baglanti = page.getByRole('link', { name: tr.madrasas.emptyDistrictAction })
    if ((await baglanti.count()) === 0) {
      testInfo.annotations.push({ type: 'not', description: 'Genel WhatsApp numarası seed\'de yer tutucu: "WhatsApp\'tan bilgi alın" bağlantısı çizilmedi (birim testlerinde kapsanır).' })
    } else {
      const href = (await baglanti.getAttribute('href'))!
      expect(href).toMatch(/^https:\/\/wa\.me\/\d{11,13}\?text=/)
      expect(decodeURIComponent(href.split('?text=')[1]!)).toBe(tr.whatsapp.district.replace('{district}', 'Kale'))
      await expect(baglanti).toHaveAttribute('target', '_blank')
    }
    await expect(page.locator('main')).not.toContainText(/undefined|NaN|\[object/)
  })
})

// ---------------------------------------------------------------------------------------------------------------------------------
test.describe('medreseler · harita ve çipler eşzamanlı', () => {
  test('medreseler: haritada ilçeye dokunmak çipi, listeyi ve Bu hafta\'yı değiştirir; tekrar dokunmak Tümü\'ne döner', async ({ page }) => {
    await ac(page)
    await expect(buHaftaSatirlari(page)).toHaveCount(5)

    await yol(page, YOL.hekimhan).dispatchEvent('click')
    await expect(page).toHaveURL(/\/tr\/medreseler\?ilce=hekimhan$/)
    await expect(cip(page, 'Hekimhan')).toHaveAttribute('aria-pressed', 'true')
    await expect(cip(page, tr.districts.all)).toHaveAttribute('aria-pressed', 'false')
    await expect.poll(() => kartSirasi(page)).toEqual(['hekimhan'])
    await expect(buHaftaSatirlari(page)).toHaveCount(1)
    await expect(buHaftaSatirlari(page).first()).toContainText('Hekimhan Mahalle Dersi')
    await expect(buHaftaSatirlari(page).first()).toContainText('30')
    await expect(buHaftaSatirlari(page).first()).toContainText('Cum')
    await expect(buHafta(page).getByRole('link', { name: tr.madrasas.allPrograms })).toHaveAttribute('href', '/tr/programlar?ilce=hekimhan')

    await yol(page, YOL.hekimhan).dispatchEvent('click')
    await expect(page).toHaveURL(/\/tr\/medreseler$/)
    await expect(cip(page, tr.districts.all)).toHaveAttribute('aria-pressed', 'true')
    await expect(kartlar(page)).toHaveCount(7)
    await expect(buHaftaSatirlari(page)).toHaveCount(5)
  })

  test('medreseler: çip seçimi listeyi ve Bu hafta\'yı süzer (Yeşilyurt: 2 medrese, haftanın 3 oturumu); medresesiz ilçede "ders bulunmuyor"', async ({ page }) => {
    await ac(page)
    await tikla(cip(page, 'Yeşilyurt'), () => expect(page).toHaveURL(/\?ilce=yesilyurt$/, KISA))
    await expect.poll(() => kartSirasi(page)).toEqual(['yesilyurt', 'genclik'])
    await expect(buHaftaSatirlari(page)).toHaveCount(3)
    await expect(buHafta(page)).toContainText("Sözler'den Okumalar")
    await expect(buHafta(page)).toContainText('Gençlik Buluşması')
    await expect(buHafta(page)).toContainText('Üniversiteliler Sabah Sohbeti')

    // Haritadan medresesiz ilçe (Kale)
    await yol(page, YOL.kale).dispatchEvent('click')
    await expect(cip(page, 'Kale')).toHaveAttribute('aria-pressed', 'true')
    await expect(kartlar(page)).toHaveCount(0)
    await expect(buHafta(page)).toContainText(tr.madrasas.noWeek)
    await expect(buHaftaSatirlari(page)).toHaveCount(0)

    await tikla(cip(page, tr.districts.all), () => expect(page).toHaveURL(/\/tr\/medreseler$/, KISA))
    await expect(kartlar(page)).toHaveCount(7)
  })

  test('medreseler: ilçe süzgeci adresle gelince aynı görünüm; geçmişe kayıt eklenmez', async ({ page }) => {
    await page.goto('/tr')
    await ac(page, `${SAYFA}?ilce=darende`)
    await expect(cip(page, 'Darende')).toHaveAttribute('aria-pressed', 'true')
    await expect.poll(() => kartSirasi(page)).toEqual(['darende'])
    const uzunluk = await gecmisUzunlugu(page)
    await tikla(cip(page, tr.districts.all), () => expect(page).toHaveURL(/\/tr\/medreseler$/, KISA))
    expect(await gecmisUzunlugu(page)).toBe(uzunluk)
    await page.goBack()
    await expect(page).toHaveURL(/\/tr$/)
  })
})

// ---------------------------------------------------------------------------------------------------------------------------------
test.describe('medreseler · medrese paneli', () => {
  test('medreseler: kart başlığı paneli açar — ?medrese=<kısa-ad>, diyalog adı "<ad> ayrıntıları", içerik sırası', async ({ page }) => {
    await ac(page)
    const baslik = kart(page, 'merkez').getByRole('heading', { level: 3 }).getByRole('button', { name: AD('merkez') })
    await tikla(baslik, () => expect(page).toHaveURL(/\/tr\/medreseler\?medrese=merkez$/, KISA))
    const p = page.getByRole('dialog', { name: tr.madrasas.panel.label.replace('{name}', AD('merkez')) })
    await expect(p).toBeVisible()
    await expect(p).toHaveAttribute('aria-modal', 'true')
    // Sayfa başlığı değişmez
    await expect(page.locator('h1')).toHaveText(tr.madrasas.title)

    await expect(p.getByRole('heading', { level: 2 })).toHaveText(AD('merkez'))
    await expect(p).toContainText('Battalgazi')
    await expect(p).toContainText(`[Mahalle] Mah. · Battalgazi`)
    await expect(p).toContainText(tr.madrasas.panel.locationNote)

    // Bölüm başlıkları ve sırası: BU MEDRESEDE → HAFTALIK PROGRAM → AYLIK VE DÖNEMLİK → FOTOĞRAFLAR → İLETİŞİM → kayıt bağlantısı
    const pn = tr.madrasas.panel
    const bolumler = [pn.services, pn.weekly, pn.monthly, pn.photos, pn.contact]
    await expect(p.getByRole('heading', { level: 3 })).toHaveText(bolumler)
    const yler: number[] = []
    for (const b of bolumler) yler.push((await p.getByRole('heading', { level: 3, name: b, exact: true }).boundingBox())!.y)
    expect([...yler].sort((a, b) => a - b)).toEqual(yler)
    const kayitBaglantisi = p.getByRole('link', { name: pn.registerLink })
    await expect(kayitBaglantisi).toHaveAttribute('href', '/tr/kayit-ve-iletisim')
    expect((await kayitBaglantisi.boundingBox())!.y).toBeGreaterThan(yler[yler.length - 1]!)

    // Eylemler: Haritada Aç · WhatsApp · Ara · Paylaş (yer tutucu numarada WhatsApp/Ara bağlantısız ama görünür)
    const ad = AD('merkez')
    const harita = p.getByRole('link', { name: tr.actions.mapsLabel.replace('{name}', ad) })
    await expect(harita).toHaveText(tr.actions.openInMapsTitle)
    await expect(harita).toHaveAttribute('href', '/api/harita/merkez')
    await expect(harita).toHaveAttribute('target', '_blank')
    await expect(harita).toHaveAttribute('rel', /nofollow/)
    await expect(p.getByLabel(tr.actions.whatsappLabel.replace('{name}', ad))).toBeVisible()
    await expect(p.getByLabel(tr.actions.callLabel.replace('{name}', ad))).toBeVisible()
    await expect(p.getByRole('button', { name: tr.actions.share })).toBeVisible()
    await expect(p.getByRole('button', { name: tr.actions.close })).toBeVisible()

    // BU MEDRESEDE: seed'deki hizmetler + "Sohbet ve ziyaret"
    const hizmetler = panelBolumu(page, pn.services)
    for (const metin of ['Haftalık umumi ders', 'Salı 20.00', 'Mahalle dersi', 'Pazartesi 19.30', pn.visitService]) await expect(hizmetler).toContainText(metin)

    // AYLIK VE DÖNEMLİK: yaklaşan aylık dersler + dönemlik programlar
    const aylik = panelBolumu(page, pn.monthly)
    for (const metin of ['Aylık Umumi Ders: Haşir Risalesi', "Kur'an-ı Kerim Kış Dönemi Açılışı", 'Bahar Dönemi Ders Halkaları']) await expect(aylik).toContainText(metin)

    // İLETİŞİM: üç satır
    const iletisim = panelBolumu(page, pn.contact)
    for (const etiket of [pn.responsible, pn.phone, pn.visit]) await expect(iletisim).toContainText(etiket)
    await expect(p).not.toContainText(/undefined|NaN|\[object/)
  })

  test('medreseler: "Medreseyi İncele" düğmesi de açar; haftalık programda 7 gün, dersi olmayan günde "Ders yok"', async ({ page }) => {
    await ac(page)
    const dugme = kart(page, 'merkez').getByRole('button', { name: tr.madrasas.inspect })
    await tikla(dugme, () => expect(page).toHaveURL(/\?medrese=merkez$/, KISA))
    await expect(panel(page)).toBeVisible()

    const satirlar = panelBolumu(page, tr.madrasas.panel.weekly).getByRole('listitem')
    await expect(satirlar).toHaveCount(7)
    for (const [i, gun] of GUN_SIRASI.entries()) await expect(satirlar.nth(i)).toContainText(gun)
    await expect(satirlar.nth(0)).toContainText("19.30")
    await expect(satirlar.nth(0)).toContainText("Mahalle Dersi: Lem'alar'dan Okumalar")
    await expect(satirlar.nth(1)).toContainText('20.00')
    await expect(satirlar.nth(1)).toContainText("Risale-i Nur'da İman ve Ahlak")
    await expect(satirlar.nth(1)).toContainText('Okunan eser: Sözler · Yirmi Üçüncü Söz')
    await expect(satirlar.nth(5)).toContainText('10.00')
    await expect(satirlar.nth(5)).toContainText("Kur'an-ı Kerim: Tecvid Grubu")
    for (const i of [2, 3, 4, 6]) await expect(satirlar.nth(i)).toContainText(tr.madrasas.panel.noLesson)
    await expect(panelBolumu(page, tr.madrasas.panel.weekly).getByText(tr.madrasas.panel.noLesson, { exact: true })).toHaveCount(4)
  })

  test('medreseler: Hekimhan paneli — bu haftanın istisnası: Perşembe "Ders yok", Cuma 19.30 (29 Ekim yerine ders yok sayılmaz)', async ({ page }) => {
    await ac(page, `${SAYFA}?medrese=hekimhan`)
    await expect(panel(page)).toBeVisible()
    await expect(panel(page)).toHaveAccessibleName(tr.madrasas.panel.label.replace('{name}', AD('hekimhan')))
    const satirlar = panelBolumu(page, tr.madrasas.panel.weekly).getByRole('listitem')
    await expect(satirlar).toHaveCount(7)
    await expect(satirlar.nth(3)).toContainText(GUN_ADLARI.per)
    await expect(satirlar.nth(3)).toContainText(tr.madrasas.panel.noLesson)
    await expect(satirlar.nth(3)).not.toContainText('19.30')
    await expect(satirlar.nth(4)).toContainText(GUN_ADLARI.cum)
    await expect(satirlar.nth(4)).toContainText('19.30')
    await expect(satirlar.nth(4)).toContainText('Hekimhan Mahalle Dersi')
    await expect(satirlar.nth(4)).toContainText('Okunan eser: Sözler')
    await expect(panelBolumu(page, tr.madrasas.panel.weekly).getByText(tr.madrasas.panel.noLesson, { exact: true })).toHaveCount(6)
    // Ders türetilmiş hizmet: medresenin düzenli günü (Perşembe 19.30) listelenir; iptal metni yok; aylık/dönemlik bölümü yoksa hiç çizilmez
    await expect(panelBolumu(page, tr.madrasas.panel.services)).toContainText('Perşembe 19.30')
    await expect(panel(page)).not.toContainText(/iptal/i)
    await expect(panel(page).getByRole('heading', { level: 3, name: tr.madrasas.panel.monthly, exact: true })).toHaveCount(0)
    await expect(panel(page).getByRole('link', { name: tr.actions.mapsLabel.replace('{name}', AD('hekimhan')) })).toHaveAttribute('href', '/api/harita/hekimhan')
  })

  test('medreseler: doğrudan ?medrese=merkez adresi paneli açık getirir; kart vurgulu', async ({ page }) => {
    await ac(page, `${SAYFA}?medrese=merkez`)
    await expect(panel(page)).toBeVisible()
    await expect(page.getByRole('dialog', { name: tr.madrasas.panel.label.replace('{name}', AD('merkez')) })).toBeVisible()
    await expect(page.locator('h1')).toHaveText(tr.madrasas.title)
    await expect(kartlar(page)).toHaveCount(7)
  })

  test('medreseler: bilinmeyen ?medrese= sessizce silinir, panel açılmaz, öteki parametreler kalır', async ({ page }) => {
    await ac(page, `${SAYFA}?medrese=yok-boyle-bir-medrese&ilce=hekimhan`)
    await expect(page).not.toHaveURL(/medrese=/)
    await expect(page).toHaveURL(/\/tr\/medreseler\?ilce=hekimhan$/)
    await expect(panel(page)).toHaveCount(0)
    await expect(page.locator('h1')).toHaveText(tr.madrasas.title)
  })

  test('medreseler: panel yerleşimi — masaüstünde sağdan 620 px, telefonda alttan tam genişlik (en çok %92)', async ({ page }) => {
    await ac(page, `${SAYFA}?medrese=merkez`)
    const p = panel(page)
    await expect(p).toBeVisible()
    const olcu = async () => {
      const kutu = (await p.boundingBox())!
      return { genislik: Math.round(kutu.width), yukseklik: Math.round(kutu.height), sol: Math.round(kutu.x), sag: Math.round(kutu.x + kutu.width), alt: Math.round(kutu.y + kutu.height) }
    }
    const gorunum = page.viewportSize()!
    if (telefonMu(page)) {
      // Açılış animasyonu bitince alt kenar görünüm altına oturur
      await expect.poll(async () => (await olcu()).alt).toBe(gorunum.height)
      const o = await olcu()
      expect(o.genislik).toBe(gorunum.width)
      expect(o.sol).toBe(0)
      expect(o.yukseklik).toBeLessThanOrEqual(Math.ceil(gorunum.height * 0.92) + 1)
      expect(o.yukseklik).toBeLessThan(gorunum.height)
    } else {
      await expect.poll(async () => gorunum.width - (await olcu()).sag).toBeLessThanOrEqual(20)
      const o = await olcu()
      expect(Math.abs(o.genislik - 620)).toBeLessThanOrEqual(2)
      expect(o.yukseklik).toBe(gorunum.height)
    }
  })

  test('medreseler: Esc paneli kapatır ve odak açan düğmeye döner', async ({ page }) => {
    await page.goto('/tr')
    await ac(page)
    const dugme = kart(page, 'yesilyurt').getByRole('button', { name: tr.madrasas.inspect })
    await tikla(dugme, () => expect(page).toHaveURL(/\?medrese=yesilyurt$/, KISA))
    await expect(panel(page)).toBeVisible()
    await expect(kart(page, 'yesilyurt')).toBeVisible()

    await page.keyboard.press('Escape')
    await expect(panel(page)).toHaveCount(0)
    await expect(page).toHaveURL(/\/tr\/medreseler$/)
    await expect(dugme).toBeFocused()
    // Sayfa içinde açılan panel geçmişe girer: geri tuşu siteden çıkarmaz
    await expect(page.locator('h1')).toHaveText(tr.madrasas.title)
  })

  test('medreseler: Kapat düğmesi paneli kapatır; geri tuşu paneli kapatır, ileri tuşu açar', async ({ page }) => {
    await ac(page)
    await tikla(kart(page, 'darende').getByRole('button', { name: tr.madrasas.inspect }), () => expect(page).toHaveURL(/\?medrese=darende$/, KISA))
    await expect(panel(page)).toBeVisible()
    await page.goBack()
    await expect(panel(page)).toHaveCount(0)
    await expect(page).toHaveURL(/\/tr\/medreseler$/)
    await page.goForward()
    await expect(panel(page)).toBeVisible()
    await expect(page).toHaveURL(/\?medrese=darende$/)

    await panel(page).getByRole('button', { name: tr.actions.close }).click()
    await expect(panel(page)).toHaveCount(0)
    await expect(page).toHaveURL(/\/tr\/medreseler$/)
  })

  test('medreseler: adresle gelinen panelde Esc parametreyi siler, siteden çıkarmaz', async ({ page }) => {
    await page.goto('/tr')
    await ac(page, `${SAYFA}?medrese=merkez`)
    await expect(panel(page)).toBeVisible()
    const uzunluk = await gecmisUzunlugu(page)
    await page.keyboard.press('Escape')
    await expect(panel(page)).toHaveCount(0)
    await expect(page).toHaveURL(/\/tr\/medreseler$/)
    expect(await gecmisUzunlugu(page)).toBe(uzunluk)
  })

  test('medreseler: panel açıkken ilçe süzgeci değişince ?medrese= korunur', async ({ page }) => {
    await ac(page, `${SAYFA}?medrese=merkez`)
    await expect(panel(page)).toBeVisible()
    // Panel kipli: arkadaki sayfa etkisizdir; tıklamayı doğrudan çipe göndeririz.
    await cip(page, 'Yeşilyurt').dispatchEvent('click')
    await expect(page).toHaveURL(/\?ilce=yesilyurt&medrese=merkez$/)
    await expect(panel(page)).toBeVisible()
  })

  test('medreseler: Paylaş — navigator.share yoksa bağlantı kopyalanır ve "Bağlantı kopyalandı" bildirilir', async ({ page }) => {
    await page.addInitScript(() => {
      Object.defineProperty(navigator, 'share', { value: undefined, configurable: true })
      Object.defineProperty(navigator, 'clipboard', {
        value: {
          writeText: async (metin: string) => {
            ;(window as unknown as { __pano: string }).__pano = metin
          },
        },
        configurable: true,
      })
    })
    await ac(page, `${SAYFA}?medrese=merkez`)
    const dugme = panel(page).getByRole('button', { name: tr.actions.share })
    const durum = panel(page).getByRole('status')
    await tikla(dugme, async () => {
      await expect(durum).toHaveText(tr.actions.linkCopied, KISA)
    })
    await expect(panel(page).getByRole('button', { name: tr.actions.linkCopied })).toBeVisible()
    const pano = await page.evaluate(() => (window as unknown as { __pano?: string }).__pano)
    expect(pano).toBe(page.url())
    expect(pano).toMatch(/\/tr\/medreseler\?medrese=merkez$/)
  })

  test('medreseler: Paylaş — navigator.share varsa "<ad> · Niyazi Mısri Kültür Vakfı" ve bağlantı paylaşılır', async ({ page }) => {
    await page.addInitScript(() => {
      Object.defineProperty(navigator, 'share', {
        value: async (veri: unknown) => {
          ;(window as unknown as { __paylasim: unknown }).__paylasim = veri
        },
        configurable: true,
      })
    })
    await ac(page, `${SAYFA}?medrese=merkez`)
    const dugme = panel(page).getByRole('button', { name: tr.actions.share })
    await tikla(dugme, async () => {
      const veri = await page.evaluate(() => (window as unknown as { __paylasim?: unknown }).__paylasim)
      expect(veri).toBeTruthy()
    })
    const veri = await page.evaluate(() => (window as unknown as { __paylasim: { url: string; title: string } }).__paylasim)
    expect(veri.title).toBe(`${AD('merkez')} · ${tr.meta.siteName}`)
    expect(veri.url).toBe(page.url())
  })

  test('medreseler: fotoğraf galerisi — büyük görünüm panel içinde açılır, Esc yalnızca görüntüleyiciyi kapatır, panel açık kalır', async ({ page }) => {
    await ac(page, `${SAYFA}?medrese=merkez`)
    const galeri = panelBolumu(page, tr.madrasas.panel.photos)
    const kucukler = galeri.locator('button[aria-haspopup="dialog"]')
    await expect(kucukler).toHaveCount(3)
    const goruntuleyici = panel(page).locator('[role="dialog"]')

    await tikla(kucukler.first(), () => expect(goruntuleyici).toHaveCount(1, KISA))
    await expect(goruntuleyici).toBeVisible()
    await expect(goruntuleyici.getByRole('button', { name: tr.actions.close })).toBeFocused()
    await expect(goruntuleyici.locator('img')).toHaveCount(1)
    // Görüntüleyici paneli (ve görünümü) kaplar
    const kutu = (await goruntuleyici.boundingBox())!
    expect(kutu.width).toBeGreaterThan(300)

    await page.keyboard.press('Escape')
    await expect(goruntuleyici).toHaveCount(0)
    await expect(panel(page)).toBeVisible()
    await expect(page).toHaveURL(/\?medrese=merkez$/)
    await expect(kucukler.first()).toBeFocused()

    // Kapat düğmesi de yalnızca görüntüleyiciyi kapatır; ikinci Esc paneli kapatır
    await tikla(kucukler.nth(1), () => expect(goruntuleyici).toHaveCount(1, KISA))
    await goruntuleyici.getByRole('button', { name: tr.actions.close }).click()
    await expect(goruntuleyici).toHaveCount(0)
    await expect(panel(page)).toBeVisible()
    await page.keyboard.press('Escape')
    await expect(panel(page)).toHaveCount(0)
  })
})

// ---------------------------------------------------------------------------------------------------------------------------------
test.describe('medreseler · Bana en yakın', () => {
  const MALATYA = { lat: 38.355, lng: 38.333 }
  const DARENDE = { lat: 38.5501, lng: 37.5034 }

  test('medreseler: izin verilince mesafeye göre sıralar, "≈ N km" etiketleri, ?yakin=1, tekrar basınca sıralama kalkar', async ({ page, context }) => {
    await konumVer(context, MALATYA.lat, MALATYA.lng)
    await konumIzle(page, 'gercek')
    await enYakinBagimsiz(page)
    await ac(page)
    // Önce bir ilçe seçili olsun: "Bana en yakın" süzgeci Tümü'ne döndürür
    await tikla(cip(page, 'Hekimhan'), () => expect(page).toHaveURL(/\?ilce=hekimhan$/, KISA))
    const beklenen = beklenenYakin(MALATYA.lat, MALATYA.lng)
    expect(beklenen.map((b) => b.slug)).not.toEqual(VARSAYILAN_SIRA) // sıralama gerçekten bir şey değiştiriyor

    const uzunluk = await gecmisUzunlugu(page)
    const yanit = page.waitForResponse((r) => r.url().endsWith('/api/en-yakin') && r.request().method() === 'POST')
    await yakinaBas(page)
    await expect(page).toHaveURL(/\/tr\/medreseler\?yakin=1$/)
    const sonuc = await yanit
    expect(sonuc.status()).toBe(200)
    // Gövde konumu gönderir; yanıt yalnızca slug ve km taşır
    expect(sonuc.request().postDataJSON()).toEqual({ lat: MALATYA.lat, lng: MALATYA.lng })
    const govde = (await sonuc.json()) as { slug: string; km: number }[]
    expect(govde.map((g) => g.slug)).toEqual(beklenen.map((b) => b.slug))
    for (const g of govde) expect(Object.keys(g).sort()).toEqual(['km', 'slug'])

    await expect(yakinDugmesi(page)).toHaveAttribute('aria-pressed', 'true')
    await expect(cip(page, tr.districts.all)).toHaveAttribute('aria-pressed', 'true')
    await mesafeleriDogrula(page, beklenen)
    await expect(kartlar(page)).toHaveCount(7)
    expect(await konumCagrilari(page)).toBe(1)
    expect(await gecmisUzunlugu(page)).toBe(uzunluk) // router.replace
    await expect(page.locator('main')).not.toContainText(/undefined|NaN|\[object/)

    // Tekrar basınca sıralama kalkar
    await yakinaBas(page)
    await expect(page).toHaveURL(/\/tr\/medreseler$/)
    await expect(yakinDugmesi(page)).toHaveAttribute('aria-pressed', 'false')
    await expect.poll(() => kartSirasi(page)).toEqual(VARSAYILAN_SIRA)
    await expect(kartlar(page).filter({ hasText: /≈|km'den yakın/ })).toHaveCount(0)
  })

  test('medreseler: Darende yakınında "1 km\'den yakın" etiketi ve ilk kart Darende Medresesi', async ({ page, context }) => {
    await konumVer(context, DARENDE.lat, DARENDE.lng)
    await konumIzle(page, 'gercek')
    await enYakinBagimsiz(page)
    await ac(page)
    await yakinaBas(page)
    await expect(page).toHaveURL(/\?yakin=1$/)
    const beklenen = beklenenYakin(DARENDE.lat, DARENDE.lng)
    expect(beklenen[0]).toEqual({ slug: 'darende', km: 0 })
    await mesafeleriDogrula(page, beklenen)
    await expect(kartlar(page).first()).toHaveAttribute('data-medrese', 'darende')
    await expect(kartlar(page).first()).toContainText(tr.madrasas.distanceUnder1)
    await expect(kartlar(page).nth(1)).toContainText('≈')
  })

  test('medreseler: sonuç sessionStorage\'da tutulur — ?yakin=1 ile yeniden açılınca konum sorulmadan uygulanır; depoda koordinat yok', async ({ page, context }) => {
    await konumVer(context, MALATYA.lat, MALATYA.lng)
    await konumIzle(page, 'gercek')
    await enYakinBagimsiz(page)
    await ac(page)
    await yakinaBas(page)
    await expect(page).toHaveURL(/\?yakin=1$/)
    const beklenen = beklenenYakin(MALATYA.lat, MALATYA.lng)
    await mesafeleriDogrula(page, beklenen)

    const depo = await page.evaluate(() => JSON.stringify(Object.fromEntries(Object.entries(sessionStorage))))
    for (const sayi of [MALATYA.lat, MALATYA.lng]) expect(depo).not.toContain(String(sayi))
    expect(depo).not.toMatch(/"(lat|lng)"/)

    // Aynı sekmede yeniden aç: taze sonuç uygulanır, konum çağrısı olmaz
    await ac(page, `${SAYFA}?yakin=1`)
    await mesafeleriDogrula(page, beklenen)
    expect(await konumCagrilari(page)).toBe(0)
    await expect(yakinDugmesi(page)).toHaveAttribute('aria-pressed', 'true')
  })

  test('medreseler: izin reddedilince "Konum izni verilmedi…" (aria-live), sıralama ve adres değişmez', async ({ page }) => {
    await konumIzle(page, 'red')
    await enYakinBagimsiz(page)
    await ac(page)
    const bolge = page.locator('main [aria-live="polite"]').filter({ hasText: tr.madrasas.nearDenied })
    await yakinaBas(page)
    await expect(bolge).toHaveCount(1)
    await expect(bolge.getByText(tr.madrasas.nearDenied)).toBeVisible()
    // Canlı bölge, metin gelmeden önce de DOM'daydı (sonradan eklenen metin duyurulur)
    await expect(page.locator('main [aria-live="polite"]').first()).toBeAttached()
    expect(await konumCagrilari(page)).toBeGreaterThanOrEqual(1)
    await expect(yakinDugmesi(page)).toHaveAttribute('aria-pressed', 'false')
    await expect(page).toHaveURL(/\/tr\/medreseler$/)
    expect(await kartSirasi(page)).toEqual(VARSAYILAN_SIRA)
    await expect(cip(page, 'Kale')).toBeVisible() // ilçe seçerek arama yolu açık
  })

  test('medreseler: ?yakin=1 ile açılışta konum kendiliğinden istenmez; düğmeye basılınca istenir', async ({ page, context }) => {
    await konumVer(context, MALATYA.lat, MALATYA.lng)
    await konumIzle(page, 'gercek')
    await enYakinBagimsiz(page)
    const istekler: string[] = []
    page.on('request', (r) => {
      if (r.url().includes('/api/en-yakin')) istekler.push(r.method())
    })
    await ac(page, `${SAYFA}?yakin=1`)
    // Bağlandıktan sonra: taze sonuç yok → sıralama yok, çağrı yok, düğme etkin değil
    await expect(yakinDugmesi(page)).toHaveAttribute('aria-pressed', 'false')
    await page.waitForLoadState('networkidle')
    expect(await konumCagrilari(page)).toBe(0)
    expect(istekler).toEqual([])
    expect(await kartSirasi(page)).toEqual(VARSAYILAN_SIRA)
    await expect(kartlar(page).filter({ hasText: /≈|km'den yakın/ })).toHaveCount(0)

    // Olumlu kontrol: düğmeye basış konumu ister ve sıralar
    await yakinaBas(page)
    await expect(yakinDugmesi(page)).toHaveAttribute('aria-pressed', 'true')
    expect(await konumCagrilari(page)).toBe(1)
    await mesafeleriDogrula(page, beklenenYakin(MALATYA.lat, MALATYA.lng))
  })

  test('medreseler: ana sayfadaki "Bana en yakın medreseyi bul" yalnızca telefonda görünür; izin → sıralı /medreseler?yakin=1', async ({ page, context }) => {
    await konumVer(context, MALATYA.lat, MALATYA.lng)
    await konumIzle(page, 'gercek')
    await enYakinBagimsiz(page)
    await acAnaSayfa(page)
    const dugme = page.getByRole('button', { name: tr.home.madrasas.near })
    if (!telefonMu(page)) {
      await expect(dugme).toBeHidden()
      return
    }
    await expect(dugme).toBeVisible()
    await dugme.click()
    await expect(page).toHaveURL(/\/tr\/medreseler\?yakin=1$/)
    await expect(page.locator('h1')).toHaveText(tr.madrasas.title)
    await mesafeleriDogrula(page, beklenenYakin(MALATYA.lat, MALATYA.lng))
    await expect(yakinDugmesi(page)).toHaveAttribute('aria-pressed', 'true')
    expect(await konumCagrilari(page)).toBe(1)
  })

  test('medreseler: ana sayfadan izin reddedilirse Medreseler sayfası açıklamayı gösterir', async ({ page }) => {
    test.skip(!telefonMu(page), 'ana sayfa düğmesi yalnızca telefonda')
    await konumIzle(page, 'red')
    await enYakinBagimsiz(page)
    await acAnaSayfa(page)
    await page.getByRole('button', { name: tr.home.madrasas.near }).click()
    await expect(page).toHaveURL(/\/tr\/medreseler\?yakin=1$/)
    await expect(page.getByText(tr.madrasas.nearDenied)).toBeVisible()
    expect(await kartSirasi(page)).toEqual(VARSAYILAN_SIRA)
  })

  test('medreseler: /api/en-yakin POST yanıtı yalnızca { slug, km }; koordinat yok, no-store', async ({ request }, testInfo) => {
    test.skip(testInfo.project.name !== 'masaustu', 'projeden bağımsız HTTP testi')
    const yanit = await request.post('/api/en-yakin', { data: MALATYA, headers: { 'x-forwarded-for': bagimsizIp() } })
    expect(yanit.status()).toBe(200)
    expect(yanit.headers()['cache-control']).toMatch(/no-store/)
    expect(yanit.headers()['x-robots-tag']).toMatch(/noindex/)
    const metin = await yanit.text()
    const govde = JSON.parse(metin) as { slug: string; km: number }[]
    expect(govde).toEqual(beklenenYakin(MALATYA.lat, MALATYA.lng))
    for (const g of govde) {
      expect(Object.keys(g).sort()).toEqual(['km', 'slug'])
      expect(Number.isInteger(g.km)).toBe(true)
    }
    for (const m of KONUMLAR) for (const sayi of [m.lat, m.lng]) expect(metin).not.toContain(String(sayi))
    expect(metin).not.toMatch(/"(lat|lng|latitude|longitude|location|coordinates)"/)

    // Kötü girdi: Türkiye dışı konum, eksik alan ve bozuk JSON 4xx
    const kotu = [
      request.post('/api/en-yakin', { data: { lat: 0, lng: 0 }, headers: { 'x-forwarded-for': bagimsizIp() } }),
      request.post('/api/en-yakin', { data: { lat: 38.3 }, headers: { 'x-forwarded-for': bagimsizIp() } }),
      request.post('/api/en-yakin', { data: '{bozuk', headers: { 'x-forwarded-for': bagimsizIp(), 'content-type': 'application/json' } }),
    ]
    for (const y of await Promise.all(kotu)) {
      expect(y.status()).toBeGreaterThanOrEqual(400)
      expect(y.status()).toBeLessThan(500)
    }
  })
})

// ---------------------------------------------------------------------------------------------------------------------------------
test.describe('medreseler · konum gizliliği ve Haritada aç', () => {
  // Saf HTTP testleri: proje başına tekrarlanmasın.
  test.beforeEach(({}, testInfo) => {
    test.skip(testInfo.project.name !== 'masaustu', 'projeden bağımsız HTTP testi')
  })

  const ANAHTAR = /\\?"(lat|lng|latitude|longitude|location|coordinates)\\?"\s*:/
  // Düz ve kaçışlı (JSON içinde JSON) biçimleriyle 5, 4 ve 3 ondalıklı koordinatlar; sayının parçası olan eşleşmeler (ör. 138.425…) sayılmaz.
  function sizinti(govde: string): string[] {
    const bulunan: string[] = []
    for (const m of KONUMLAR) {
      for (const sayi of [m.lat, m.lng]) {
        for (const ondalik of [5, 4, 3]) {
          const metin = sayi.toFixed(ondalik)
          const kalip = new RegExp(`(?<![\\d.])${metin.replace('.', '\\.')}(?!\\d)`)
          if (kalip.test(govde)) bulunan.push(`${m.slug}: ${metin}`)
        }
      }
    }
    return bulunan
  }

  test('medreseler: HTML ve RSC yanıtında medrese koordinatı ve konum anahtarı yok', async ({ request }) => {
    expect(KONUMLAR.length).toBeGreaterThan(0)
    for (const adres of [SAYFA, `${SAYFA}?medrese=merkez`, `${SAYFA}?yakin=1`, '/ar/medreseler', '/en/medreseler', '/ku/medreseler', '/zza/medreseler']) {
      const html = await (await request.get(adres)).text()
      const rsc = await (await request.get(adres, { headers: { RSC: '1', Accept: 'text/x-component' } })).text()
      for (const [ad, govde] of [['HTML', html], ['RSC', rsc]] as const) {
        expect(govde.length, `${adres} (${ad}) boş`).toBeGreaterThan(500)
        expect(govde, `${adres} (${ad}) anahtar`).not.toMatch(ANAHTAR)
        expect(sizinti(govde), `${adres} (${ad}) koordinat`).toEqual([])
      }
    }
    // Sayfa içi RSC akışı (self.__next_f) HTML'in içindedir: aynı denetim yukarıda; ayrıca akışın var olduğunu doğrula
    const html = await (await request.get(`${SAYFA}?medrese=merkez`)).text()
    expect(html).toContain('self.__next_f')
  })

  test('medreseler: yüklenen JS dosyalarında ve sayfa yanıtlarında koordinat yok (panel açık sayfa)', async ({ page }) => {
    const yanitlar: { url: string; yanit: import('@playwright/test').Response }[] = []
    page.on('response', (r) => {
      const tur = r.headers()['content-type'] ?? ''
      if (/javascript|json|html|x-component/.test(tur)) yanitlar.push({ url: r.url(), yanit: r })
    })
    await ac(page, `${SAYFA}?medrese=merkez`)
    await expect(panel(page)).toBeVisible()
    await page.waitForLoadState('networkidle')
    expect(yanitlar.length).toBeGreaterThan(3)
    for (const { url, yanit } of yanitlar) {
      let govde: string
      try {
        govde = await yanit.text()
      } catch {
        continue // gövde bırakılmış (yönlendirme ya da iptal edilmiş istek)
      }
      expect(sizinti(govde), url).toEqual([])
    }
    // Sayfa DOM'unda da yok
    expect(sizinti(await page.content())).toEqual([])
  })

  test('medreseler: /api/harita/merkez — Android\'de 302 Google Haritalar, no-store ve noindex, boş gövde', async ({ request }) => {
    const merkez = KONUMLAR.find((k) => k.slug === 'merkez')!
    const yanit = await request.get('/api/harita/merkez', { maxRedirects: 0, headers: { 'user-agent': ANDROID, 'x-forwarded-for': bagimsizIp() } })
    expect(yanit.status()).toBe(302)
    const hedef = new URL(yanit.headers()['location']!)
    expect(hedef.hostname).toBe('www.google.com')
    expect(hedef.pathname).toBe('/maps/search/')
    expect(hedef.searchParams.get('api')).toBe('1')
    const [lat, lng] = hedef.searchParams.get('query')!.split(',').map(Number)
    expect(lat).toBeCloseTo(merkez.lat, 4)
    expect(lng).toBeCloseTo(merkez.lng, 4)
    expect(yanit.headers()['cache-control']).toMatch(/no-store/)
    expect(yanit.headers()['x-robots-tag']).toMatch(/noindex/)
    expect(await yanit.text()).toBe('')
  })

  test('medreseler: /api/harita/merkez — iPhone\'da 302 Apple Haritalar (ad ile)', async ({ request }) => {
    const merkez = KONUMLAR.find((k) => k.slug === 'merkez')!
    const yanit = await request.get('/api/harita/merkez', { maxRedirects: 0, headers: { 'user-agent': IPHONE, 'x-forwarded-for': bagimsizIp() } })
    expect(yanit.status()).toBe(302)
    const hedef = new URL(yanit.headers()['location']!)
    expect(hedef.hostname).toBe('maps.apple.com')
    const [lat, lng] = hedef.searchParams.get('ll')!.split(',').map(Number)
    expect(lat).toBeCloseTo(merkez.lat, 4)
    expect(lng).toBeCloseTo(merkez.lng, 4)
    expect(hedef.searchParams.get('q')).toBe(AD('merkez'))
    expect(yanit.headers()['cache-control']).toMatch(/no-store/)
    expect(yanit.headers()['x-robots-tag']).toMatch(/noindex/)
  })

  test('medreseler: bilinmeyen ve geçersiz medrese kısa adı 404 (gövdesiz, no-store)', async ({ request }) => {
    for (const ad of ['yok-boyle-bir-medrese', 'BUYUK_HARF', 'a'.repeat(200)]) {
      const yanit = await request.get(`/api/harita/${ad}`, { maxRedirects: 0, headers: { 'user-agent': ANDROID, 'x-forwarded-for': bagimsizIp() } })
      expect(yanit.status(), ad).toBe(404)
      expect(yanit.headers()['cache-control'], ad).toMatch(/no-store/)
      expect(yanit.headers()['location'], ad).toBeUndefined()
      expect(await yanit.text(), ad).toBe('')
    }
  })

  test('medreseler: /tr/medreseler/<kısa-ad> diye bir sayfa yoktur (medresenin ayrı sayfası yok)', async ({ request }) => {
    const yanit = await request.get('/tr/medreseler/merkez', { maxRedirects: 0 })
    expect(yanit.status()).toBe(404)
  })
})

// ---------------------------------------------------------------------------------------------------------------------------------
test.describe('medreseler · beş dil ve sağdan sola', () => {
  const MESAJLAR = { tr, en, ar, ku, zza } as const

  for (const dil of ['tr', 'en', 'ar', 'ku', 'zza'] as const) {
    test(`medreseler: /${dil} 390 px'te 200, tek h1, yatay taşma yok (sayfa ve panel)`, async ({ page }) => {
      await page.setViewportSize({ width: 390, height: 844 })
      const yanit = await ac(page, `/${dil}/medreseler`)
      expect(yanit?.status()).toBe(200)
      await expect(page.locator('html')).toHaveAttribute('lang', dil)
      await expect(page.locator('h1')).toHaveCount(1)
      await expect(page.locator('h1')).toHaveText(MESAJLAR[dil].madrasas.title)
      await expect(page.locator('main')).not.toContainText(/undefined|NaN|\[object/)
      await expect(kartlar(page)).toHaveCount(7)
      expect(await tasma(page)).toBeLessThanOrEqual(0)

      await ac(page, `/${dil}/medreseler?medrese=darende`)
      await expect(page.getByRole('dialog')).toBeVisible()
      await expect(page.getByRole('dialog').getByRole('heading', { level: 3 })).not.toHaveCount(0)
      expect(await tasma(page)).toBeLessThanOrEqual(0)
    })
  }

  test('medreseler: /ar sağdan sola; panel açılır (masaüstünde soldan), harita aynalanmaz, yatay taşma yok', async ({ page }) => {
    await ac(page, '/ar/medreseler')
    await expect(page.locator('html')).toHaveAttribute('dir', 'rtl')
    await expect(page.locator('html')).toHaveAttribute('lang', 'ar')
    expect(await harita(page).evaluate((e) => getComputedStyle(e).transform)).toBe('none')
    expect(await tasma(page)).toBeLessThanOrEqual(0)
    if (!telefonMu(page)) {
      // RTL: liste sağda, harita sütunu solda
      const ilkKart = (await kartlar(page).first().boundingBox())!
      const h = (await harita(page).boundingBox())!
      expect(h.x + h.width).toBeLessThanOrEqual(ilkKart.x + 1)
    }

    await ac(page, '/ar/medreseler?medrese=merkez')
    const p = page.getByRole('dialog')
    await expect(p).toBeVisible()
    if (!telefonMu(page)) {
      await expect.poll(async () => Math.round((await p.boundingBox())!.x)).toBe(0)
      expect(Math.abs((await p.boundingBox())!.width - 620)).toBeLessThanOrEqual(2)
    }
    expect(await tasma(page)).toBeLessThanOrEqual(0)
    // Telefon numarası ve saatler sağdan sola dilde de soldan sağa okunur
    await expect(p.locator('bdi[dir="ltr"]').first()).toBeVisible()
  })
})
