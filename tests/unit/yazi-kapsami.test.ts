import { readdirSync, readFileSync } from 'node:fs'
import path from 'node:path'
import { describe, expect, it } from 'vitest'

// Inter kırpılmış yerel dosyalardan gelir (`scripts/yazi/yazi-kirp.py`, `globals.css` → `@font-face Inter`): latin dosyası + yalnızca Latin Extended-A (U+0100–017F).
// Sitenin Latin yazılı metinlerindeki (tr, en, ku, zza arayüz metinleri ve seed) HER harf bu iki dosyadan birinde olmalı; aksi hâlde o harf yedek yazı tipine düşer ve metin
// başka bir yazı tipiyle karışık görünür. Arapça yazı (Amiri/Noto) bu kapsamın dışındadır.
const LATIN = (c: number) =>
  c <= 0xff || c === 0x131 || c === 0x152 || c === 0x153 || (c >= 0x2bb && c <= 0x2bc) || c === 0x2c6 || c === 0x2da || c === 0x2dc || c === 0x304 || c === 0x308 || c === 0x329
const EXT_A = (c: number) => c >= 0x100 && c <= 0x17f

function* walk(dizin: string): Generator<string> {
  for (const girdi of readdirSync(dizin, { withFileTypes: true })) {
    const yol = path.join(dizin, girdi.name)
    if (girdi.isDirectory()) yield* walk(yol)
    else yield yol
  }
}

function metinler(deger: unknown, atla: ReadonlySet<string>, sonuc: string[] = []): string[] {
  if (typeof deger === 'string') sonuc.push(deger)
  else if (Array.isArray(deger)) for (const d of deger) metinler(d, atla, sonuc)
  else if (deger && typeof deger === 'object') {
    for (const [anahtar, d] of Object.entries(deger)) if (!atla.has(anahtar)) metinler(d, atla, sonuc)
  }
  return sonuc
}

