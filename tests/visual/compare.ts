// Görsel karşılaştırma: uygulama ekranı ↔ design/ekranlar (HTML kipi) veya design/goruntuler (JPG kipi).
// Yöntem ve ölçüt: docs/10-test-ve-kabul.md → "Görsel karşılaştırma yöntemi".
import { existsSync, mkdirSync, readdirSync, readFileSync, writeFileSync } from 'node:fs'
import path from 'node:path'
import { pathToFileURL } from 'node:url'
import type { Browser, BrowserContext, Locator, Page } from '@playwright/test'
import pixelmatch from 'pixelmatch'
import sharp from 'sharp'
import {
  BOLUM_SECICILERI,
  KABUK_PARCALARI,
  PANEL_SECICISI,
  PENCERE,
  type Adim,
  type Ekran,
  type Genislik,
  type GenislikAyari,
} from './ekranlar'
import { guvenliAd } from './secim'

const KOK = process.cwd()
const SABIT_AN = new Date('2026-10-27T16:28:00+03:00')
/** Bölüm / pencere yükseklik farkı eşiği (%). */
export const YUKSEKLIK_ESIGI = 8
const PENCERE_YUKSEKLIGI = 900

// ───────────────────────── yazı tipleri (internetsiz, tekrarlanabilir)

const FONT_PAKETLERI: Array<{ paket: string; dosyalar: string[]; aile?: [string, string] }> = [
  {
    paket: '@fontsource-variable/inter',
    dosyalar: ['wght.css'],
    aile: ['Inter Variable', 'Inter'],
  },
  {
    paket: '@fontsource/playfair-display',
    dosyalar: ['500.css', '600.css', '700.css', '400-italic.css', '500-italic.css'],
  },
  { paket: '@fontsource/amiri', dosyalar: ['400.css', '700.css'] },
  { paket: '@fontsource/noto-sans-arabic', dosyalar: ['400.css', '500.css', '600.css', '700.css'] },
]
const FONT_DIZINI = path.join(KOK, 'node_modules')

let fontCssOnbellek: string | undefined
/** Google Fonts CSS isteğine verilen yanıt: aynı aileler @fontsource dosyalarından. */
export function yerelFontCss(): string {
  if (fontCssOnbellek) return fontCssOnbellek
  const parcalar: string[] = []
  for (const { paket, dosyalar, aile } of FONT_PAKETLERI) {
    for (const dosya of dosyalar) {
      let css = readFileSync(path.join(FONT_DIZINI, paket, dosya), 'utf8')
      css = css.replaceAll(
        'url(./files/',
        `url(https://fonts.gstatic.com/__fontsource/${paket}/files/`,
      )
      if (aile) css = css.replaceAll(`'${aile[0]}'`, `'${aile[1]}'`)
      parcalar.push(css)
    }
  }
  fontCssOnbellek = parcalar.join('\n')
  return fontCssOnbellek
}

export type AgKaydi = {
  /** Yerel yanıtlanan Google Fonts istekleri (dışarı çıkmaz). */
  yerelFont: number
  /** Dışarı çıkması engellenen diğer istekler — boş olmalı. */
  engellenen: string[]
}

const YEREL_PROTOKOLLER = new Set(['file:', 'data:', 'blob:', 'about:'])
const YEREL_SUNUCULAR = new Set(['127.0.0.1', 'localhost', '[::1]'])

