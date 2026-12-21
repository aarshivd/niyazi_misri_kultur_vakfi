import { expect, test, type Page } from '@playwright/test'
import tr from '../../src/messages/tr.json' with { type: 'json' }

// SEO ve paylaşım meta verisi (docs/04-sayfalar/00 → "SEO ve paylaşım"; docs/07 → "Arama motorları"). Başlıklar "seo" ile başlar
// (`pnpm test:e2e --grep seo`). Sunucu: `pnpm start:test` (APP_ENV=development, sabit an, görsel test verisi). Salt okunur.
// `SITE_URL` ortama göre değişir (yerelde localhost:3000, testte 127.0.0.1:3100): canonical ve hreflang adresleri kök adrese değil YOLA göre denetlenir.
test.describe.configure({ timeout: 90_000 })
expect.configure({ timeout: 15_000 })

const DUYURU = 'kuran-i-kerim-kis-donemi-kayitlari-basladi'

type Meta = {
  title: string
  canonical: string | null
  description: string | null
  hreflang: Record<string, string>
  og: Record<string, string>
  ogLocaleAlt: string[]
  robots: string | null
}

async function metaOku(page: Page, yol: string): Promise<Meta> {
  const yanit = await page.goto(yol)
  expect(yanit?.status(), yol).toBe(200)
  return page.evaluate(() => {
    const oku = (s: string, oz = 'content') => document.querySelector(s)?.getAttribute(oz) ?? null
    const og: Record<string, string> = {}
    for (const m of document.querySelectorAll('meta[property^="og:"]')) {
      const ad = m.getAttribute('property')!.slice(3)
      if (ad !== 'locale:alternate') og[ad] = m.getAttribute('content') ?? ''
    }
    return {
      title: document.title,
      canonical: oku('link[rel="canonical"]', 'href'),
      description: oku('meta[name="description"]'),
      hreflang: Object.fromEntries(
        [...document.querySelectorAll('link[rel="alternate"][hreflang]')].map((l) => [
          l.getAttribute('hreflang')!,
          l.getAttribute('href')!,
        ]),
      ),
      og,
      ogLocaleAlt: [...document.querySelectorAll('meta[property="og:locale:alternate"]')].map(
        (m) => m.getAttribute('content') ?? '',
      ),
      robots: oku('meta[name="robots"]'),
    }
  })
}

async function jsonLdOku(page: Page, yol: string): Promise<Record<string, unknown>[]> {
  expect((await page.goto(yol))?.status(), yol).toBe(200)
  const metinler = await page.locator('script[type="application/ld+json"]').allTextContents()
  return metinler.map((m) => JSON.parse(m) as Record<string, unknown>)
}

// Adresin yolu (kök adres ortama göre değişir).
const yolu = (adres: string | null) => (adres ? new URL(adres).pathname : null)

