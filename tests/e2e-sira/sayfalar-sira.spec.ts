import { existsSync, readFileSync } from 'node:fs'
import { expect, test, type APIRequestContext, type Page } from '@playwright/test'
import ar from '../../src/messages/ar.json' with { type: 'json' }
import tr from '../../src/messages/tr.json' with { type: 'json' }
import { BASLIKLAR, DILLER, DURUMLAR, duzen, lexical, paragraf } from './sayfa-fikstur'

// Panelden yeni sayfalar (docs/12 → "Yeni sayfalar ve bloklar"). Başlıklar "sayfalar" ile başlar (`pnpm test:e2e --grep sayfalar`).
// 11 bloklu bir sayfa REST ile kurulur (taslak → yayın), beş dilde açılır, kısa adı değiştirilip eski adresin 308 verdiği denenir ve alt bilgide
// bağlanır. Alt bilgi bağlantıları (Görünüm ve düzen) geçici değiştirildiği için öteki uçtan uca testlerle aynı anda çalışmaz: `sira` projesi.
// Yönetici oturumu `pnpm test:yonetici`'den (git dışı tests/.yonetici.json). Her koşu sonunda kayıt ve alt bilgi eski hâline döner.
const KIMLIK = 'tests/.yonetici.json'
// Kısa ad her koşuda benzersizdir: önbellek diske yazıldığı için (etiket geçersizleştirmesi süreç belleğindedir) önceki koşunun sunucusundan kalan
// bayat girdiler (silinmiş sayfanın 200 veya 308 yanıtı) yeni koşuyu etkilemesin. Kalıntılar bir sonraki `pnpm build`'de silinir.
const ONEK = 'e2e-bloklar'
// Ek ilk yüklemede (ana süreç) üretilir ve ortam değişkeniyle çalışan süreçlere geçer; test başlıkları sabit kalır.
process.env.SAYFALAR_EKI ??= Date.now().toString(36)
const ESKI_AD = `${ONEK}-${process.env.SAYFALAR_EKI}`
const YENI_AD = `${ESKI_AD}-yeni`

test.describe.configure({ mode: 'serial', timeout: 180_000 })
expect.configure({ timeout: 30_000 })

async function girisYap(istek: APIRequestContext) {
  const { email, password } = JSON.parse(readFileSync(KIMLIK, 'utf8')) as { email: string; password: string }
  const oturum = await istek.post('/api/users/login', { data: { email, password } })
  expect(oturum.ok(), 'yönetici girişi').toBe(true)
  const { token } = (await oturum.json()) as { token: string }
  return { Authorization: `JWT ${token}` }
}

async function ok(yanit: Awaited<ReturnType<APIRequestContext['get']>>, ad: string) {
  expect(yanit.ok(), `${ad}: ${yanit.status()} ${await yanit.text()}`).toBe(true)
  return yanit
}

// Next 16.4, önbelleğe ilk yazımda (`x-nextjs-cache: MISS`) aynı `Location` başlığını iki kez yazar (değerler aynı; sonraki istekler tek başlıkla döner).
// Çerçeve davranışıdır (duyuru ayrıntısında da aynı); test ilk değeri okur.
function yonlendirmeYolu(yanit: Awaited<ReturnType<APIRequestContext['get']>>): string {
  const konum = (yanit.headers().location ?? '').split(',')[0]?.trim() ?? ''
  return new URL(konum, 'http://x').pathname
}

async function ac(page: Page, adres: string) {
  const yanit = await page.goto(adres)
  await expect(page.getByRole('heading', { level: 1 })).toBeVisible()
  return yanit
}

