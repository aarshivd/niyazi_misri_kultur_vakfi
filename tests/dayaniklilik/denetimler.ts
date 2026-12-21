// Dayanıklılık denetimleri (docs/10 → "Zorlama verisi ve dayanıklılık"): bir sayfa yüklenmiş tarayıcıda çalışır; `tests/dayaniklilik/*.spec.ts` ve `pnpm denetle:canli` aynı işlevleri kullanır.
// Denetimler: (1) yatay taşma yok, (2) taşan metin kabı yok, (3) kırık görsel yok, (4) görünür metinde undefined/NaN/[object Object]/{yer tutucu} yok, (5) konsolda hata yok,
// (6) tıklanabilir öğeler yeterince büyük. Bulgular `error` (testi kırar) ve `warning` (rapora yazılır) olarak ayrılır.
import { appendFileSync, existsSync, mkdirSync, writeFileSync } from 'node:fs'
import path from 'node:path'
import type { ConsoleMessage, Page } from '@playwright/test'

export type DayanikBulgu = { seviye: 'error' | 'warning'; kod: string; ileti: string }

// Tasarımın bilinçli ölçüleri (reference.css: filtre çipleri 38–40 px, masaüstü üst çubuk bağlantıları 22 px) 44 px'in altındadır; bunlar uyarı olarak raporlanır. 24 px'in altı (WCAG 2.2 AA en az hedef) dar genişlikte hatadır.
const DOKUNMA_UYARI_PX = 44
const DOKUNMA_HATA_PX = 24

// Gürültü: yalnızca geliştirme sunucusuna özgü, uygulama hatası olmayan konsol iletileri (ör. Next 16 geliştirme kipinde 404 sayfası istemcide yeniden çizilirken React'in betik uyarısı).
const GURULTU = [/Download the React DevTools/i, /Encountered a script tag while rendering React component/i, /\[Fast Refresh\]/i, /hydrat/i, /loading="eager"|loading=eager/i, /Failed to load resource: the server responded with a status of 404 \(Not Found\)/i]

export function konsolDinle(page: Page): { hatalar: string[]; kapat: () => void } {
  const hatalar: string[] = []
  const konsol = (m: ConsoleMessage) => {
    if (m.type() !== 'error') return
    const metin = m.text()
    if (!GURULTU.some((g) => g.test(metin))) hatalar.push(metin.slice(0, 240))
  }
  const sayfaHatasi = (hata: Error) => hatalar.push(`sayfa hatası: ${hata.message.slice(0, 240)}`)
  page.on('console', konsol)
  page.on('pageerror', sayfaHatasi)
  return {
    hatalar,
    kapat: () => {
      page.off('console', konsol)
      page.off('pageerror', sayfaHatasi)
    },
  }
}

// Tembel yüklenen görseller ve bölümler yüklensin diye sayfa baştan sona kaydırılır, sonra başa dönülür.
export async function sayfayiHazirla(page: Page): Promise<void> {
  await page.evaluate(async () => {
    const bekle = (ms: number) => new Promise((r) => setTimeout(r, ms))
    const adim = Math.max(300, Math.floor(window.innerHeight * 0.8))
    for (let y = 0; y < document.documentElement.scrollHeight + adim; y += adim) {
      window.scrollTo(0, y)
      await bekle(60)
    }
    window.scrollTo(0, 0)
    await bekle(150)
  })
  // Görsellerin bitmesi için kısa bekleme (kırık görsel denetimi tamamlanmamış görseli kırık saymasın).
  await page
    .waitForFunction(() => [...document.images].every((i) => i.complete || i.loading === 'lazy'), undefined, { timeout: 15_000 })
    .catch(() => undefined)
  await page.waitForTimeout(300)
}

type SayfaSonucu = {
  yatayTasma: { kaydirma: number; pencere: number } | null
  tasanlar: { etiket: string; metin: string; fark: number }[]
  kirikGorseller: string[]
  bozukMetin: string[]
  kucukHedefler: { etiket: string; metin: string; genislik: number; yukseklik: number; baglanti: boolean }[]
}

