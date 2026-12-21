// Gece denetiminin site taraması (docs/12 → "Gece denetimi"): sitenin kendi içinden (`INTERNAL_URL`) sayfalar istenir; her yanıtta durum kodu, başlık, `lang`/`dir`, görünür metindeki bozuk değerler,
// yasak ifadeler ve medrese koordinatı aranır; HTML'deki iç bağlantılar ve görseller beklenen yanıtla doğrulanır.
//
// KONUM: veritabanındaki gerçek koordinatlar 5, 4 ve 3 ondalıkla aranır; bulunursa YALNIZCA adres ve medrese kısa adı bildirilir. Değerler hiçbir iletiye, günlüğe veya sonuca yazılmaz.
// `/api/harita/*` bağlantıları istenmez (yönlendirme adresi koordinat içerir; geçerliliği veriden denetlenir).
//
// Saf kısımlar (ayrıştırma, inceleme) ağsız birim testlenir; ağ kısmı (`siteyiTara`) `getir` işleviyle sahte yanıtlarla denenir.
import { icerikKurallariniUygula, koordinatBicimleri } from '../denetim/icerik-kurallari'
import { DILLER, type Dil } from '../dil-kodlari'

export type TaramaBulgusu = {
  level: 'error' | 'warning' | 'info'
  check: string
  message: string
  url: string
  fix?: string
  adminUrl?: string
}

export type KonumAramasi = { slug: string; sayilar: number[] }

// --- HTML ayrıştırma (bağımlılık yok; yalnızca denetim için yeterli kaba çözümleme) ----------------------------------------------------------------

const VARLIKLAR: Record<string, string> = { '&amp;': '&', '&lt;': '<', '&gt;': '>', '&quot;': '"', '&#39;': "'", '&#x27;': "'", '&nbsp;': ' ' }