test.describe('sayfalar · panelden kurulan sayfa', () => {
  test.skip(!process.env.CI && !existsSync(KIMLIK), 'test yöneticisi yok: pnpm test:yonetici')

  let yonetici!: APIRequestContext
  let yetki!: Record<string, string>
  let sayfaKimligi: number | string | undefined
  let eskiAltBilgi: unknown
  let altBilgiDegisti = false

  const sayfalariTemizle = async () => {
    const bul = await yonetici.get(`/api/pages?where[slug][like]=${ONEK}&trash=true&depth=0&limit=20`, { headers: yetki })
    const docs = ((await bul.json()) as { docs?: { id: number }[] }).docs ?? []
    for (const d of docs) {
      // Önce yayından kaldır (kullanılan sayfa kaldırılamaz: alt bilgi bağlantısı önceden geri alınmış olmalı), sonra kalıcı sil.
      await yonetici.patch(`/api/pages/${d.id}`, { headers: yetki, data: { _status: 'draft' } })
      await yonetici.delete(`/api/pages/${d.id}?trash=true`, { headers: yetki })
    }
  }

  test.beforeAll(async ({ playwright, baseURL }) => {
    yonetici = await playwright.request.newContext({ baseURL: baseURL ?? 'http://127.0.0.1:3100' })
    yetki = await girisYap(yonetici)

    // Alt bilgi satırları geçici değişir; özgün hâli kaydedilir.
    const gorunum = await ok(await yonetici.get('/api/globals/appearance?depth=0&draft=false', { headers: yetki }), 'görünüm okuma')
    eskiAltBilgi = ((await gorunum.json()) as { footerLinks?: unknown }).footerLinks
    await sayfalariTemizle()
  })

  test.afterAll(async () => {
    try {
      if (altBilgiDegisti && eskiAltBilgi !== undefined) {
        await yonetici.post('/api/globals/appearance', { headers: yetki, data: { footerLinks: eskiAltBilgi, _status: 'published' } })
      }
    } finally {
      await sayfalariTemizle()
      await yonetici.dispose()
    }
  })

  test('sayfalar: ayrılmış kısa ad ve ilk blok kuralı reddedilir', async () => {
    const ayrilmis = await yonetici.post('/api/pages?draft=true', {
      headers: yetki,
      data: { title: 'Ayrılmış', slug: 'programlar', _status: 'draft', layout: [{ blockType: 'pageHero', title: 'x' }] },
    })
    expect(ayrilmis.ok(), 'ayrılmış kısa ad kaydedilmemeli').toBe(false)

    // İlk blok sayfa başlığı değilse taslak kaydedilir ama yayınlanamaz.
    const olustur = await yonetici.post('/api/pages?draft=true', {
      headers: yetki,
      data: { title: 'İlk blok kuralı', slug: ESKI_AD, _status: 'draft', layout: [{ blockType: 'richText', content: lexical(paragraf('x')) }] },
    })
    await ok(olustur, 'taslak oluşturma')
    const { doc } = (await olustur.json()) as { doc: { id: number } }
    sayfaKimligi = doc.id
    const yayin = await yonetici.patch(`/api/pages/${doc.id}`, { headers: yetki, data: { _status: 'published' } })
    expect(yayin.ok(), 'ilk blok sayfa başlığı değilken yayın engellenmeli').toBe(false)
  })

  test('sayfalar: 11 bloklu sayfa taslakken ziyaretçiye 404, yayınlanınca 200', async ({ playwright, baseURL }) => {
    // Görseller seed medyasından (özgün dosya adı `seedKey`).
    const medya = async (dosya: string) => {
      const r = await ok(await yonetici.get(`/api/media?where[seedKey][equals]=${dosya}&depth=0&limit=1`, { headers: yetki }), `medya ${dosya}`)
      const kayit = ((await r.json()) as { docs: { id: number }[] }).docs[0]
      expect(kayit, `seed görseli bulunamadı: ${dosya}`).toBeDefined()
      return kayit!.id
    }
    const gorseller = {
      hero: await medya('hero-mavi.webp'),
      kart1: await medya('kitaplar.webp'),
      kart2: await medya('hizmet-3.webp'),
      kart3: await medya('minare.webp'),
      yan: await medya('medrese.webp'),
    }

    // Önceki testin ilk blok denemesi aynı kaydı kullanır: bloklar, başlıklar ve çeviri durumları yazılır.
    expect(sayfaKimligi, 'önceki test kaydı oluşturmalı').toBeDefined()
    const id = sayfaKimligi!
    await ok(
      await yonetici.patch(`/api/pages/${id}?draft=true`, { headers: yetki, data: { title: BASLIKLAR.tr, layout: duzen(gorseller), translationStatus: DURUMLAR.tr } }),
      'tr taslak',
    )
    for (const dil of DILLER.filter((d) => d !== 'tr')) {
      await ok(
        await yonetici.patch(`/api/pages/${id}?locale=${dil}&draft=true`, { headers: yetki, data: { title: BASLIKLAR[dil], translationStatus: DURUMLAR[dil] } }),
        `${dil} taslak`,
      )
    }

    const ziyaretci = await playwright.request.newContext({ baseURL: baseURL ?? 'http://127.0.0.1:3100' })
    try {
      expect((await ziyaretci.get(`/tr/${ESKI_AD}`)).status(), 'taslak sayfa ziyaretçiye görünmemeli').toBe(404)

      await ok(await yonetici.patch(`/api/pages/${id}`, { headers: yetki, data: { _status: 'published' } }), 'yayın')
      await expect.poll(async () => (await ziyaretci.get(`/tr/${ESKI_AD}`)).status(), { timeout: 60_000 }).toBe(200)
    } finally {
      await ziyaretci.dispose()
    }
  })

  test('sayfalar: tüm bloklar Türkçe sayfada çizilir', async ({ page }) => {
    const yanit = await ac(page, `/tr/${ESKI_AD}`)
    expect(yanit?.status()).toBe(200)
    await expect(page.getByRole('heading', { level: 1, name: 'E2E Sayfa Başlığı' })).toBeVisible()
    await expect(page.getByRole('heading', { level: 1 })).toHaveCount(1)
    // Sayfa başlığı düğmeleri
    await expect(page.getByRole('link', { name: 'Programlar' }).first()).toBeVisible()
    // richText
    await expect(page.getByRole('heading', { level: 2, name: 'E2E metin başlığı' })).toBeVisible()
    // quote
    await expect(page.getByText('E2E söz metni.')).toBeVisible()
    await expect(page.locator('figcaption', { hasText: 'E2E kaynak' })).toBeVisible()
    // cards
    for (const ad of ['E2E kart bir', 'E2E kart iki', 'E2E kart üç']) await expect(page.getByRole('heading', { level: 3, name: ad })).toBeVisible()
    await expect(page.getByRole('link', { name: /E2E kart bir/ })).toHaveAttribute('href', '/tr/programlar')
    // lessonList (sabit an: seed dersleri var)
    const dersler = page.locator('section', { has: page.getByRole('heading', { level: 2, name: 'E2E dersler' }) })
    await expect(dersler.locator('article').first()).toBeVisible()
    // steps
    const adimlar = page.locator('section', { has: page.getByRole('heading', { level: 2, name: 'E2E adımlar' }) })
    await expect(adimlar.locator('ol > li')).toHaveCount(3)
    // contactBox
    await expect(page.getByRole('heading', { level: 2, name: 'E2E iletişim' })).toBeVisible()
    // imageText
    await expect(page.getByRole('heading', { level: 2, name: 'E2E görsel ve metin' })).toBeVisible()
    await expect(page.getByText('Görselin yanındaki metin.')).toBeVisible()
    // faq: iki soru + FAQPage yapısal verisi
    await expect(page.locator('main details')).toHaveCount(2)
    const jsonLd = await page.locator('script[type="application/ld+json"]').allTextContents()
    expect(jsonLd.some((j) => j.includes('"FAQPage"') && j.includes('E2E soru bir?'))).toBe(true)
    // announcementList
    const duyurular = page.locator('section', { has: page.getByRole('heading', { level: 2, name: 'E2E duyurular' }) })
    await expect(duyurular.locator('a[href*="/duyurular/"]').first()).toBeVisible()
    // callToAction: düğme var, "Bağlantıyı kopyala" (takvim bandına özgü) yok
    await expect(page.getByRole('heading', { level: 2, name: 'E2E çağrı bandı' })).toBeVisible()
    await expect(page.getByText(tr.actions.copyLink)).toHaveCount(0)
    // Türkçe kaynak dilde çeviri notu yoktur
    await expect(page.getByText(tr.common.untranslated, { exact: true })).toHaveCount(0)
    // BreadcrumbList: "Ana Sayfa › sayfa adı"
    expect(jsonLd.some((j) => j.includes('"BreadcrumbList"') && j.includes(BASLIKLAR.tr))).toBe(true)
  })

  for (const dil of DILLER.filter((d) => d !== 'tr')) {
    test(`sayfalar: /${dil}/${ONEK} açılır; ${dil === 'ar' ? 'Arapça aynalı, çeviri notu görünür' : 'çeviri tamam, not yok'}`, async ({ page }) => {
      const yanit = await ac(page, `/${dil}/${ESKI_AD}`)
      expect(yanit?.status()).toBe(200)
      await expect(page.locator('html')).toHaveAttribute('lang', dil)
      await expect(page.locator('html')).toHaveAttribute('dir', dil === 'ar' ? 'rtl' : 'ltr')
      // Blok metinleri yalnızca Türkçe yazıldı: Türkçeye düşer ve `lang="tr"` ile işaretlenir.
      await expect(page.getByRole('heading', { level: 1, name: 'E2E Sayfa Başlığı' })).toBeVisible()
      await expect(page.locator('main [lang="tr"]').first()).toBeAttached()
      if (dil === 'ar') {
        await expect(page.getByText(ar.common.untranslated, { exact: true })).toBeVisible()
        // Sayfa gövdesi sağdan sola akar; Türkçeye düşen başlık ise bilerek soldan sağa işaretlenir (`dir=ltr`, docs/07).
        expect(await page.locator('main').evaluate((el) => getComputedStyle(el).direction)).toBe('rtl')
        await expect(page.getByRole('heading', { level: 1 })).toHaveAttribute('dir', 'ltr')
      } else {
        await expect(page.getByText(tr.common.untranslated, { exact: true })).toHaveCount(0)
      }
    })
  }

  test('sayfalar: alt bilgiye eklenen sayfa beş dilde kendi başlığıyla görünür, üst menü değişmez', async ({ page }) => {
    // Alt bilgi "Vakfımız" sütunu geçici olarak yalnızca bu sayfaya bağlanır (özgün satırlar `afterAll`'da geri yazılır).
    altBilgiDegisti = true
    await ok(
      await yonetici.post('/api/globals/appearance', { headers: yetki, data: { footerLinks: { about: [{ href: `/${ESKI_AD}` }] }, _status: 'published' } }),
      'alt bilgi yayını',
    )

    for (const dil of DILLER) {
      await expect
        .poll(
          async () => {
            await page.goto(`/${dil}/vakfimiz`)
            return (await page.locator(`[data-kabuk="alt-bilgi"] a[href="/${dil}/${ESKI_AD}"]`).first().textContent())?.trim() ?? null
          },
          { timeout: 60_000, message: `${dil}: alt bilgideki sayfa bağlantısının yazısı sayfanın başlığı olmalı` },
        )
        .toBe(BASLIKLAR[dil])
      // Üst menü ve sekme çubuğu bu sayfaya bağlanmaz.
      await expect(page.locator(`[data-kabuk="ust-cubuk"] a[href$="/${ESKI_AD}"]`)).toHaveCount(0)
      await expect(page.locator(`[data-kabuk="sekme-cubugu"] a[href$="/${ESKI_AD}"]`)).toHaveCount(0)
    }
  })

  test('sayfalar: kısa ad değişince eski adres 308 ile yeni adrese gider, alt bilgi yazısı korunur', async ({ page, playwright, baseURL }) => {
    expect(sayfaKimligi).toBeDefined()
    await ok(await yonetici.patch(`/api/pages/${sayfaKimligi!}`, { headers: yetki, data: { slug: YENI_AD, _status: 'published' } }), 'kısa ad değişikliği')

    const ziyaretci = await playwright.request.newContext({ baseURL: baseURL ?? 'http://127.0.0.1:3100' })
    try {
      await expect
        .poll(async () => (await ziyaretci.get(`/tr/${ESKI_AD}`, { maxRedirects: 0 })).status(), { timeout: 60_000 })
        .toBe(308)
      const yonlendirme = await ziyaretci.get(`/tr/${ESKI_AD}`, { maxRedirects: 0 })
      expect(yonlendirmeYolu(yonlendirme)).toBe(`/tr/${YENI_AD}`)
      expect((await ziyaretci.get(`/tr/${YENI_AD}`)).status()).toBe(200)
      // Eski adres de beş dilde yönlenir.
      for (const dil of DILLER) {
        const y = await ziyaretci.get(`/${dil}/${ESKI_AD}`, { maxRedirects: 0 })
        expect(y.status(), dil).toBe(308)
        expect(yonlendirmeYolu(y)).toBe(`/${dil}/${YENI_AD}`)
      }
    } finally {
      await ziyaretci.dispose()
    }

    // Alt bilgi satırı hâlâ eski adrese bağlıdır; adres yönlendirildiği ve yazı eski adla da çözüldüğü için satır kaybolmaz.
    await expect
      .poll(
        async () => {
          await page.goto('/tr/vakfimiz')
          return (await page.locator(`[data-kabuk="alt-bilgi"] a[href="/tr/${ESKI_AD}"]`).first().textContent())?.trim() ?? null
        },
        { timeout: 60_000, message: 'kısa ad değişince alt bilgi satırı yazısını korumalı' },
      )
      .toBe(BASLIKLAR.tr)
  })

  test('sayfalar: yayından kaldırılan sayfa 404 verir', async ({ playwright, baseURL }) => {
    expect(sayfaKimligi).toBeDefined()
    // Alt bilgi bağlantısı kaldırılmadan kullanılan sayfa yayından kalkamaz (kullanım koruması); önce özgün alt bilgiye dönülür.
    if (altBilgiDegisti && eskiAltBilgi !== undefined) {
      await ok(await yonetici.post('/api/globals/appearance', { headers: yetki, data: { footerLinks: eskiAltBilgi, _status: 'published' } }), 'alt bilgi geri alma')
      altBilgiDegisti = false
    }
    await ok(await yonetici.patch(`/api/pages/${sayfaKimligi!}`, { headers: yetki, data: { _status: 'draft' } }), 'yayından kaldırma')
    const ziyaretci = await playwright.request.newContext({ baseURL: baseURL ?? 'http://127.0.0.1:3100' })
    try {
      await expect.poll(async () => (await ziyaretci.get(`/tr/${YENI_AD}`, { maxRedirects: 0 })).status(), { timeout: 60_000 }).toBe(404)
    } finally {
      await ziyaretci.dispose()
    }
  })
})