/** Yerel olmayan her isteği yakalar: Google Fonts → @fontsource; gerisi engellenir ve kaydedilir. */
export async function yaziTipleriniBagla(context: BrowserContext): Promise<AgKaydi> {
  const kayit: AgKaydi = { yerelFont: 0, engellenen: [] }
  await context.route(
    (url) => !YEREL_PROTOKOLLER.has(url.protocol) && !YEREL_SUNUCULAR.has(url.hostname),
    async (route) => {
      const url = new URL(route.request().url())
      if (url.hostname === 'fonts.googleapis.com') {
        kayit.yerelFont++
        return route.fulfill({
          status: 200,
          contentType: 'text/css; charset=utf-8',
          headers: { 'access-control-allow-origin': '*' },
          body: yerelFontCss(),
        })
      }
      if (url.hostname === 'fonts.gstatic.com' && url.pathname.startsWith('/__fontsource/')) {
        const goreli = decodeURIComponent(url.pathname.slice('/__fontsource/'.length))
        const dosya = path.resolve(FONT_DIZINI, goreli)
        if (
          dosya.startsWith(FONT_DIZINI + path.sep) &&
          goreli.includes('/files/') &&
          existsSync(dosya)
        ) {
          kayit.yerelFont++
          return route.fulfill({
            status: 200,
            contentType: dosya.endsWith('.woff2') ? 'font/woff2' : 'font/woff',
            headers: { 'access-control-allow-origin': '*' },
            body: readFileSync(dosya),
          })
        }
      }
      kayit.engellenen.push(url.href)
      return route.abort()
    },
  )
  return kayit
}

// ───────────────────────── görüntü yardımcıları

type Boyut = { w: number; h: number }
export type Parca = { ad: string; png: Buffer }

async function boyut(png: Buffer): Promise<Boyut> {
  const m = await sharp(png).metadata()
  return { w: m.width ?? 0, h: m.height ?? 0 }
}

async function ham(png: Buffer, w: number, h: number): Promise<Buffer> {
  return sharp(png).extract({ left: 0, top: 0, width: w, height: h }).ensureAlpha().raw().toBuffer()
}

export type FarkSonucu = {
  /** Ortak alandaki farklı piksel yüzdesi. */
  yuzde: number
  ortak: Boyut
  png: Buffer
  /** 900 px'lik pencerelerin her biri için fark yüzdesi. */
  pencereler: number[]
}

/** İki görüntünün ortak (sol üst) alanını `pixelmatch` ile karşılaştırır; pencere pencere de raporlar. */
export async function farkHesapla(a: Buffer, b: Buffer): Promise<FarkSonucu> {
  const [ba, bb] = await Promise.all([boyut(a), boyut(b)])
  const w = Math.min(ba.w, bb.w)
  const h = Math.min(ba.h, bb.h)
  if (w === 0 || h === 0) return { yuzde: 100, ortak: { w, h }, png: a, pencereler: [] }
  const [ra, rb] = await Promise.all([ham(a, w, h), ham(b, w, h)])
  const cikti = Buffer.alloc(w * h * 4)
  let toplam = 0
  const pencereler: number[] = []
  for (let y = 0; y < h; y += PENCERE_YUKSEKLIGI) {
    const hh = Math.min(PENCERE_YUKSEKLIGI, h - y)
    const bas = y * w * 4
    const son = bas + hh * w * 4
    const sayi = pixelmatch(
      ra.subarray(bas, son),
      rb.subarray(bas, son),
      cikti.subarray(bas, son),
      w,
      hh,
      {
        threshold: 0.1,
      },
    )
    toplam += sayi
    pencereler.push((sayi / (w * hh)) * 100)
  }
  const png = await sharp(cikti, { raw: { width: w, height: h, channels: 4 } })
    .png()
    .toBuffer()
  return { yuzde: (toplam / (w * h)) * 100, ortak: { w, h }, png, pencereler }
}

const YASTIK = 24
const ARKA = { r: 96, g: 96, b: 96, alpha: 1 }

async function yanYana(tasarim: Buffer, uygulama: Buffer): Promise<Buffer> {
  const [t, u] = await Promise.all([boyut(tasarim), boyut(uygulama)])
  return sharp({
    create: {
      width: t.w + u.w + YASTIK,
      height: Math.max(t.h, u.h),
      channels: 4,
      background: ARKA,
    },
  })
    .composite([
      { input: tasarim, left: 0, top: 0 },
      { input: uygulama, left: t.w + YASTIK, top: 0 },
    ])
    .png()
    .toBuffer()
}