function varliklariCoz(metin: string): string {
  return metin.replace(/&(?:amp|lt|gt|quot|nbsp|#39|#x27);/g, (m) => VARLIKLAR[m] ?? m)
}

/** Ziyaretçinin gördüğü metin: betik, stil, `noscript`, `template` ve etiketler ayıklanır. */
export function gorunurMetin(html: string): string {
  const govde = html.replace(/<(script|style|noscript|template|svg)\b[\s\S]*?<\/\1>/gi, ' ')
  return varliklariCoz(govde.replace(/<[^>]+>/g, ' ')).replace(/\s+/g, ' ').trim()
}

export type HtmlBilgisi = { baslik: string | null; h1Sayisi: number; lang: string | null; dir: string | null }

export function htmlBilgisi(html: string): HtmlBilgisi {
  const etiket = /<html\b([^>]*)>/i.exec(html)?.[1] ?? ''
  const oznitelik = (ad: string): string | null => new RegExp(`\\b${ad}\\s*=\\s*"([^"]*)"`, 'i').exec(etiket)?.[1] ?? null
  const baslik = /<title\b[^>]*>([\s\S]*?)<\/title>/i.exec(html)?.[1]
  return {
    baslik: baslik !== undefined ? varliklariCoz(baslik).trim() || null : null,
    h1Sayisi: (html.match(/<h1\b/gi) ?? []).length,
    lang: oznitelik('lang'),
    dir: oznitelik('dir'),
  }
}

const ATLANAN_BAGLANTILAR = /^\/(?:api\/harita\/|_next\/static\/|__nextjs|~offline|serwist\/)/

/** HTML'deki iç sayfa bağlantıları ve iç görsel adresleri (tekrarsız; dış adres, `tel:`, `mailto:`, `#` ve `/api/harita/*` hariç). */
export function baglantilariCikar(html: string): { sayfalar: string[]; gorseller: string[] } {
  const sayfalar = new Set<string>()
  const gorseller = new Set<string>()
  const ekle = (kume: Set<string>, ham: string) => {
    const adres = varliklariCoz(ham.trim())
    if (!adres.startsWith('/') || adres.startsWith('//') || ATLANAN_BAGLANTILAR.test(adres)) return
    kume.add(adres.split('#')[0] || '/')
  }
  for (const e of html.matchAll(/<a\b[^>]*?\bhref\s*=\s*"([^"]*)"/gi)) ekle(sayfalar, e[1] ?? '')
  for (const e of html.matchAll(/<img\b[^>]*?\bsrc\s*=\s*"([^"]*)"/gi)) ekle(gorseller, e[1] ?? '')
  return { sayfalar: [...sayfalar], gorseller: [...gorseller] }
}

// --- Bir yanıtın incelenmesi -----------------------------------------------------------------------------------------------------------------

// Görünür metinde asla bulunmaması gereken değerler (işlenmemiş veri).
const BOZUK_DEGERLER: [RegExp, string][] = [
  [/(?<![\w$.])undefined(?![\w])/, '"undefined"'],
  [/(?<![\w$.])NaN(?![\w])/, '"NaN"'],
  [/\[object Object\]/, '"[object Object]"'],
  [/\{[A-Za-z_][A-Za-z0-9_]*\}/, 'işlenmemiş {yer tutucu}'],
]
const KOSELI_YER_TUTUCU = /\[(?=[^\]\n]*[A-Za-zÇĞİÖŞÜçğıöşü])[^[\]\n]{2,60}\]/

export type IncelemeGirdisi = {
  adres: string
  dil: Dil | null
  durum: number
  html: string
  /** Beklenen durum kodu (öntanımlı 200). */
  beklenen?: number
  konumlar?: readonly KonumAramasi[]
  adminUrl?: string
}

const koordinatVar = (metin: string, sayi: number): boolean =>
  koordinatBicimleri(sayi).some((b) => new RegExp(`(?<![\\d.])${b.replace('.', '\\.')}(?!\\d)`).test(metin))

/** Bir sayfa yanıtının bulguları. */
export function sayfayiIncele(g: IncelemeGirdisi): TaramaBulgusu[] {
  const bulgular: TaramaBulgusu[] = []
  const ek = g.adminUrl ? { adminUrl: g.adminUrl } : {}
  const ekle = (level: TaramaBulgusu['level'], check: string, message: string, fix?: string) => bulgular.push({ level, check, message, url: g.adres, ...(fix ? { fix } : {}), ...ek })
  const beklenen = g.beklenen ?? 200

  if (g.durum !== beklenen) {
    ekle(
      'error',
      'sayfa-durumu',
      beklenen === 404 ? `Olmayan bir adres ${g.durum} döndürdü (404 beklenirdi).` : `Sayfa ${g.durum} döndürdü (${beklenen} beklenirdi).`,
      beklenen === 404 ? 'Hata sayfası yapılandırmasını kontrol edin.' : 'Sayfayı yayınlayın veya bu adrese giden bağlantıları düzeltin.',
    )
    return bulgular
  }

  // Konum: veritabanındaki gerçek değerler (değer asla iletiye yazılmaz).
  for (const konum of g.konumlar ?? []) {
    if (konum.sayilar.some((s) => koordinatVar(g.html, s))) {
      ekle('error', 'konum-sizintisi', `Sayfada "${konum.slug}" medresesinin koordinatı bulundu.`, 'Koordinat sayfaya, RSC verisine veya istemci verisine girmemeli; sorunu geliştiriciye iletin.')
    }
  }

  if (beklenen === 404) return bulgular

  const bilgi = htmlBilgisi(g.html)
  if (!bilgi.baslik) ekle('error', 'baslik-yok', 'Sayfanın başlığı (title) boş.', 'Sayfa başlığını yazın.')
  if (bilgi.h1Sayisi === 0) ekle('warning', 'h1-yok', 'Sayfada ana başlık (h1) yok.', 'Sayfanın ilk bloğunun başlığını doldurun.')
  if (bilgi.h1Sayisi > 1) ekle('warning', 'h1-fazla', `Sayfada ${bilgi.h1Sayisi} ana başlık (h1) var; bir tane olmalı.`, 'Yalnızca ilk blok başlık olmalı.')
  if (g.dil) {
    if (bilgi.lang !== g.dil) ekle('error', 'dil-yonu', `Sayfanın dil işareti "${bilgi.lang ?? 'yok'}"; "${g.dil}" olmalı.`)
    const yon = g.dil === 'ar' ? 'rtl' : 'ltr'
    if (bilgi.dir !== yon) ekle('error', 'dil-yonu', `Sayfanın yazı yönü "${bilgi.dir ?? 'yok'}"; "${yon}" olmalı.`)
  }

  const metin = gorunurMetin(g.html)
  for (const [kalip, ad] of BOZUK_DEGERLER) {
    if (kalip.test(metin)) ekle('error', 'bozuk-deger', `Görünür metinde ${ad} var.`, 'İlgili alanı veya arayüz metnini kontrol edin; bu değer ziyaretçiye görünmemeli.')
  }
  // `[object Object]` ayrıca (hata olarak) bildirilir; yer tutucu sayılmaz.
  if (KOSELI_YER_TUTUCU.test(metin.replace(/\[object Object\]/g, ''))) ekle('warning', 'yer-tutucu', 'Görünür metinde köşeli parantezli yer tutucu var.', 'Yer tutucuyu gerçek bilgiyle değiştirin.')

  if (g.dil) {
    const yasaklar = icerikKurallariniUygula(metin, g.dil).filter((e) => e.seviye === 'engel')
    for (const e of yasaklar) {
      const gizli = e.kod === 'koordinat' || e.kod === 'harita-baglantisi'
      ekle('error', 'yasak-ifade', gizli ? `Görünür metinde ${e.kod === 'koordinat' ? 'koordinat' : 'harita bağlantısı'} var.` : `Görünür metinde yasak ifade var: "${e.ifade}".`, 'İlgili içeriği düzeltin (içerik kuralları).')
    }
  }
  return bulgular
}

// --- Taranacak adresler --------------------------------------------------------------------------------------------------------------------

const SABIT_SAYFALAR = ['vakfimiz', 'risale-i-nur', 'programlar', 'medreseler', 'duyurular', 'kayit-ve-iletisim', 'kvkk', 'cerez-politikasi', 'kunye'] as const

export type TaranacakAdres = { adres: string; dil: Dil | null; beklenen?: number; adminUrl?: string }

/** Yayındaki dillerde ana sayfa, sabit sayfalar, her duyuru ve Sayfalar kaydı, 404 sınaması ve site haritası. */
export function taranacakAdresler(girdi: {
  diller: readonly string[]
  duyuruSlugleri: readonly { slug: string; adminUrl?: string }[]
  sayfaSlugleri: readonly { slug: string; adminUrl?: string }[]
  sabitAdminUrl?: Record<string, string>
}): TaranacakAdres[] {
  const sonuc: TaranacakAdres[] = []
  for (const dil of DILLER.filter((d) => girdi.diller.includes(d))) {
    sonuc.push({ adres: `/${dil}`, dil, ...(girdi.sabitAdminUrl?.['/'] ? { adminUrl: girdi.sabitAdminUrl['/'] } : {}) })
    for (const s of SABIT_SAYFALAR) sonuc.push({ adres: `/${dil}/${s}`, dil, ...(girdi.sabitAdminUrl?.[s] ? { adminUrl: girdi.sabitAdminUrl[s] } : {}) })
    for (const d of girdi.duyuruSlugleri) sonuc.push({ adres: `/${dil}/duyurular/${d.slug}`, dil, ...(d.adminUrl ? { adminUrl: d.adminUrl } : {}) })
    for (const p of girdi.sayfaSlugleri) sonuc.push({ adres: `/${dil}/${p.slug}`, dil, ...(p.adminUrl ? { adminUrl: p.adminUrl } : {}) })
    sonuc.push({ adres: `/${dil}/yok-boyle`, dil, beklenen: 404 })
  }
  return sonuc
}

// --- Ağ kısmı ------------------------------------------------------------------------------------------------------------------------------

export type Getir = (adres: string) => Promise<{ durum: number; konum: string | null; govde: string | null }>

/** Gerçek `fetch` ile: yönlendirmeler izlenmez (308 görünsün); gövde yalnızca metin sayfalarında okunur. Ayrı IP başlığı yok: üretimde `CF-Connecting-IP`siz iç istek hız sınırından muaftır. */
export function agGetir(taban: string, zamanAsimiMs = 30_000): Getir {
  return async (adres) => {
    const yanit = await fetch(`${taban}${adres}`, {
      redirect: 'manual',
      headers: { 'User-Agent': 'niyazi-misri-site-denetimi', Accept: 'text/html,application/xhtml+xml,application/xml,image/*,*/*' },
      signal: AbortSignal.timeout(zamanAsimiMs),
      cache: 'no-store',
    })
    const tur = yanit.headers.get('content-type') ?? ''
    const metinMi = /text\/|application\/(xml|json|xhtml)/.test(tur)
    const govde = metinMi ? await yanit.text() : null
    if (!metinMi) await yanit.body?.cancel().catch(() => undefined)
    return { durum: yanit.status, konum: yanit.headers.get('location'), govde }
  }
}

export type TaramaSonucu = { bulgular: TaramaBulgusu[]; istatistik: { sayfa: number; baglanti: number; gorsel: number; atlanan: number } }

const BAGLANTI_SINIRI = 400
const PARALEL = 4

async function sinirliParalel<T>(liste: readonly T[], is: (oge: T) => Promise<void>): Promise<void> {
  for (let i = 0; i < liste.length; i += PARALEL) await Promise.all(liste.slice(i, i + PARALEL).map(is))
}

export async function siteyiTara(girdi: {
  adresler: readonly TaranacakAdres[]
  konumlar: readonly KonumAramasi[]
  getir: Getir
  /** Bir iç bağlantının ait olduğu yönetim adresi (yoksa boş). */
  adminBul?: (adres: string) => string | undefined
}): Promise<TaramaSonucu> {
  const bulgular: TaramaBulgusu[] = []
  const gorulen = new Map<string, number>()
  const baglantilar = new Map<string, string>() // adres → ilk bulunduğu sayfa
  const gorseller = new Map<string, string>()
  let atlanan = 0

  const hataBulgusu = (adres: string, hata: unknown): TaramaBulgusu => ({
    level: 'error',
    check: 'sayfa-durumu',
    message: `İstek tamamlanamadı: ${hata instanceof Error ? hata.name : 'bilinmeyen hata'}.`,
    url: adres,
    fix: 'Sunucunun çalıştığını ve sayfanın yanıt verdiğini kontrol edin.',
  })

  await sinirliParalel(girdi.adresler, async (hedef) => {
    try {
      const y = await girdi.getir(hedef.adres)
      gorulen.set(hedef.adres, y.durum)
      bulgular.push(...sayfayiIncele({ adres: hedef.adres, dil: hedef.dil, durum: y.durum, html: y.govde ?? '', beklenen: hedef.beklenen, konumlar: girdi.konumlar, adminUrl: hedef.adminUrl }))
      if (y.durum === 200 && y.govde) {
        const b = baglantilariCikar(y.govde)
        for (const a of b.sayfalar) if (!baglantilar.has(a)) baglantilar.set(a, hedef.adres)
        for (const a of b.gorseller) if (!gorseller.has(a)) gorseller.set(a, hedef.adres)
      }
    } catch (hata) {
      bulgular.push(hataBulgusu(hedef.adres, hata))
    }
  })

  // Site haritası.
  try {
    const y = await girdi.getir('/sitemap.xml')
    if (y.durum !== 200 || !y.govde?.includes('<urlset')) {
      bulgular.push({ level: 'error', check: 'site-haritasi', message: `Site haritası beklenen biçimde değil (durum ${y.durum}).`, url: '/sitemap.xml', fix: 'Site haritası yapılandırmasını kontrol edin.' })
    }
  } catch (hata) {
    bulgular.push(hataBulgusu('/sitemap.xml', hata))
  }

  // İç bağlantılar ve görseller: beklenen yanıt sayfa/görsel için 200; eski kısa ad 308 (uyarı).
  const sinirla = (harita: Map<string, string>): [string, string][] => {
    const liste = [...harita.entries()].filter(([a]) => !gorulen.has(a))
    if (liste.length > BAGLANTI_SINIRI) atlanan += liste.length - BAGLANTI_SINIRI
    return liste.slice(0, BAGLANTI_SINIRI)
  }
  const bagliKontrol = async ([adres, kaynak]: [string, string], gorsel: boolean) => {
    try {
      const y = await girdi.getir(adres)
      gorulen.set(adres, y.durum)
      if (y.durum === 200) return
      const adminUrl = girdi.adminBul?.(kaynak)
      if (y.durum === 308 && !gorsel) {
        bulgular.push({ level: 'warning', check: 'eski-adres', message: `${kaynak} sayfasındaki bağlantı eski bir adrese gidiyor (yönlendirme).`, url: adres, fix: 'Bağlantıya yeni adresi yazın.', ...(adminUrl ? { adminUrl } : {}) })
        return
      }
      bulgular.push({
        level: 'error',
        check: gorsel ? 'kirik-gorsel' : 'kirik-baglanti',
        message: `${kaynak} sayfasındaki ${gorsel ? 'görsel' : 'bağlantı'} ${y.durum} döndürdü.`,
        url: adres,
        fix: gorsel ? 'Görseli değiştirin veya yeniden yükleyin.' : 'Bağlantıyı düzeltin veya hedef sayfayı yayınlayın.',
        ...(adminUrl ? { adminUrl } : {}),
      })
    } catch (hata) {
      bulgular.push(hataBulgusu(adres, hata))
    }
  }
  const sayfaBaglantilari = sinirla(baglantilar)
  const gorselListesi = sinirla(gorseller)
  await sinirliParalel(sayfaBaglantilari, (b) => bagliKontrol(b, false))
  await sinirliParalel(gorselListesi, (b) => bagliKontrol(b, true))

  return {
    bulgular,
    istatistik: { sayfa: girdi.adresler.length, baglanti: sayfaBaglantilari.length, gorsel: gorselListesi.length, atlanan },
  }
}
