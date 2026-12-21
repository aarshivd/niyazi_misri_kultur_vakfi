import { expect, test, type Locator, type Page } from '@playwright/test'
import ar from '../../src/messages/ar.json' with { type: 'json' }
import tr from '../../src/messages/tr.json' with { type: 'json' }
import dersler from '../../seed/dersler.json' with { type: 'json' }
import duyurular from '../../seed/duyurular.json' with { type: 'json' }

// Duyurular ve duyuru ayrıntısı (docs/04-sayfalar/06-duyurular.md). Başlıklar "duyurular" ile başlar (`pnpm test:e2e --grep duyurular`).
// Sunucu: `pnpm start:test` (VISUAL_TEST=1, sabit an 27.10.2026 16.28, görsel test verisi). Salt okunur: veritabanı değiştirilmez; taslak ve
// eski kısa ad davranışı bütünleşik testtedir (`tests/integration/duyurular.int.test.ts`).
const SABIT_AN = new Date('2026-10-27T16:28:00+03:00')
const SAYFA = '/tr/duyurular'

test.describe.configure({ timeout: 90_000 })
expect.configure({ timeout: 15_000 })

type Kayit = { slug: string; title: { tr: string }; category: string; publishedAt: string; pinned: boolean; coverImage: string | null; summary: Record<string, unknown> }
const KAYITLAR = duyurular.kayitlar as unknown as Kayit[]
const SABIT = KAYITLAR.find((k) => k.pinned)!
// Izgara: sabitlenmiş hariç, yayın tarihine göre yeniden eskiye.
const IZGARA = KAYITLAR.filter((k) => !k.pinned).sort((a, b) => b.publishedAt.localeCompare(a.publishedAt))
const ILK_ADIM = 6
const KATEGORI_ADI = tr.categories as Record<string, string>

const telefonMu = (page: Page) => (page.viewportSize()?.width ?? 1440) <= 700
const tasma = (page: Page) => page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth)

async function ac(page: Page, adres: string = SAYFA) {
  await page.clock.setFixedTime(SABIT_AN)
  const yanit = await page.goto(adres)
  await expect(page.getByRole('heading', { level: 1 })).toBeVisible()
  return yanit
}

// Izgara kartları: başlığı h3 olan bağlantılar (yan sütun satırları `<b>` taşır, sabitlenmiş duyuru h2).
const kartlar = (page: Page) => page.locator('main a:has(h3)')
const kartBasliklari = (page: Page) => kartlar(page).locator('h3').allTextContents()

/** İstemci bağlanmadan yapılan tıklama kaybolabilir (ISR yedeği etkileşimsizdir): tıkla + sonucu bekle, olmazsa yeniden dene. */
async function tikla(oge: Locator, sonuc: () => Promise<void>) {
  await expect(async () => {
    await oge.click({ timeout: 2_000 })
    await sonuc()
  }).toPass({ timeout: 20_000, intervals: [250, 500, 1_000] })
}

const kategoriDugmesi = (page: Page, ad: string) => page.getByRole('group', { name: tr.categories.label }).getByRole('button', { name: ad, exact: true })