/** Parçaları alt alta dizer (kabuk karşılaştırması için tek görüntü). */
async function dikeyYigin(parcalar: Parca[]): Promise<Buffer> {
  if (parcalar.length === 0) {
    return sharp({ create: { width: 8, height: 8, channels: 4, background: ARKA } })
      .png()
      .toBuffer()
  }
  const boyutlar = await Promise.all(parcalar.map((p) => boyut(p.png)))
  const genis = Math.max(...boyutlar.map((b) => b.w))
  let top = 0
  const girdiler = parcalar.map((p, i) => {
    const g = { input: p.png, left: 0, top }
    top += (boyutlar[i]?.h ?? 0) + 12
    return g
  })
  return sharp({
    create: { width: genis, height: Math.max(top - 12, 1), channels: 4, background: ARKA },
  })
    .composite(girdiler)
    .png()
    .toBuffer()
}

// ───────────────────────── tasarım kaynakları

const GORUNTULER = path.join(KOK, 'design', 'goruntuler')
const EKRANLAR_HTML = path.join(KOK, 'design', 'ekranlar')

/** JPG kipi: `<Ekran>.jpg` ya da `<Ekran>-01…NN.jpg` dilimleri alt alta; telefon dilimleri (2x) 1x'e küçültülür. */
/** `dogal`: görüntü pencere genişliğine ölçeklenmez (masaüstü panel görüntüleri panelin kendi genişliğindedir, ör. 500 px; telefon görüntüleri 2x). */
export async function jpgBirlestir(ad: string, genislik: Genislik, secenek: { dogal?: boolean } = {}): Promise<Buffer> {
  const klasor = path.join(GORUNTULER, genislik)
  const tek = path.join(klasor, `${ad}.jpg`)
  const dilimDeseni = new RegExp(`^${ad.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}-(\\d{2})\\.jpg$`)
  const dosyalar = existsSync(tek)
    ? [tek]
    : readdirSync(klasor)
        .filter((d) => dilimDeseni.test(d))
        .sort()
        .map((d) => path.join(klasor, d))
  if (dosyalar.length === 0)
    throw new Error(`Tasarım görüntüsü yok: ${path.relative(KOK, tek)} (veya -NN dilimleri)`)

  const hedefGenislik = PENCERE[genislik].width
  const dilimler: Buffer[] = []
  for (const d of dosyalar) {
    const kaynak = sharp(readFileSync(d))
    const { width = 0 } = await kaynak.metadata()
    dilimler.push(
      secenek.dogal || width === hedefGenislik
        ? await kaynak.png().toBuffer()
        : await kaynak.resize({ width: hedefGenislik, kernel: 'lanczos3' }).png().toBuffer(),
    )
  }
  if (dilimler.length === 1 && dilimler[0]) return dilimler[0]
  const boyutlar = await Promise.all(dilimler.map(boyut))
  let top = 0
  const girdiler = dilimler.map((input, i) => {
    const g = { input, left: 0, top }
    top += boyutlar[i]?.h ?? 0
    return g
  })
  return sharp({ create: { width: hedefGenislik, height: top, channels: 4, background: ARKA } })
    .composite(girdiler)
    .png()
    .toBuffer()
}

// ───────────────────────── sayfa işlemleri

function baglam(browser: Browser, genislik: Genislik) {
  return browser.newContext({
    viewport: PENCERE[genislik],
    deviceScaleFactor: 1,
    reducedMotion: 'reduce',
    colorScheme: 'light',
    locale: 'tr-TR',
    timezoneId: 'Europe/Istanbul',
    // Servis çalışanı `page.route` ile taklit edilen yazı tipi isteklerini ve kaydırma/yükleme beklemelerini bozmasın.
    serviceWorkers: 'block',
  })
}

