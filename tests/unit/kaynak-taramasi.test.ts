import { readdirSync, readFileSync, statSync } from 'node:fs'
import { join, relative } from 'node:path'
import { Linter } from 'eslint'
import { describe, expect, it } from 'vitest'
import mantiksalYonler, { fizikselYonSiniflari } from '../../eslint/mantiksal-yonler.mjs'

function dosyalar(klasor: string, uzantilar: string[]): string[] {
  const cikti: string[] = []
  for (const ad of readdirSync(klasor)) {
    const yol = join(klasor, ad)
    if (statSync(yol).isDirectory()) cikti.push(...dosyalar(yol, uzantilar))
    else if (uzantilar.some((u) => ad.endsWith(u))) cikti.push(yol)
  }
  return cikti
}

function denetle(kod: string) {
  const linter = new Linter({ configType: 'flat' })
  return linter.verify(
    kod,
    [
      {
        files: ['**/*.jsx'],
        languageOptions: { parserOptions: { ecmaFeatures: { jsx: true } } },
        plugins: { niyazi: mantiksalYonler as never },
        rules: { 'niyazi/mantiksal-yonler': 'error' },
      },
    ],
    'ornek.jsx',
  )
}

describe('fiziksel yön sınıfı kuralı (lint)', () => {
  it('ml-, md:text-right, left-0, rounded-l ve pr- sınıflarına hata verir', () => {
    for (const sinif of [
      'ml-4',
      'md:text-right',
      'left-0',
      'rounded-l-xl',
      'pr-[20px]',
      '-mr-2',
      'border-l',
      'rtl:!pl-3',
    ]) {
      const sonuc = denetle(`const a = <div className="flex ${sinif}" />`)
      expect(sonuc, sinif).toHaveLength(1)
      expect(sonuc[0]?.message).toContain('Mantıksal')
    }
  })

  it('cn(...) çağrısı, koşullu ifade ve şablon metni içindeki sınıfları da yakalar', () => {
    expect(denetle(`const a = <div className={cn('p-2', x && 'mr-4')} />`)).toHaveLength(1)
    expect(denetle('const a = <div className={`p-2 ${x} text-left`} />')).toHaveLength(1)
    expect(denetle(`const T = { gold: 'bg-gold left-1/2' }`)).toHaveLength(1)
  })

  it('mantıksal sınıflar ve sıradan metin hata vermez', () => {
    const temiz = [
      'ms-4 me-2 ps-3 pe-1 start-0 end-0 text-start text-end border-s border-e rounded-s rounded-ss',
      'px-4 mx-auto top-0 inset-x-0 rtl:-scale-x-100 md:ms-4',
    ]
    for (const sinif of temiz) {
      expect(denetle(`const a = <div className="${sinif}" />`), sinif).toHaveLength(0)
    }
    expect(denetle(`const a = 'right-to-left yazı yönü'`)).toHaveLength(0)
  })

  it('fizikselYonSiniflari mantıksal karşılığı önerir', () => {
    expect(fizikselYonSiniflari('flex ml-4 md:pr-2')).toEqual([
      { sinif: 'ml-4', oneri: 'ms-…' },
      { sinif: 'md:pr-2', oneri: 'pe-…' },
    ])
  })
})