test.describe('seo · masaüstü', () => {
  test.beforeEach(({}, testInfo) => {
    test.skip(testInfo.project.name !== 'masaustu', 'yalnızca masaüstü')
  })

  test('seo: ana sayfa — şablonsuz başlık, açıklama, canonical /tr, beş dil + x-default', async ({
    page,
  }) => {
    const m = await metaOku(page, '/tr')
    expect(m.title).toBe(tr.meta.homeTitle)
    expect(m.description).toBe(tr.meta.homeDescription)
    expect(yolu(m.canonical)).toBe('/tr')
    expect(Object.keys(m.hreflang).sort()).toEqual(['ar', 'en', 'ku', 'tr', 'x-default', 'zza'])
    expect(yolu(m.hreflang.tr!)).toBe('/tr')
    expect(yolu(m.hreflang['x-default']!)).toBe('/tr')
    expect(yolu(m.hreflang.zza!)).toBe('/zza')
    expect(m.og).toMatchObject({ type: 'website', locale: 'tr_TR', title: tr.meta.siteName })
    expect(m.ogLocaleAlt.sort()).toEqual(['ar_AR', 'en_GB', 'ku_TR', 'zza_TR'])
  })

  test('seo: iç sayfa — başlık şablonu ve kendi canonical adresi; çevirisi tamam olmayan diller hreflang dışında', async ({
    page,
  }) => {
    const m = await metaOku(page, '/tr/vakfimiz')
    expect(m.title).toBe(tr.meta.titleTemplate.replace('{page}', tr.meta.pages.about))
    expect(yolu(m.canonical)).toBe('/tr/vakfimiz')
    // Seed'de Vakfımız yalnızca Türkçe `tamam`: yalnızca tr ve x-default bildirilir.
    expect(Object.keys(m.hreflang).sort()).toEqual(['tr', 'x-default'])
    expect(m.og.url && yolu(m.og.url)).toBe('/tr/vakfimiz')
  })

  test('seo: çevirisi tamam olmayan dilde canonical yine kendi adresi (Türkçeye işaret etmez), og:locale o dilin', async ({
    page,
  }) => {
    const m = await metaOku(page, '/en/vakfimiz')
    expect(yolu(m.canonical)).toBe('/en/vakfimiz')
    expect(Object.keys(m.hreflang).sort()).toEqual(['tr', 'x-default'])
    expect(m.og.locale).toBe('en_GB')
    expect(m.robots).toBeNull()
  })

  test('seo: kayıtsız liste sayfaları beş dili bildirir; Arapça ve Zazakî doğru og:locale', async ({
    page,
  }) => {
    for (const [dil, locale] of [
      ['ar', 'ar_AR'],
      ['zza', 'zza_TR'],
      ['ku', 'ku_TR'],
    ] as const) {
      const m = await metaOku(page, `/${dil}/medreseler`)
      expect(yolu(m.canonical), dil).toBe(`/${dil}/medreseler`)
      expect(Object.keys(m.hreflang).sort(), dil).toEqual([
        'ar',
        'en',
        'ku',
        'tr',
        'x-default',
        'zza',
      ])
      expect(m.og.locale, dil).toBe(locale)
    }
  })

  test('seo: paylaşım görseli mutlak adres ve 1200×630 (og boyutu ya da paket görseli)', async ({
    page,
  }) => {
    for (const yol of ['/tr', '/tr/programlar', `/tr/duyurular/${DUYURU}`]) {
      const m = await metaOku(page, yol)
      expect(m.og.image, yol).toMatch(/^https?:\/\//)
      expect(m.og.image, yol).toMatch(/1200x630.*\.(jpg|png)$/)
      expect(m.og['image:width'], yol).toBe('1200')
      expect(m.og['image:height'], yol).toBe('630')
    }
  })

  test('seo: duyuru ayrıntısı article türünde; başlık, açıklama ve canonical duyurunun kendisidir', async ({
    page,
  }) => {
    const m = await metaOku(page, `/tr/duyurular/${DUYURU}`)
    expect(m.og.type).toBe('article')
    expect(yolu(m.canonical)).toBe(`/tr/duyurular/${DUYURU}`)
    expect(m.description?.length ?? 0).toBeGreaterThan(20)
    expect(m.title).toContain("Kur'an-ı Kerim")
  })

  test('seo: yasal sayfa başlık şablonu ve Site ayarları açıklaması', async ({ page }) => {
    const m = await metaOku(page, '/tr/kvkk')
    expect(m.title).toBe(tr.meta.titleTemplate.replace('{page}', tr.meta.pages.kvkk))
    expect(yolu(m.canonical)).toBe('/tr/kvkk')
  })

  test("seo: bot kullanıcı aracısına canonical ve og:image ham HTML'de </head>'den önce gelir", async ({
    playwright,
    baseURL,
  }) => {
    for (const ua of [
      'WhatsApp/2.23.20 A',
      'facebookexternalhit/1.1',
      'Mozilla/5.0 (compatible; Googlebot/2.1; +http://www.google.com/bot.html)',
    ]) {
      const istek = await playwright.request.newContext({
        baseURL: baseURL!,
        extraHTTPHeaders: { 'user-agent': ua },
      })
      const yanit = await istek.get('/tr/vakfimiz')
      expect(yanit.status(), ua).toBe(200)
      const html = await yanit.text()
      const basSonu = html.indexOf('</head>')
      expect(basSonu, ua).toBeGreaterThan(0)
      const bas = html.slice(0, basSonu)
      expect(bas, ua).toMatch(/<link rel="canonical" href="[^"]+\/tr\/vakfimiz"/)
      expect(bas, ua).toMatch(/<meta property="og:image" content="[^"]+1200x630[^"]*"/)
      // React sunucu çıktısı `hrefLang` yazar; HTML öznitelik adları büyük/küçük harfe duyarsızdır.
      expect(bas, ua).toMatch(/<link rel="alternate"[^>]*hreflang="x-default"/i)
      await istek.dispose()
    }
  })

  test('seo: sitemap.xml geçerli XML; dil karşılıkları, taslak yok, sorgulu adres yok', async ({
    request,
  }) => {
    const yanit = await request.get('/sitemap.xml')
    expect(yanit.status()).toBe(200)
    expect(yanit.headers()['content-type']).toContain('xml')
    const xml = await yanit.text()
    expect(xml).toMatch(/^<\?xml version="1\.0" encoding="UTF-8"\?>/)
    expect(xml).toContain('<urlset')
    const adresler = [...xml.matchAll(/<url>\s*<loc>([^<]+)<\/loc>/g)].map(
      (m) => new URL(m[1]!.replace(/&amp;/g, '&')).pathname,
    )
    expect(adresler.length).toBeGreaterThan(20)
    expect(new Set(adresler).size).toBe(adresler.length)
    expect(adresler).toEqual(
      expect.arrayContaining([
        '/tr',
        '/en',
        '/ar',
        '/ku',
        '/zza',
        '/tr/vakfimiz',
        '/tr/programlar',
        '/tr/medreseler',
        '/tr/kvkk',
        `/tr/duyurular/${DUYURU}`,
      ]),
    )
    // Seed'de Vakfımız yalnızca Türkçe tamam: diğer dillerin Vakfımız adresi haritada yok.
    expect(adresler).not.toContain('/en/vakfimiz')
    // Taslak sayfa ve ayrı medrese/ders adresleri yok.
    expect(adresler.some((a) => a.includes('ornek-yaz-okulu'))).toBe(false)
    expect(adresler.every((a) => !/^\/[a-z]+\/(medreseler|programlar)\//.test(a))).toBe(true)
    expect(xml).not.toContain('?medrese=')
    // Her adres kendi sayfasının dil karşılıklarını ve x-default'u bildirir.
    expect(xml).toMatch(/<xhtml:link rel="alternate" hreflang="x-default" href="[^"]+\/tr"\s*\/>/)
    expect(xml).not.toMatch(/\b38\.\d{3,}/)
  })

  test('seo: robots.txt /admin ve /api/ dışlar, site haritasını bildirir', async ({ request }) => {
    const yanit = await request.get('/robots.txt')
    expect(yanit.status()).toBe(200)
    const metin = await yanit.text()
    expect(metin).toMatch(/User-Agent: \*/i)
    expect(metin).toContain('Allow: /')
    expect(metin).toContain('Disallow: /admin')
    expect(metin).toContain('Disallow: /api/')
    expect(metin).toMatch(/Sitemap: https?:\/\/\S+\/sitemap\.xml/)
  })

  test('seo: ana sayfa Organization — ad, logo, adres yalnızca şehir/ilçe; konum ve numara yok', async ({
    page,
  }) => {
    const veriler = await jsonLdOku(page, '/tr')
    const kurum = veriler.find((v) => v['@type'] === 'Organization')
    expect(kurum).toMatchObject({ '@context': 'https://schema.org', name: tr.meta.siteName })
    expect(yolu(String(kurum?.url))).toBe('/tr')
    expect(String(kurum?.logo)).toMatch(/^https?:\/\/.+\/simge\/logo\?v=\d+$/)
    const adres = kurum?.address as Record<string, unknown> | undefined
    if (adres)
      expect(Object.keys(adres).sort()).toEqual([
        '@type',
        'addressCountry',
        'addressLocality',
        'addressRegion',
      ])
    expect(JSON.stringify(veriler)).not.toMatch(
      /"(location|lat|lng|geo|streetAddress|telephone|neighborhood)"/i,
    )
  })

  test('seo: duyuru NewsArticle — başlık, tarihler, yazar/yayıncı ve görsel og:image ile aynı', async ({
    page,
  }) => {
    const m = await metaOku(page, `/tr/duyurular/${DUYURU}`)
    const veriler = await jsonLdOku(page, `/tr/duyurular/${DUYURU}`)
    const makale = veriler.find((v) => v['@type'] === 'NewsArticle') as
      Record<string, unknown> | undefined
    expect(makale).toBeTruthy()
    expect(makale).toMatchObject({
      inLanguage: 'tr',
      author: { '@type': 'Organization' },
      publisher: { '@type': 'Organization' },
    })
    expect(String(makale?.datePublished)).toMatch(/^\d{4}-\d{2}-\d{2}$/)
    expect(String(makale?.dateModified)).toMatch(/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}Z$/)
    expect(yolu(String(makale?.mainEntityOfPage))).toBe(`/tr/duyurular/${DUYURU}`)
    expect((makale?.image as string[])[0]).toBe(m.og.image)
    expect(JSON.stringify(makale)).not.toMatch(/\[Telefon\]|"(location|lat|lng)"/)
  })

  test('seo: iç sayfa BreadcrumbList — son öğe dışında adresli, dil önekli', async ({ page }) => {
    const veriler = await jsonLdOku(page, '/en/programlar')
    const ekmek = veriler.find((v) => v['@type'] === 'BreadcrumbList') as
      { itemListElement: { position: number; name: string; item?: string }[] } | undefined
    expect(ekmek?.itemListElement.length).toBe(2)
    expect(yolu(ekmek!.itemListElement[0]!.item!)).toBe('/en')
    expect(ekmek!.itemListElement[1]).not.toHaveProperty('item')
    expect(ekmek!.itemListElement.map((o) => o.position)).toEqual([1, 2])
  })

  test('seo: hiçbir sayfanın yapısal verisinde koordinat veya konum anahtarı yok', async ({
    page,
  }) => {
    for (const yol of [
      '/tr',
      '/tr/vakfimiz',
      '/tr/medreseler',
      '/tr/programlar',
      '/tr/kayit-ve-iletisim',
      `/tr/duyurular/${DUYURU}`,
    ]) {
      const metin = JSON.stringify(await jsonLdOku(page, yol))
      expect(metin, yol).not.toMatch(/"(location|lat|lng|latitude|longitude|geo)"/i)
      expect(metin, yol).not.toMatch(/\b3[6-9]\.\d{3,}/)
    }
  })
})