test.describe('duyurular · liste', () => {
  test('duyurular sayfa başlığı, kategori çipleri ve sabitlenmiş duyuru', async ({ page }) => {
    await ac(page)
    await expect(page.getByRole('heading', { level: 1, name: tr.announcements.title })).toBeVisible()
    for (const ad of [tr.categories.tumu, tr.categories.duyuru, tr.categories.kayit, tr.categories.etkinlik, tr.categories.haber, tr.categories.faaliyet]) {
      await expect(kategoriDugmesi(page, ad)).toBeVisible()
    }
    await expect(kategoriDugmesi(page, tr.categories.tumu)).toHaveAttribute('aria-pressed', 'true')

    // Sabitlenmiş duyuru: SABİTLENDİ + kategori, başlık (h2), özet, "Devamını oku"; ızgarada tekrar etmez.
    const sabit = page.locator('main article').filter({ has: page.getByRole('heading', { level: 2, name: SABIT.title.tr }) })
    await expect(sabit).toBeVisible()
    await expect(sabit.getByText(tr.announcements.pinned)).toBeVisible()
    await expect(sabit.getByRole('link', { name: tr.announcements.readMore })).toHaveAttribute('href', `/tr/duyurular/${SABIT.slug}`)
    expect(await kartBasliklari(page)).not.toContain(SABIT.title.tr)
  })

  test('duyurular ızgarası yayın tarihine göre yeniden eskiye; görselsiz duyuru metin kartı', async ({ page }) => {
    await ac(page)
    expect(await kartBasliklari(page)).toEqual(IZGARA.slice(0, ILK_ADIM).map((k) => k.title.tr))
    // Kapak görseli olmayan duyuru "Duyuruyu oku →" ile metin kartı olarak görünür; görselli kartta bu bağlantı yazısı yoktur.
    const gorselsiz = IZGARA.find((k) => !k.coverImage)!
    const kart = kartlar(page).filter({ hasText: gorselsiz.title.tr })
    await expect(kart).toContainText(tr.announcements.read)
    const gorselli = IZGARA.find((k) => k.coverImage)!
    await expect(kartlar(page).filter({ hasText: gorselli.title.tr })).not.toContainText(tr.announcements.read)
  })

  test('duyurular daha fazla göster altışar açar ve bitince kaybolur', async ({ page }) => {
    await ac(page)
    const dugme = page.getByRole('button', { name: tr.announcements.loadMore })
    await expect(dugme).toBeVisible()
    let beklenen = ILK_ADIM
    while (beklenen < IZGARA.length) {
      const hedef = Math.min(beklenen + ILK_ADIM, IZGARA.length)
      await tikla(dugme, async () => expect(await kartlar(page).count()).toBe(hedef))
      beklenen = hedef
    }
    await expect(dugme).toHaveCount(0)
    expect(await kartBasliklari(page)).toEqual(IZGARA.map((k) => k.title.tr))
  })

  test('duyurular daha fazla göster sayacı süzgeç değişince sıfırlanır; son basışta odak yeni karta gider', async ({ page }) => {
    await ac(page)
    const dugme = page.getByRole('button', { name: tr.announcements.loadMore })
    // Seed'de 9 ızgara kartı var: tek basış hepsini açar ve düğme kalkar; odak ilk yeni karta (7.) taşınır, belge başına düşmez.
    await tikla(dugme, async () => expect(await kartlar(page).count()).toBe(IZGARA.length))
    await expect(dugme).toHaveCount(0)
    await expect.poll(() => page.evaluate(() => document.activeElement?.getAttribute('href'))).toBe(`/tr/duyurular/${IZGARA[ILK_ADIM]!.slug}`)

    // Başka süzgece geçip "Tümü"ne dönünce eski açık sayı geri gelmez: yine ilk 6.
    const baskasi = KAYITLAR.find((k) => k.category !== SABIT.category)!.category
    await tikla(kategoriDugmesi(page, KATEGORI_ADI[baskasi]!), async () => expect(page).toHaveURL(new RegExp(`kategori=${baskasi}`)))
    await tikla(kategoriDugmesi(page, tr.categories.tumu), async () => expect(page).not.toHaveURL(/kategori=/))
    await expect.poll(async () => (await kartBasliklari(page)).length).toBe(ILK_ADIM)
    await expect(dugme).toBeVisible()
  })

  test('duyurular başlık hiyerarşisi sabitlenmiş duyuru yokken de h1 → h2 → h3', async ({ page }) => {
    const baskasi = KAYITLAR.find((k) => k.category !== SABIT.category)!.category
    await ac(page, `${SAYFA}?kategori=${baskasi}`)
    await expect(page.getByRole('heading', { level: 2, name: SABIT.title.tr })).toHaveCount(0)
    await expect(page.getByRole('heading', { level: 2, name: tr.announcements.title })).toHaveCount(1)
    expect(await kartlar(page).count()).toBeGreaterThan(0)
  })

  test('duyurular arşivde olmayan ay adresten gelirse görünür ve kaldırılabilir', async ({ page }) => {
    await ac(page, `${SAYFA}?ay=2024-01`)
    await expect(page.getByText(tr.announcements.empty)).toBeVisible()
    const ay = page.getByRole('navigation', { name: tr.announcements.archive }).getByRole('link', { name: /2024/ })
    await expect(ay).toHaveAttribute('aria-current', 'true')
    await tikla(ay, async () => expect(page).not.toHaveURL(/ay=/))
    await expect.poll(() => kartBasliklari(page)).toEqual(IZGARA.slice(0, ILK_ADIM).map((k) => k.title.tr))
  })

  test('duyurular kategori süzgeci adrese yazılır; sabitlenmiş duyuru yalnızca kendi kategorisinde görünür', async ({ page }) => {
    await ac(page)
    const sabitBaslik = page.getByRole('heading', { level: 2, name: SABIT.title.tr })

    await tikla(kategoriDugmesi(page, KATEGORI_ADI[SABIT.category]!), async () => expect(page).toHaveURL(new RegExp(`kategori=${SABIT.category}`)))
    await expect(sabitBaslik).toBeVisible()
    await expect(kategoriDugmesi(page, KATEGORI_ADI[SABIT.category]!)).toHaveAttribute('aria-pressed', 'true')

    const baskasi = KAYITLAR.find((k) => k.category !== SABIT.category)!.category
    await tikla(kategoriDugmesi(page, KATEGORI_ADI[baskasi]!), async () => expect(page).toHaveURL(new RegExp(`kategori=${baskasi}`)))
    await expect(sabitBaslik).toHaveCount(0)
    const beklenen = IZGARA.filter((k) => k.category === baskasi).slice(0, ILK_ADIM).map((k) => k.title.tr)
    await expect.poll(() => kartBasliklari(page)).toEqual(beklenen)

    // "Tümü" süzgeci kaldırır.
    await tikla(kategoriDugmesi(page, tr.categories.tumu), async () => expect(page).not.toHaveURL(/kategori=/))
  })

  test('duyurular boş kategoride bilgi metni çıkar', async ({ page }) => {
    // Seed'de olmayan kategori ve ay birleşimi: "Etkinlik" + Ekim 2026 (etkinlik duyurusu Eylül'de).
    await ac(page, `${SAYFA}?kategori=etkinlik&ay=2026-10`)
    await expect(page.getByText(tr.announcements.empty)).toBeVisible()
    await expect(page.getByRole('button', { name: tr.announcements.loadMore })).toHaveCount(0)
  })

  test('duyurular arşiv ayı kategori ile birlikte çalışır, tekrar basınca kalkar', async ({ page }) => {
    await ac(page)
    const arsiv = page.getByRole('navigation', { name: tr.announcements.archive })
    const eylul = arsiv.getByRole('link', { name: /Eylül 2026/ })
    await tikla(eylul, async () => expect(page).toHaveURL(/ay=2026-09/))
    const eylulKayitlari = IZGARA.filter((k) => k.publishedAt.startsWith('2026-09')).map((k) => k.title.tr)
    await expect.poll(() => kartBasliklari(page)).toEqual(eylulKayitlari)
    await expect(page.getByRole('heading', { level: 2, name: SABIT.title.tr })).toHaveCount(0) // sabitlenmiş duyuru ay süzgecine uymuyor
    await expect(page.getByRole('navigation', { name: tr.announcements.archive }).getByRole('link', { name: /Eylül 2026/ })).toHaveAttribute('aria-current', 'true')

    // Kategori de eklenince ikisi birlikte adreste.
    await tikla(kategoriDugmesi(page, tr.categories.faaliyet), async () => expect(page).toHaveURL(/kategori=faaliyet/))
    await expect(page).toHaveURL(/ay=2026-09/)
    const beklenen = IZGARA.filter((k) => k.category === 'faaliyet' && k.publishedAt.startsWith('2026-09')).map((k) => k.title.tr)
    await expect.poll(() => kartBasliklari(page)).toEqual(beklenen)

    // Seçili aya tekrar basınca ay kalkar, kategori kalır.
    await tikla(page.getByRole('navigation', { name: tr.announcements.archive }).getByRole('link', { name: /Eylül 2026/ }), async () => expect(page).not.toHaveURL(/ay=/))
    await expect(page).toHaveURL(/kategori=faaliyet/)
  })

  test('duyurular geçersiz süzgeç değeri yok sayılır', async ({ page }) => {
    await ac(page, `${SAYFA}?kategori=bilinmeyen&ay=2026-99`)
    await expect(kategoriDugmesi(page, tr.categories.tumu)).toHaveAttribute('aria-pressed', 'true')
    await expect.poll(() => kartBasliklari(page)).toEqual(IZGARA.slice(0, ILK_ADIM).map((k) => k.title.tr))
  })

  test('duyurular yaklaşan etkinlikler öne çıkarılan derslerden gelir; tarihi geçen düşer', async ({ page }) => {
    const etkinlikler = (dersler.kayitlar as unknown as { slug: string; title: { tr: string }; featuredEvent: boolean }[]).filter((d) => d.featuredEvent)
    expect(etkinlikler.length).toBeGreaterThan(0)
    await ac(page)
    const kutu = page.locator('aside').filter({ has: page.getByRole('heading', { name: tr.announcements.upcoming }) })
    await expect(kutu).toBeVisible()
    for (const e of etkinlikler) {
      await expect(kutu.getByRole('link', { name: new RegExp(e.title.tr.slice(0, 12)) })).toHaveAttribute('href', `/tr/programlar?ders=${e.slug}`)
    }
    const hepsi = await kutu.getByRole('link').count()

    // İstemci saati ilerleyince (ISR sayfası bayatlamış gibi) geçen etkinlikler elenir.
    await page.clock.setFixedTime(new Date('2026-11-30T10:00:00+03:00'))
    await page.reload()
    await expect(page.getByRole('heading', { level: 1 })).toBeVisible()
    await expect.poll(() => kutu.getByRole('link').count()).toBeLessThan(hepsi)
  })

  test('duyurular yan sütunda WhatsApp kanalı ve bildirim düğmesi', async ({ page }) => {
    await ac(page)
    await expect(page.getByRole('heading', { name: tr.announcements.subscribeTitle })).toBeVisible()
    await expect(page.getByText(tr.announcements.subscribeText)).toBeVisible()
    await expect(page.getByRole('button', { name: tr.subscribe.enable }).first()).toBeVisible()
  })

  test('duyurular listesi yatay taşma yapmaz', async ({ page }) => {
    await ac(page)
    expect(await tasma(page)).toBeLessThanOrEqual(0)
    if (telefonMu(page)) {
      // Telefonda fotoğraflı kartın özeti gizlidir, metin kartında görünür.
      const gorselli = IZGARA.find((k) => k.coverImage)!
      await expect(kartlar(page).filter({ hasText: gorselli.title.tr }).locator('p')).toBeHidden()
    }
  })

  test('duyurular Arapçada sağdan sola çizilir ve taşmaz', async ({ page }) => {
    await ac(page, '/ar/duyurular')
    await expect(page.locator('html')).toHaveAttribute('dir', 'rtl')
    expect(await tasma(page)).toBeLessThanOrEqual(0)
    await expect(page.getByRole('group', { name: ar.categories.label })).toBeVisible()
  })

  test('duyurular listesinin HTML ve RSC verisinde duyuru gövdesi ve özet bilgi alanları yok', async ({ request }) => {
    const html = await (await request.get(SAYFA)).text()
    // Liste yalnızca kartın çizdiği alanları taşır: gövde, son başvuru ve kayıt programı gitmez.
    expect(html).not.toContain('Kimler katılabilir')
    expect(html).not.toContain('"deadline"')
    expect(html).not.toContain('programKey')
    expect(html).not.toContain('"summary"')
    // Medrese konumu hiçbir yerde yok (koordinat desenleri).
    expect(html).not.toMatch(/\b3[5-9]\.\d{4,}\b[^<]{0,12}\b3[5-9]\.\d{4,}\b/)
  })
})