/** Görsellerin ve yazı tiplerinin yüklenmesini bekler; `doldur` ile sayfayı kaydırarak tembel görselleri tetikler. */
async function sayfayiHazirla(page: Page, doldur: boolean): Promise<void> {
  // Üretim CSS'i ekran altı bölümlere `content-visibility: auto` verir (globals.css; Lighthouse LCP). Playwright'ın tam sayfa çekimi görünüm dışı bölümlerin boyamasını atlar ve görüntü
  // BOŞ çıkar: test yalnızca yüksekliği ölçer, içeriği göremez. Çekim sırasında yalnızca test için kapatılır (uygulamanın CSS'i değişmez; yükseklikler `auto` ile zaten gerçek değerdedir).
  await page.addStyleTag({ content: 'main > section, [data-kabuk="alt-bilgi"] { content-visibility: visible !important; contain-intrinsic-size: none !important; }' })
  // Yatay kaydırılan satırlardaki (telefonda kayan kartlar) ekran dışı tembel görseller dikey kaydırmayla tetiklenmez ve `complete` olmaz;
  // aşağıdaki bekleme sonsuza dek sürerdi. Hepsi hemen yüklenir (kaydırma yapılmayan ekran kipinde de).
  await page.evaluate(() => {
    for (const i of document.images) i.loading = 'eager'
  })
  if (doldur) {
    await page.evaluate(async () => {
      const yukseklik = document.documentElement.scrollHeight
      const adim = window.innerHeight
      for (let y = 0; y < yukseklik; y += adim) {
        window.scrollTo(0, y)
        await new Promise((r) => setTimeout(r, 50))
      }
      window.scrollTo(0, 0)
    })
  }
  // Arapça olmayan sayfalarda Arapça web yazı tipleri yükleme sonrası devreye girer (`ArapcaYaziTipiYukleyici`; tasarım Amiri/Noto ile çizilmiştir): geçiş beklenir.
  await page.waitForSelector('html[dir="rtl"], html[data-yazi-tam]', { state: 'attached', timeout: 8000 }).catch(() => {})
  await page.evaluate(async () => {
    await document.fonts.ready
    await Promise.all(
      [...document.images].map((i) =>
        i.complete ? null : new Promise((r) => (i.onload = i.onerror = () => r(null))),
      ),
    )
  })
  await page.waitForTimeout(150)
}

async function adimlariYap(page: Page, adimlar: Adim[] | undefined): Promise<void> {
  for (const adim of adimlar ?? []) {
    if ('tikla' in adim) {
      await page.getByRole(adim.tikla.rol, { name: adim.tikla.ad }).first().click()
      await page.waitForTimeout(200)
    } else {
      await page.locator(adim.bekleSecici).first().waitFor({ state: 'visible' })
    }
  }
}

/** Açık panelin yükseklik ve kaydırma sınırlarını kaldırır (panelin tamamı tek görüntüde). */
async function panelSiniriniKaldir(panel: Locator): Promise<void> {
  await panel.evaluate((kok) => {
    for (const e of [kok, ...kok.querySelectorAll<HTMLElement>('*')]) {
      const el = e as HTMLElement
      const s = getComputedStyle(el)
      if (el === kok || /(auto|scroll)/.test(s.overflowY) || s.maxHeight !== 'none') {
        el.style.setProperty('max-height', 'none', 'important')
        el.style.setProperty('height', 'auto', 'important')
        el.style.setProperty('overflow', 'visible', 'important')
      }
    }
  })
}

/** Seçiciyle eşleşen görünür öğelerin tek tek görüntüleri (belge sırasıyla). */
async function ogeGoruntuleri(page: Page, secici: string): Promise<Parca[]> {
  const loc = page.locator(secici)
  const sayi = await loc.count()
  const cikti: Parca[] = []
  for (let i = 0; i < sayi; i++) {
    const el = loc.nth(i)
    if (!(await el.isVisible())) continue
    const kutu = await el.boundingBox()
    if (!kutu || kutu.height < 1 || kutu.width < 1) continue
    const ad = await el.evaluate(
      (e) => e.id || [...e.classList].slice(0, 3).join('.') || e.tagName.toLowerCase(),
    )
    cikti.push({ ad, png: await el.screenshot({ animations: 'disabled' }) })
  }
  return cikti
}