describe('kaynak taraması (src)', () => {
  const kaynak = dosyalar('src', ['.ts', '.tsx', '.css'])
    .filter((d) => !d.includes('payload-types') && !d.includes('migrations'))
    .map((d) => ({ yol: relative('.', d).replaceAll('\\', '/'), icerik: readFileSync(d, 'utf8') }))

  it('tema belirteci dosyaları dışında sabit koyu ton yok', () => {
    // Zümrüt koyu tonları theme.css / temalar.css'tedir; bileşenler belirteçle yazılır (docs/03 → Temalar)
    const yasak =
      /#0A110E|#101C17|#0E1714|#12201B|#1A2B25|rgba\(\s*6\s*,\s*11\s*,\s*9|rgba\(\s*4\s*,\s*8\s*,\s*7|rgba\(\s*8\s*,\s*13\s*,\s*11|rgba\(\s*9\s*,\s*15\s*,\s*12/i
    // `src/lib/marka.ts`: CSS belirteci kullanılamayan bağlamlar (manifest, sharp ile üretilen simge) için tek sabit; aşağıdaki test `theme.css` ile eşitliğini denetler.
    const ihlal = kaynak
      .filter((d) => !/\/(theme|temalar)\.css$/.test(d.yol) && d.yol !== 'src/lib/marka.ts')
      .filter((d) => yasak.test(d.icerik))
      .map((d) => d.yol)
    expect(ihlal).toEqual([])
  })

  it('marka zemini sabiti theme.css → --color-night ile aynı (manifest ve simge zemini temadan ayrışmaz)', () => {
    const tema = kaynak.find((d) => d.yol === 'src/app/(frontend)/theme.css')?.icerik ?? ''
    const geceRengi = /--color-night:\s*(#[0-9A-Fa-f]{6})/.exec(tema)?.[1]
    const marka = kaynak.find((d) => d.yol === 'src/lib/marka.ts')?.icerik ?? ''
    const sabit = /SIMGE_ZEMINI\s*=\s*'(#[0-9A-Fa-f]{6})'/.exec(marka)?.[1]
    expect(geceRengi).toBeDefined()
    expect(sabit?.toLowerCase()).toBe(geceRengi?.toLowerCase())
  })

  it('CSS dosyalarında fiziksel yön özelliği yok', () => {
    const yasak =
      /(margin|padding)-(left|right)\s*:|text-align\s*:\s*(left|right)|border-(left|right)(-[a-z]+)?\s*:|(^|[\s;{])(left|right)\s*:|border-(top|bottom)-(left|right)-radius/m
    const ihlal = kaynak
      .filter((d) => d.yol.endsWith('.css'))
      .filter((d) => yasak.test(d.icerik))
      .map((d) => d.yol)
    expect(ihlal).toEqual([])
  })

  it('medreseKonumu ve konumluMedreseler yalnızca src/app/api/ altından kullanılır (sayfa, bileşen, lib içinden değil)', () => {
    // Konum okuyucuları ham koordinat döndürür: yalnızca API rotalarının sunucu tarafında çağrılır; sayfaya/DTO'ya girmez (altın kural 4).
    const ihlal = kaynak
      .filter((d) => d.yol !== 'src/lib/queries.ts' && !d.yol.startsWith('src/app/api/'))
      .filter((d) => /\b(medreseKonumu|konumluMedreseler)\b/.test(d.icerik))
      .map((d) => d.yol)
    expect(ihlal).toEqual([])
  })

  it('yapısal veri betiği (application/ld+json) yalnızca components/sayfa/JsonLd.tsx içinde çizilir', () => {
    // Her sayfa kendi betiğini kurarsa `<` kaçışı ve konum yasağı tek yerden denetlenemez: veri lib/json-ld.ts, çizim JsonLd.tsx.
    const ihlal = kaynak
      .filter((d) => d.yol !== 'src/components/sayfa/JsonLd.tsx' && d.yol !== 'src/lib/json-ld.ts')
      .filter((d) => /ld+json/.test(d.icerik))
      .map((d) => d.yol)
    expect(ihlal).toEqual([])
  })

  it('kural motoru ve kuralların kullandığı modüller saf: payload çalışma zamanı, Node, ortam değişkeni ve now() yok (tarayıcıda da çalışır)', () => {
    const saf = new Set([
      'src/lib/icerik-sinirlari.ts',
      'src/lib/adresler.ts',
      'src/lib/ana-sayfa-bolumleri.ts',
      'src/lib/sayfa-bloklari.ts',
      'src/lib/tarih.ts',
      'src/lib/yayindaki.ts',
      'src/lib/dil-kodlari.ts',
    ])
    const ihlal = kaynak
      .filter((d) => d.yol.startsWith('src/lib/denetim/') || saf.has(d.yol))
      .flatMap((d) => {
        const sorunlar: string[] = []
        // `import type` serbest; çalışma zamanı içe aktarımı değil.
        for (const m of d.icerik.matchAll(/^import\s+(?!type\b)[^\n]*from\s+['"]([^'"]+)['"]/gm)) {
          const kaynakAdi = m[1] ?? ''
          if (kaynakAdi === 'payload' || kaynakAdi.startsWith('payload/') || kaynakAdi.startsWith('@payloadcms/') || kaynakAdi.startsWith('node:')) sorunlar.push(`${d.yol}: ${kaynakAdi}`)
          if (/(^|\/)(now|config)$/.test(kaynakAdi)) sorunlar.push(`${d.yol}: ${kaynakAdi}`)
        }
        if (/process\.env/.test(d.icerik.replace(/^\s*\/\/.*$/gm, ''))) sorunlar.push(`${d.yol}: process.env`)
        return sorunlar
      })
    expect(ihlal).toEqual([])
  })

  it("zod yalnızca src/lib/zod.ts'ten içe aktarılır (jitless: site CSP'si eval'e izin vermez)", () => {
    const ihlal = kaynak
      .filter((d) => d.yol !== 'src/lib/zod.ts')
      .filter((d) => /from\s+['"]zod(\/[^'"]*)?['"]/.test(d.icerik))
      .map((d) => d.yol)
    expect(ihlal).toEqual([])
  })

  it("zod istemci paketine girmez: 'use client' dosyaları ve *-istemci.ts modülleri @/lib/zod içe aktarmaz (~90 KB gzip; Lighthouse LCP)", () => {
    const ihlal = kaynak
      .filter((d) => d.yol.endsWith('-istemci.ts') || /^\s*(?:\/\/[^\n]*\n|\/\*[\s\S]*?\*\/\s*)*['"]use client['"]/.test(d.icerik))
      .filter((d) => /from\s+['"](?:@\/lib\/zod|zod(?:\/[^'"]*)?)['"]/.test(d.icerik))
      .map((d) => d.yol)
    expect(ihlal).toEqual([])
  })

  it('TS ve TSX dosyalarında fiziksel yön sınıfı yok (lint ile aynı kural)', () => {
    const ihlal = kaynak
      .filter((d) => !d.yol.endsWith('.css') && !d.yol.startsWith('src/app/(payload)/'))
      .flatMap((d) =>
        [...d.icerik.matchAll(/(["'`])((?:\\.|(?!\1)[^\\])*)\1/gs)].flatMap((m) =>
          fizikselYonSiniflari(m[2] ?? '').map((s) => `${d.yol}: ${s.sinif}`),
        ),
      )
    expect(ihlal).toEqual([])
  })
})