describe('Inter yazı tipi kapsamı', () => {
  it('css unicode-range kuralları kırpılmış dosyalarla aynı kapsamı verir', () => {
    const css = readFileSync('src/app/(frontend)/globals.css', 'utf8')
    expect(css).toMatch(/inter-latin\.woff2/)
    expect(css).toMatch(/inter-latin-ext\.woff2/)
    expect(css).toMatch(/unicode-range: U\+0100-0130, U\+0132-0151, U\+0154-017F/)
  })

  it('dört yazı tipi ailesi yerel @font-face ile tanımlı; next/font ve Google bağlantısı yok; her url() gerçek bir dosyaya işaret eder', () => {
    const css = readFileSync('src/app/(frontend)/globals.css', 'utf8')
    const sayim = (aile: string) => [...css.matchAll(new RegExp(`font-family: '${aile}';`, 'g'))].length
    expect({ inter: sayim('Inter'), playfair: sayim('Playfair Display'), amiri: sayim('Amiri'), noto: sayim('Noto Sans Arabic') }).toEqual({ inter: 2, playfair: 4, amiri: 4, noto: 2 })
    for (const m of css.matchAll(/url\('\.\/yazi\/([^']+)'\)/g)) {
      expect(() => readFileSync(`src/app/(frontend)/yazi/${m[1]}`), m[1]).not.toThrow()
    }
    const kaynak = [...walk('src')]
      .filter((d) => /\.(ts|tsx|css)$/.test(d))
      // Açıklama satırları geçmişi anlatabilir ("eski next/font"); yalnızca kodun kendisi taranır.
      .map((d) => readFileSync(d, 'utf8').replace(/\/\*[\s\S]*?\*\//g, '').replace(/^\s*\/\/.*$/gm, ''))
      .join('\n')
    expect(kaynak).not.toMatch(/next\/font/)
    expect(kaynak).not.toMatch(/fonts\.(googleapis|gstatic)\.com/)
  })

  it('aynı ailenin unicode-range ile bölünmüş parçaları AYNI font-weight/font-style bildirimini taşır (farklıysa tarayıcı tek parça seçer, öbürü hiç kullanılmaz)', () => {
    const css = readFileSync('src/app/(frontend)/globals.css', 'utf8')
    const yuzler = [...css.matchAll(/@font-face\s*\{([^}]*)\}/g)]
      .map((m) => m[1]!)
      .filter((blok) => /unicode-range/.test(blok))
      .map((blok) => ({
        aile: /font-family:\s*'([^']+)'/.exec(blok)?.[1] ?? '',
        stil: /font-style:\s*(\w+)/.exec(blok)?.[1] ?? '',
        agirlik: /font-weight:\s*([\d ]+);/.exec(blok)?.[1]?.trim() ?? '',
      }))
    const sayac = new Map<string, number>()
    for (const y of yuzler) sayac.set(`${y.aile} | ${y.stil} | ${y.agirlik}`, (sayac.get(`${y.aile} | ${y.stil} | ${y.agirlik}`) ?? 0) + 1)
    // Her tanımlayıcı grubu tam iki parçadan oluşur (latin + latin-ext, Arapça + Latin); tek kalan grup, eşleşmeyen bildirim demektir.
    expect([...sayac].filter(([, n]) => n !== 2).map(([k]) => k)).toEqual([])
    expect(yuzler.length).toBe(12)
  })

  it('Arapça sayfa zincirleri Latin Extended-A harflerini (ı ş ğ İ Ş Ğ) bir web yazı tipinden alır; yedek yüzler web yazı tiplerinden SONRA gelir', () => {
    const tema = readFileSync('src/app/(frontend)/theme.css', 'utf8')
    const rtl = /\[dir="rtl"\]\s*\{([^}]*)\}/.exec(tema)?.[1] ?? ''
    for (const degisken of ['--font-serif', '--font-sans']) {
      const zincir = new RegExp(`${degisken}:\\s*([^;]+);`).exec(rtl)?.[1] ?? ''
      const adlar = [...zincir.matchAll(/"([^"]+)"/g)].map((m) => m[1]!)
      // Latin Extended-A: Playfair (serif) veya Inter (sans) web yüzü zincirde olmalı.
      expect(adlar.some((a) => a === 'Playfair Display' || a === 'Inter'), degisken).toBe(true)
      // Yerel yedek yüzler her karakteri kapsar: web yüzlerinden önce gelirse onları gölgeler.
      const ilkYedek = adlar.findIndex((a) => a.endsWith('Fallback'))
      const sonWeb = adlar.map((a, i) => (a.endsWith('Fallback') ? -1 : i)).reduce((a, b) => Math.max(a, b), -1)
      expect(ilkYedek, degisken).toBeGreaterThan(sonWeb)
    }
  })

  it('Arapça sayfada lang="tr" yedek metni LTR yığınlarıyla (Playfair / Inter) çizilir', () => {
    const tema = readFileSync('src/app/(frontend)/theme.css', 'utf8')
    const blok = /\[dir="rtl"\] :lang\(tr\)\s*\{([^}]*)\}/.exec(tema)?.[1] ?? ''
    expect(blok).toMatch(/--font-serif:\s*"Playfair Display"/)
    expect(blok).toMatch(/--font-sans:\s*"Inter"/)
  })

  it('tr, en, ku, zza arayüz metinlerinde ve seed verisinde Latin Extended-A dışında yazı tipi dışı harf yok', () => {
    const atla = new Set(['ar', 'arabicText', '_not'])
    const tumu: string[] = []
    for (const dil of ['tr', 'en', 'ku', 'zza']) metinler(JSON.parse(readFileSync(`src/messages/${dil}.json`, 'utf8')), atla, tumu)
    for (const dosya of readdirSync('seed').filter((d) => d.endsWith('.json'))) {
      metinler(JSON.parse(readFileSync(path.join('seed', dosya), 'utf8')), atla, tumu)
    }
    const eksik = new Map<string, number>()
    for (const metin of tumu) {
      for (const harf of metin) {
        if (!/\p{L}/u.test(harf) || /\p{Script=Arabic}/u.test(harf)) continue
        const kod = harf.codePointAt(0)!
        if (!LATIN(kod) && !EXT_A(kod)) eksik.set(`U+${kod.toString(16).toUpperCase().padStart(4, '0')} ${harf}`, (eksik.get(`U+${kod.toString(16).toUpperCase().padStart(4, '0')} ${harf}`) ?? 0) + 1)
      }
    }
    expect([...eksik]).toEqual([])
  })

  it('Türkçe harfler (Ğ ğ İ ı Ş ş) kapsanır', () => {
    for (const harf of 'ĞğİıŞş') expect(LATIN(harf.codePointAt(0)!) || EXT_A(harf.codePointAt(0)!), harf).toBe(true)
  })
})