type Yakalama = { tam: Buffer; parcalar: Parca[] }

async function tasarimHtmlYakala(
  context: BrowserContext,
  ekran: Ekran,
  g: Genislik,
  ayar: GenislikAyari,
  kabukSecicileri: string[] | null,
): Promise<Yakalama> {
  const dosya = path.join(EKRANLAR_HTML, g, `${ekran.ad}.html`)
  if (!existsSync(dosya)) throw new Error(`Tasarım HTML'i yok: ${path.relative(KOK, dosya)}`)
  const page = await context.newPage()
  await page.goto(pathToFileURL(dosya).href, { waitUntil: 'load' })
  const tamSayfa = ayar.goruntu === 'tam'
  await sayfayiHazirla(page, false)
  if (kabukSecicileri) {
    const parcalar: Parca[] = []
    for (const secici of kabukSecicileri) parcalar.push(...(await ogeGoruntuleri(page, secici)))
    return { tam: await dikeyYigin(parcalar), parcalar }
  }
  const tam = await page.screenshot({ fullPage: tamSayfa, animations: 'disabled' })
  const parcalar = tamSayfa ? await ogeGoruntuleri(page, BOLUM_SECICILERI.tasarim) : []
  return { tam, parcalar }
}

async function uygulamaYakala(
  context: BrowserContext,
  baseURL: string,
  ayar: GenislikAyari,
  g: Genislik,
  kabukSecicileri: string[] | null,
): Promise<Yakalama> {
  const page = await context.newPage()
  await page.clock.setFixedTime(SABIT_AN)
  const yanit = await page.goto(new URL(ayar.adres, baseURL).href, { waitUntil: 'load' })
  if (!yanit || !yanit.ok()) {
    throw new Error(
      `Uygulama ${ayar.adres} adresine ${yanit?.status() ?? 'yanıt yok'} döndü (sunucu çalışıyor mu? --dev için pnpm dev:test)`,
    )
  }
  await adimlariYap(page, ayar.adimlar)
  const g_ = ayar.goruntu
  const tamSayfa = g_ === 'tam' || (typeof g_ === 'object' && 'ilk' in g_)
  await sayfayiHazirla(page, tamSayfa || kabukSecicileri !== null)

  if (kabukSecicileri) {
    const parcalar: Parca[] = []
    for (const secici of kabukSecicileri) parcalar.push(...(await ogeGoruntuleri(page, secici)))
    return { tam: await dikeyYigin(parcalar), parcalar }
  }
  if (g_ === 'tam') {
    const tam = await page.screenshot({ fullPage: true, animations: 'disabled' })
    return { tam, parcalar: await ogeGoruntuleri(page, BOLUM_SECICILERI.uygulama) }
  }
  if (g_ === 'ekran')
    return { tam: await page.screenshot({ animations: 'disabled' }), parcalar: [] }
  if (g_ === 'panel') {
    const panel = page.locator(PANEL_SECICISI).first()
    await panel.waitFor({ state: 'visible' })
    await panelSiniriniKaldir(panel)
    await page.waitForTimeout(100)
    return { tam: await panel.screenshot({ animations: 'disabled' }), parcalar: [] }
  }
  if ('ilk' in g_) {
    const tam = await page.screenshot({
      fullPage: true,
      animations: 'disabled',
      clip: { x: 0, y: 0, width: PENCERE[g].width, height: g_.ilk },
    })
    return { tam, parcalar: [] }
  }
  const bolum = page.locator(g_.bolum).first()
  await bolum.waitFor({ state: 'visible' })
  return { tam: await bolum.screenshot({ animations: 'disabled' }), parcalar: [] }
}

// ───────────────────────── kabuk kümesi