// Sayfa içinde çalışır (serileştirilir): dış değişken kullanmaz.
function sayfaIcindeDenetle(esikler: { uyari: number; hata: number }): SayfaSonucu {
  const tarif = (el: Element): string => {
    const sinif = typeof (el as HTMLElement).className === 'string' ? (el as HTMLElement).className.split(/\s+/).filter(Boolean).slice(0, 2).join('.') : ''
    return `${el.tagName.toLowerCase()}${sinif ? `.${sinif}` : ''}`
  }
  const kisa = (s: string | null | undefined): string => (s ?? '').replace(/\s+/g, ' ').trim().slice(0, 60)
  const gorunur = (el: Element): boolean => {
    const r = el.getBoundingClientRect()
    const s = getComputedStyle(el)
    return r.width > 0 && r.height > 0 && s.visibility !== 'hidden' && s.display !== 'none' && Number(s.opacity) !== 0
  }
  // Bilinçli yatay kaydırmalı satırlar (hızlı erişim şeridi, çipler, ciltler…): içindeki taşma kusur değildir.
  const kaydirmaIcinde = (el: Element): boolean => {
    for (let p: Element | null = el; p && p !== document.body; p = p.parentElement) {
      const ox = getComputedStyle(p).overflowX
      if (ox === 'auto' || ox === 'scroll') return true
    }
    return false
  }

  const yatay = document.documentElement.scrollWidth > window.innerWidth + 1 ? { kaydirma: document.documentElement.scrollWidth, pencere: window.innerWidth } : null

  const tasanlar: SayfaSonucu['tasanlar'] = []
  for (const el of document.body.querySelectorAll('*')) {
    if (el.closest('script, style, svg, [data-onizleme-hap], nextjs-portal')) continue
    const s = getComputedStyle(el)
    if (s.overflowX !== 'visible' || s.display === 'inline' || s.display === 'contents') continue
    const dogrudanMetin = [...el.childNodes].some((n) => n.nodeType === 3 && (n.textContent ?? '').trim() !== '')
    if (!dogrudanMetin || !gorunur(el)) continue
    const h = el as HTMLElement
    if (h.scrollWidth > h.clientWidth + 1 && !kaydirmaIcinde(el)) tasanlar.push({ etiket: tarif(el), metin: kisa(el.textContent), fark: h.scrollWidth - h.clientWidth })
  }

  const kirik: string[] = []
  for (const img of document.images) {
    if (!gorunur(img) && img.loading !== 'lazy') continue
    const src = img.currentSrc || img.src
    if (!src || src.startsWith('data:')) continue
    if (img.complete && img.naturalWidth === 0) kirik.push(src.slice(0, 120))
  }

  const metin = document.body.innerText
  const bozuk: string[] = []
  for (const [kalip, ad] of [
    [/(?<![\w$.])undefined(?![\w])/, 'undefined'],
    [/(?<![\w$.])NaN(?![\w])/, 'NaN'],
    [/\[object Object\]/, '[object Object]'],
    [/\{[A-Za-z_][A-Za-z0-9_]*\}/, 'işlenmemiş {yer tutucu}'],
  ] as [RegExp, string][]) {
    if (kalip.test(metin)) bozuk.push(ad)
  }

  const kucuk: SayfaSonucu['kucukHedefler'] = []
  for (const el of document.querySelectorAll('a[href], button, [role="button"], [role="tab"], summary, input:not([type="hidden"]), select')) {
    if (!gorunur(el) || el.closest('[data-onizleme-hap], nextjs-portal')) continue
    const r = el.getBoundingClientRect()
    // Metin içindeki bağlantılar ve ekran dışı atlama bağlantıları sayılmaz.
    if (el.tagName === 'A' && getComputedStyle(el).display === 'inline') continue
    if (r.right < 0 || r.bottom < 0) continue
    // Yalnızca ekran okuyucuya açık öğeler (atlama bağlantısı: 1×1 px, odaklanınca görünür) hedef sayılmaz.
    if (r.width <= 2 || r.height <= 2) continue
    if (Math.min(r.width, r.height) < esikler.uyari) kucuk.push({ etiket: tarif(el), metin: kisa(el.textContent || el.getAttribute('aria-label')), genislik: Math.round(r.width), yukseklik: Math.round(r.height), baglanti: el.tagName === 'A' })
  }
  return { yatayTasma: yatay, tasanlar, kirikGorseller: kirik, bozukMetin: bozuk, kucukHedefler: kucuk }
}