test.describe('duyurular · ayrıntı', () => {
  const ADRES = `/tr/duyurular/${SABIT.slug}`

  test('duyurular ayrıntı başlığı, meta satırı ve makale', async ({ page }) => {
    await ac(page, ADRES)
    await expect(page.getByRole('heading', { level: 1, name: SABIT.title.tr })).toBeVisible()
    // Yol: Ana Sayfa › Duyurular › <Kategori>
    const yol = page.getByRole('navigation', { name: tr.nav.breadcrumb })
    await expect(yol.getByRole('link', { name: tr.announcements.title })).toHaveAttribute('href', '/tr/duyurular')
    await expect(yol).toContainText(KATEGORI_ADI[SABIT.category]!)
    // Meta: kategori hapı · tarih · okuma süresi (seed gövdesi ~75 kelime → 1 dakika)
    await expect(page.getByText('24 Ekim 2026').first()).toBeVisible()
    await expect(page.getByText(tr.announcements.readingTime.replace('{minutes}', '1'))).toBeVisible()
    // Gövde: ara başlıklar h2 ve madde işaretli liste
    await expect(page.getByRole('heading', { level: 2, name: 'Kimler katılabilir?' })).toBeVisible()
    await expect(page.getByRole('listitem').filter({ hasText: /^Dönem: 22 Kasım 2026/ })).toBeVisible()
    expect(await tasma(page)).toBeLessThanOrEqual(0)
  })

  test('duyurular özet bilgi kutusu yalnızca dolu alanları gösterir ve doğru düğmelere gider', async ({ page }) => {
    await ac(page, ADRES)
    const kutu = page.getByRole('complementary', { name: tr.announcements.summary })
    await expect(kutu).toBeVisible()
    for (const etiket of [tr.announcements.summaryDeadline, tr.announcements.summaryTerm, tr.announcements.summaryPlace, tr.announcements.summaryInfo]) {
      await expect(kutu.getByText(etiket, { exact: true })).toBeVisible()
    }
    await expect(kutu).toContainText('15 Kasım 2026, 23.59')
    await expect(kutu.getByRole('link', { name: new RegExp(tr.nav.registration) })).toHaveAttribute('href', '/tr/kayit-ve-iletisim?program=kuran')
    await expect(kutu.getByText(tr.announcements.writeWhatsapp)).toBeVisible()

    // Özet alanı hiç olmayan duyuru: kutu yalnızca düğmelerle görünür (başlık ve satır yok), Kayıt bağlantısı programsız.
    const sade = KAYITLAR.find((k) => k.category === 'duyuru' && Object.keys(k.summary).length === 0)!
    await ac(page, `/tr/duyurular/${sade.slug}`)
    await expect(page.getByRole('heading', { level: 3, name: tr.announcements.summary })).toHaveCount(0)
    await expect(page.getByText(tr.announcements.summaryDeadline, { exact: true })).toHaveCount(0)
    await expect(page.getByRole('link', { name: new RegExp(tr.nav.registration) }).last()).toHaveAttribute('href', '/tr/kayit-ve-iletisim')
  })

  test('duyurular paylaşım bağlantıları doğru adrese gider ve dış betik yüklenmez', async ({ page }) => {
    const dis: string[] = []
    page.on('request', (r) => {
      const url = new URL(r.url())
      if (!['localhost', '127.0.0.1'].includes(url.hostname) && !/^(data|blob):/.test(r.url())) dis.push(r.url())
    })
    await ac(page, ADRES)
    const yol = encodeURIComponent(`/tr/duyurular/${SABIT.slug}`)
    const wa = page.getByRole('link', { name: tr.announcements.shareWhatsapp })
    await expect(wa).toHaveAttribute('href', /^https:\/\/wa\.me\/\?text=/)
    expect(decodeURIComponent((await wa.getAttribute('href'))!)).toContain(`${SABIT.title.tr} `)
    expect(await wa.getAttribute('href')).toContain(yol)
    await expect(page.getByRole('link', { name: tr.announcements.shareX })).toHaveAttribute('href', new RegExp(`^https://x\\.com/intent/post\\?url=.*${yol}.*&text=`))
    await expect(page.getByRole('link', { name: tr.announcements.shareFacebook })).toHaveAttribute('href', new RegExp(`^https://www\\.facebook\\.com/sharer/sharer\\.php\\?u=.*${yol}`))
    // Paylaşım düğmeleri yeni sekmede ve güvenli açılır.
    await expect(wa).toHaveAttribute('rel', /noopener/)
    expect(dis, `dış istekler: ${dis.join(', ')}`).toEqual([])
  })

  test('duyurular bağlantıyı kopyala adresi panoya yazar', async ({ page, context, browserName }) => {
    test.skip(browserName !== 'chromium', 'Pano izni yalnızca Chromium bağlamında verilir')
    await context.grantPermissions(['clipboard-read', 'clipboard-write'])
    await ac(page, ADRES)
    const dugme = page.getByRole('button', { name: tr.actions.copyLink })
    await tikla(dugme, async () => expect(page.getByText(tr.actions.linkCopied)).toBeVisible())
    const pano = await page.evaluate(() => navigator.clipboard.readText())
    expect(pano.endsWith(`/tr/duyurular/${SABIT.slug}`)).toBe(true)
    expect(pano.startsWith('http')).toBe(true)
  })

  test('duyurular diğer duyurular bu duyuru hariç en yeni üçüdür', async ({ page }) => {
    await ac(page, ADRES)
    const baslik = page.getByRole('heading', { level: 2 }).filter({ hasText: tr.announcements.others })
    await expect(baslik).toBeVisible()
    await expect(page.getByRole('link', { name: new RegExp(`^${tr.announcements.all}`) }).last()).toHaveAttribute('href', '/tr/duyurular')
    const baslikMetinleri = await kartBasliklari(page)
    const beklenen = KAYITLAR.filter((k) => k.slug !== SABIT.slug)
      .sort((a, b) => b.publishedAt.localeCompare(a.publishedAt))
      .slice(0, 3)
      .map((k) => k.title.tr)
    expect(baslikMetinleri).toEqual(beklenen)
    expect(baslikMetinleri).not.toContain(SABIT.title.tr)
  })

  test('duyurular NewsArticle yapısal verisi', async ({ page }) => {
    await ac(page, ADRES)
    const veriler = await page.locator('script[type="application/ld+json"]').allTextContents()
    const makale = veriler.map((v) => JSON.parse(v) as Record<string, unknown>).find((v) => v['@type'] === 'NewsArticle')
    expect(makale).toBeTruthy()
    expect(makale).toMatchObject({ headline: SABIT.title.tr, datePublished: SABIT.publishedAt, publisher: { '@type': 'Organization' } })
    expect(String((makale as { mainEntityOfPage: string }).mainEntityOfPage)).toContain(`/tr/duyurular/${SABIT.slug}`)
    expect(JSON.stringify(makale)).not.toMatch(/\[Telefon\]/)
  })

  test('duyurular telefonda sıra: kapak, özet kutusu, metin, paylaşım', async ({ page }) => {
    await ac(page, ADRES)
    test.skip(!telefonMu(page), 'Sıralama yalnızca telefon düzeninde')
    const y = async (oge: Locator) => (await oge.boundingBox())!.y
    const kapak = await y(page.locator('main img').first())
    const ozet = await y(page.getByRole('complementary', { name: tr.announcements.summary }))
    const metin = await y(page.getByRole('heading', { level: 2, name: 'Kimler katılabilir?' }))
    const paylas = await y(page.getByText(tr.announcements.shareLabel, { exact: true }))
    expect(kapak).toBeLessThan(ozet)
    expect(ozet).toBeLessThan(metin)
    expect(metin).toBeLessThan(paylas)
  })

  test('duyurular bilinmeyen adres 404 verir', async ({ page }) => {
    const yanit = await page.goto('/tr/duyurular/boyle-bir-duyuru-yok')
    expect(yanit?.status()).toBe(404)
  })

  test('duyurular Arapça ayrıntı sağdan sola ve taşmasız', async ({ page }) => {
    await ac(page, `/ar/duyurular/${SABIT.slug}`)
    await expect(page.locator('html')).toHaveAttribute('dir', 'rtl')
    expect(await tasma(page)).toBeLessThanOrEqual(0)
    // Çevirisi olmayan gövde Türkçe gösterilir ve işaretlenir (lang="tr").
    await expect(page.locator('main [lang="tr"]').first()).toBeVisible()
    // Telefon numarası sağdan sola sayfada ters dizilmesin: soldan sağa sarılır.
    await expect(page.getByRole('complementary').locator('bdi[dir="ltr"]').filter({ hasText: /\[Telefon\]|\d/ })).toHaveCount(1)
  })
})