function kabukSecicileri(ekran: Ekran): Array<{ ad: string; tasarim: string; uygulama: string }> {
  const K = KABUK_PARCALARI
  if (ekran.kabuk === 'menu') return [K.menu]
  const temel = [K.ustSerit, K.ustCubuk, K.altBilgi, K.sekmeCubugu]
  return ekran.kabuk === 'kabuk-ve-ana-gosterim'
    ? [K.ustSerit, K.ustCubuk, K.anaGosterim, K.altBilgi, K.sekmeCubugu]
    : temel
}

// ───────────────────────── karşılaştırma

export type Durum = 'gecti' | 'kaldi' | 'atlandi'
export type Sonuc = { durum: Durum; ozet: string; klasor: string }

type Satir = {
  ad: string
  tasarimYuksekligi: number
  uygulamaYuksekligi: number
  yukseklikFarki: number
  pikselFarki: number
  tamam: boolean
  not?: string
}

function yuzdeYaz(n: number): string {
  return `%${n.toFixed(1).replace('.', ',')}`
}

async function satirlariKarsilastir(
  tasarim: Parca[],
  uygulama: Parca[],
  eslesme: 'sira' | 'ad',
): Promise<{ satirlar: Satir[]; sorunlar: string[] }> {
  const sorunlar: string[] = []
  const satirlar: Satir[] = []
  if (eslesme === 'sira' && tasarim.length !== uygulama.length) {
    sorunlar.push(`Bölüm sayısı farklı: tasarım ${tasarim.length}, uygulama ${uygulama.length}`)
  }
  const sayi = eslesme === 'sira' ? Math.min(tasarim.length, uygulama.length) : tasarim.length
  for (let i = 0; i < sayi; i++) {
    const t = tasarim[i]
    const u = eslesme === 'sira' ? uygulama[i] : uygulama.find((x) => x.ad === t?.ad)
    if (!t) continue
    if (!u) {
      sorunlar.push(`Uygulamada bulunamadı: ${t.ad}`)
      continue
    }
    const [bt, bu, fark] = await Promise.all([
      boyut(t.png),
      boyut(u.png),
      farkHesapla(t.png, u.png),
    ])
    const yukseklikFarki = (Math.abs(bt.h - bu.h) / bt.h) * 100
    const tamam = yukseklikFarki <= YUKSEKLIK_ESIGI
    if (!tamam)
      sorunlar.push(
        `${t.ad}: yükseklik farkı ${yuzdeYaz(yukseklikFarki)} (eşik %${YUKSEKLIK_ESIGI})`,
      )
    satirlar.push({
      ad: t.ad === u.ad ? t.ad : `${t.ad} ↔ ${u.ad}`,
      tasarimYuksekligi: bt.h,
      uygulamaYuksekligi: bu.h,
      yukseklikFarki,
      pikselFarki: fark.yuzde,
      tamam,
    })
  }
  return { satirlar, sorunlar }
}