/** Sayfa hazırlandıktan sonra çağrılır; bulguları döndürür (konsol hataları ayrıca `konsolDinle`'den). */
export async function sayfayiDenetle(page: Page): Promise<DayanikBulgu[]> {
  const s = await page.evaluate(sayfaIcindeDenetle, { uyari: DOKUNMA_UYARI_PX, hata: DOKUNMA_HATA_PX })
  const bulgular: DayanikBulgu[] = []
  if (s.yatayTasma) bulgular.push({ seviye: 'error', kod: 'yatay-tasma', ileti: `Sayfa yatay taşıyor: içerik ${s.yatayTasma.kaydirma} px, pencere ${s.yatayTasma.pencere} px.` })
  for (const t of s.tasanlar.slice(0, 10)) bulgular.push({ seviye: 'error', kod: 'tasan-oge', ileti: `${t.etiket} taşıyor (${t.fark} px): "${t.metin}"` })
  for (const g of s.kirikGorseller.slice(0, 10)) bulgular.push({ seviye: 'error', kod: 'kirik-gorsel', ileti: `Görsel yüklenemedi: ${g}` })
  for (const b of s.bozukMetin) bulgular.push({ seviye: 'error', kod: 'bozuk-metin', ileti: `Görünür metinde ${b} var.` })
  // 24 px altı yalnızca dar (dokunmatik) genişlikte hatadır; masaüstünde fare imleci için metin bağlantıları (üst çubuk) tasarım ölçüsündedir ve uyarı olarak raporlanır.
  const dokunmatik = page.viewportSize() !== null && (page.viewportSize()?.width ?? 1440) <= 700
  // Metin bağlantıları (içerik yolu, alt bilgi dil listesi) tasarım ölçüsündedir: uyarı. Düğme ve form denetimleri 24 px altında hatadır.
  const hatali = dokunmatik ? s.kucukHedefler.filter((k) => !k.baglanti && Math.min(k.genislik, k.yukseklik) < DOKUNMA_HATA_PX) : []
  const uyarili = s.kucukHedefler.filter((k) => !hatali.includes(k))
  for (const k of hatali.slice(0, 10)) bulgular.push({ seviye: 'error', kod: 'dokunma-hedefi', ileti: `${k.etiket} çok küçük (${k.genislik}×${k.yukseklik}): "${k.metin}"` })
  if (uyarili.length > 0) bulgular.push({ seviye: 'warning', kod: 'dokunma-hedefi', ileti: `${uyarili.length} tıklanabilir öğe ${DOKUNMA_UYARI_PX} px'in altında (tasarım ölçüleri): ${uyarili.slice(0, 3).map((k) => `${k.etiket} ${k.genislik}×${k.yukseklik}`).join('; ')}` })
  return bulgular
}

// --- Rapor -------------------------------------------------------------------------------------------------------------------------------------

export const RAPOR_KLASORU = path.join('test-results', 'dayaniklilik')

export type RaporSatiri = { sayfa: string; genislik: number; dil: string; bulgular: DayanikBulgu[]; goruntu?: string }

/** `rapor.md` dosyasına satır ekler (dosya yoksa başlıkla oluşturur). `klasor` canlı denetimde `test-results/canli`dır. */
export function rapora(satir: RaporSatiri, klasor: string = RAPOR_KLASORU): void {
  mkdirSync(klasor, { recursive: true })
  const dosya = path.join(klasor, 'rapor.md')
  if (!existsSync(dosya)) writeFileSync(dosya, '# Dayanıklılık raporu\n\n| Sayfa | Genişlik | Dil | Bulgu | Ekran görüntüsü |\n|---|---|---|---|---|\n')
  const bulgu = satir.bulgular.length === 0 ? 'temiz' : satir.bulgular.map((b) => `**${b.seviye === 'error' ? 'HATA' : 'uyarı'}** ${b.kod}: ${b.ileti.replace(/\|/g, '/')}`).join('<br>')
  appendFileSync(dosya, `| ${satir.sayfa} | ${satir.genislik} | ${satir.dil} | ${bulgu} | ${satir.goruntu ?? ''} |\n`)
}