function raporYaz(p: {
  ekran: Ekran
  genislik: Genislik
  mod: string
  durum: Durum
  satirlar: Satir[]
  sorunlar: string[]
  tamFark?: FarkSonucu
  tasarimBoyut?: Boyut
  uygulamaBoyut?: Boyut
  ag: AgKaydi[]
  not?: string
}): string {
  const { width: w, height: h } = PENCERE[p.genislik]
  const satir = [
    `# ${p.ekran.ad} · ${p.genislik} (${w}×${h})`,
    '',
    `- Kip: ${p.ekran.kip} · ${p.mod}`,
    `- Karar: **${p.durum === 'gecti' ? 'GEÇTİ' : p.durum === 'kaldi' ? 'KALDI' : 'ATLANDI'}**`,
  ]
  if (p.not) satir.push(`- Not: ${p.not}`)
  if (p.tasarimBoyut) satir.push(`- Tasarım görüntüsü: ${p.tasarimBoyut.w}×${p.tasarimBoyut.h}`)
  if (p.uygulamaBoyut) satir.push(`- Uygulama görüntüsü: ${p.uygulamaBoyut.w}×${p.uygulamaBoyut.h}`)
  const yerel = p.ag.reduce((a, b) => a + b.yerelFont, 0)
  const engel = p.ag.flatMap((a) => a.engellenen)
  satir.push(
    `- Google Fonts: ${yerel} istek yerel dosyalardan yanıtlandı, dışarı çıkan: ${engel.length}`,
  )
  if (engel.length) satir.push(`  - Engellenen dış istekler: ${[...new Set(engel)].join(', ')}`)
  if (p.tamFark) {
    satir.push(
      `- Ortak alan (${p.tamFark.ortak.w}×${p.tamFark.ortak.h}) piksel farkı: ${yuzdeYaz(p.tamFark.yuzde)}` +
        ` · pencere (${PENCERE_YUKSEKLIGI} px) farkları: ${p.tamFark.pencereler.map(yuzdeYaz).join(' · ')}`,
    )
  }
  if (p.satirlar.length) {
    satir.push(
      '',
      '| # | Bölüm | Tasarım yük. | Uygulama yük. | Yükseklik farkı | Piksel farkı | |',
      '|---|---|---|---|---|---|---|',
      ...p.satirlar.map(
        (s, i) =>
          `| ${i + 1} | ${s.ad} | ${s.tasarimYuksekligi} | ${s.uygulamaYuksekligi} | ${yuzdeYaz(s.yukseklikFarki)} | ${yuzdeYaz(s.pikselFarki)} | ${s.tamam ? '✓' : '✗'} |`,
      ),
    )
  }
  if (p.sorunlar.length) satir.push('', '## Sorunlar', ...p.sorunlar.map((s) => `- ${s}`))
  satir.push(
    '',
    '_Piksel farkı yalnızca raporlanır; fotoğraf içeriği, yazı tipi kenar yumuşatması ve `design/README.md` → "Veriye bağlı kabul edilen farklar" dışındaki farklar düzeltilir._',
  )
  return satir.join('\n') + '\n'
}

export type KarsilastirmaSecenekleri = { kabuk: boolean; baseURL: string }

export async function karsilastir(
  browser: Browser,
  ekran: Ekran,
  g: Genislik,
  secenekler: KarsilastirmaSecenekleri,
): Promise<Sonuc> {
  const ayar = ekran.genislikler[g]
  if (!ayar) throw new Error(`${ekran.ad} için ${g} genişliği tanımlı değil`)
  const klasor = path.join(KOK, 'test-results', 'visual', guvenliAd(ekran.ad), g)
  mkdirSync(klasor, { recursive: true })

  // Kabuk kipi: `--kabuk` ile ya da kabuk (+ ana gösterim) ekranı (Arapca-Ana-Sayfa) her zaman.
  const kabukKipi = secenekler.kabuk || ekran.kabuk === 'kabuk-ve-ana-gosterim' || ekran.kabuk === 'kabuk'
  const kabuk = kabukKipi ? kabukSecicileri(ekran) : null
  const mod = kabukKipi ? 'kabuk' : typeof ayar.goruntu === 'string' ? ayar.goruntu : 'kısmi'

  const tasarimCtx = await baglam(browser, g)
  const uygulamaCtx = await baglam(browser, g)
  const ag = [await yaziTipleriniBagla(tasarimCtx), await yaziTipleriniBagla(uygulamaCtx)]
  try {
    // 1) Tasarım tarafı
    let tasarim: Yakalama
    if (ekran.kip === 'jpg' && !kabukKipi) {
      tasarim = { tam: await jpgBirlestir(ekran.ad, g, { dogal: g === 'masaustu' && ayar.goruntu === 'panel' }), parcalar: [] }
    } else {
      tasarim = await tasarimHtmlYakala(
        tasarimCtx,
        ekran,
        g,
        ayar,
        kabuk ? kabuk.map((k) => k.tasarim) : null,
      )
    }
    writeFileSync(path.join(klasor, 'tasarim.png'), tasarim.tam)
    const tasarimBoyut = await boyut(tasarim.tam)

    // 2) Hazır değil → atla (tasarım görüntüsü üretildi)
    if (!ekran.hazir && !secenekler.kabuk) {
      const not =
        'Ekran hazır değil (tests/visual/ekranlar.ts → hazir: false); yalnızca tasarım görüntüsü üretildi.'
      writeFileSync(
        path.join(klasor, 'rapor.md'),
        raporYaz({
          ekran,
          genislik: g,
          mod,
          durum: 'atlandi',
          satirlar: [],
          sorunlar: [],
          tasarimBoyut,
          ag,
          not,
        }),
      )
      const sizan = ag.flatMap((a) => a.engellenen)
      if (sizan.length) {
        return {
          durum: 'kaldi',
          ozet: `Dışarı çıkması engellenen istekler: ${[...new Set(sizan)].join(', ')}`,
          klasor,
        }
      }
      return { durum: 'atlandi', ozet: not, klasor }
    }

    // 3) Uygulama tarafı
    const uygulama = await uygulamaYakala(
      uygulamaCtx,
      secenekler.baseURL,
      ayar,
      g,
      kabuk ? kabuk.map((k) => k.uygulama) : null,
    )
    writeFileSync(path.join(klasor, 'uygulama.png'), uygulama.tam)
    const uygulamaBoyut = await boyut(uygulama.tam)

    // 4) Karşılaştırma
    const sorunlar: string[] = []
    let satirlar: Satir[] = []
    if (kabuk) {
      // Parçalar seçici sırasıyla toplandı ve yalnızca görünür olanlar alındı: tasarımda görünmeyen parça
      // (ör. masaüstünde sekme çubuğu) uygulamada da görünmemelidir; sayı farkı sorun olarak raporlanır.
      const sonuc = await satirlariKarsilastir(tasarim.parcalar, uygulama.parcalar, 'sira')
      satirlar = sonuc.satirlar
      sorunlar.push(...sonuc.sorunlar)
    } else if (typeof ayar.goruntu === 'string' && ayar.goruntu === 'tam' && ekran.kip === 'html') {
      const sonuc = await satirlariKarsilastir(tasarim.parcalar, uygulama.parcalar, 'sira')
      satirlar = sonuc.satirlar
      sorunlar.push(...sonuc.sorunlar)
    } else {
      // JPG kipi ve tek görüntülü durumlar: toplam yükseklik
      const yukseklikFarki = (Math.abs(tasarimBoyut.h - uygulamaBoyut.h) / tasarimBoyut.h) * 100
      if (ayar.goruntu !== 'ekran' && yukseklikFarki > YUKSEKLIK_ESIGI) {
        sorunlar.push(
          `Toplam yükseklik farkı ${yuzdeYaz(yukseklikFarki)} (tasarım ${tasarimBoyut.h}, uygulama ${uygulamaBoyut.h}; eşik %${YUKSEKLIK_ESIGI})`,
        )
      }
    }

    const tamFark = await farkHesapla(tasarim.tam, uygulama.tam)
    writeFileSync(path.join(klasor, 'fark.png'), tamFark.png)
    writeFileSync(path.join(klasor, 'yan-yana.png'), await yanYana(tasarim.tam, uygulama.tam))

    const engellenen = ag.flatMap((a) => a.engellenen)
    if (engellenen.length)
      sorunlar.push(`Dışarı çıkması engellenen istekler: ${[...new Set(engellenen)].join(', ')}`)

    const durum: Durum = sorunlar.length === 0 ? 'gecti' : 'kaldi'
    writeFileSync(
      path.join(klasor, 'rapor.md'),
      raporYaz({
        ekran,
        genislik: g,
        mod,
        durum,
        satirlar,
        sorunlar,
        tamFark,
        tasarimBoyut,
        uygulamaBoyut,
        ag,
      }),
    )
    return {
      durum,
      ozet: durum === 'gecti' ? 'Ölçüt sağlandı' : sorunlar.join('\n'),
      klasor,
    }
  } finally {
    await Promise.all([tasarimCtx.close(), uygulamaCtx.close()])
  }
}
