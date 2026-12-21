import config from '@payload-config'
import { describe, expect, it } from 'vitest'
import type { GezginAlan } from '@/lib/denetim/alan-gezgini'
import { DIZI_SINIRLARI, ESKI_ADRES_SINIRI, METIN_SINIRLARI, SAYI_SINIRLARI } from '@/lib/icerik-sinirlari'

// docs/12 → "Uzunluk sınırları": sınır tablosu (icerik-sinirlari.ts) ile Payload alan yapılandırması İKİ YÖNLÜ eşleşir:
// tablodaki her sınır bir alanda uygulanır ve sınır taşıyan her alan tabloda yer alır (aynı sayı iki yerde yazılmaz).

type Taraf = { alanlar: GezginAlan[] }
const yapi = await config
const koleksiyon = (slug: string): Taraf | undefined => {
  const k = yapi.collections.find((c) => c.slug === slug)
  return k ? { alanlar: k.fields as unknown as GezginAlan[] } : undefined
}
const tekil = (slug: string): Taraf | undefined => {
  const g = yapi.globals.find((x) => x.slug === slug)
  return g ? { alanlar: g.fields as unknown as GezginAlan[] } : undefined
}
const taraf = (slug: string): Taraf | undefined => koleksiyon(slug) ?? tekil(slug)

// Adsız kapların (sekme, satır) içine bakarak alan bulur.
function alanBul(alanlar: GezginAlan[], ad: string): GezginAlan | undefined {
  for (const a of alanlar) {
    if (a.name === ad) return a
    if (!a.name && a.fields) {
      const b = alanBul(a.fields, ad)
      if (b) return b
    }
    if (a.type === 'tabs') {
      for (const s of a.tabs ?? []) {
        const b = alanBul(s.fields, ad)
        if (b) return b
      }
    }
  }
  return undefined
}

function yoldanBul(alanlar: GezginAlan[], yol: string[]): GezginAlan | undefined {
  let mevcut: GezginAlan[] = alanlar
  let alan: GezginAlan | undefined
  for (const ad of yol) {
    alan = alanBul(mevcut, ad)
    if (!alan) return undefined
    mevcut = alan.fields ?? []
  }
  return alan
}

// SEO alanları eklentiyle gelir; Site ayarları'nda `meta.description` elle tanımlıdır (aynı sınır).
const SEO_TARAFLARI = ['announcements', 'madrasas', 'pages', 'about-page', 'risale-page', 'site-settings']

// Tablo anahtarı → ilgili alan(lar)
function alanlariCoz(anahtar: string): GezginAlan[] {
  const [kok, ...yol] = anahtar.split('.')
  if (kok === 'seo') return SEO_TARAFLARI.map((s) => yoldanBul(taraf(s)?.alanlar ?? [], ['meta', ...yol])).filter((a): a is GezginAlan => !!a)
  const t = taraf(kok ?? '')
  if (!t) return []
  // Sayfalar blokları: pages.<blok>.<alan…>
  if (kok === 'pages' && yol.length > 0) {
    const layout = alanBul(t.alanlar, 'layout')
    const blok = layout?.blocks?.find((b) => b.slug === yol[0])
    if (blok) {
      if (yol.length === 1) return []
      const a = yoldanBul(blok.fields, yol.slice(1))
      return a ? [a] : []
    }
  }
  // Alt bilgi bağlantı yazısı iki sütunda da bulunur.
  if (anahtar === 'appearance.footerLinks.label') {
    return ['about', 'programs'].map((s) => yoldanBul(t.alanlar, ['footerLinks', s, 'label'])).filter((a): a is GezginAlan => !!a)
  }
  const a = yoldanBul(t.alanlar, yol)
  return a ? [a] : []
}

describe('sınır tablosu ↔ alan yapılandırması', () => {
  it('her metin sınırı en az bir alanın maxLength değeridir', () => {
    for (const [anahtar, sinir] of Object.entries(METIN_SINIRLARI)) {
      const alanlar = alanlariCoz(anahtar)
      expect(alanlar.length, `${anahtar}: alan bulunamadı`).toBeGreaterThan(0)
      for (const alan of alanlar) expect(alan.maxLength, anahtar).toBe(sinir.enFazla)
    }
  })

  it('her dizi sınırı minRows / maxRows olarak uygulanır', () => {
    for (const [anahtar, sinir] of Object.entries(DIZI_SINIRLARI)) {
      const alanlar = alanlariCoz(anahtar)
      expect(alanlar.length, `${anahtar}: alan bulunamadı`).toBeGreaterThan(0)
      for (const alan of alanlar) {
        expect(alan.maxRows, `${anahtar} maxRows`).toBe(sinir.enFazla)
        expect(alan.minRows, `${anahtar} minRows`).toBe(sinir.enAz > 0 ? sinir.enAz : undefined)
      }
    }
  })

  it('sayı sınırları (örtü koyuluğu, liste adetleri) min/max olarak uygulanır', () => {
    for (const [anahtar, sinir] of Object.entries(SAYI_SINIRLARI)) {
      const alanlar = alanlariCoz(anahtar) as (GezginAlan & { min?: number; max?: number })[]
      expect(alanlar.length, anahtar).toBeGreaterThan(0)
      for (const alan of alanlar) {
        expect(alan.min, `${anahtar} min`).toBe(sinir.enAz)
        expect(alan.max, `${anahtar} max`).toBe(sinir.enFazla)
      }
    }
  })

  it('maxLength / maxRows taşıyan her alan tabloda yer alır (tabloda olmayan sınır yok)', () => {
    const tablodakiler = new Set<GezginAlan>()
    for (const anahtar of [...Object.keys(METIN_SINIRLARI), ...Object.keys(DIZI_SINIRLARI)]) alanlariCoz(anahtar).forEach((a) => tablodakiler.add(a))

    const sinirsizlar: string[] = []
    const dolas = (ad: string, alanlar: GezginAlan[], onYol: string[]) => {
      for (const a of alanlar) {
        const yol = a.name ? [...onYol, a.name] : onYol
        if ((a.maxLength !== undefined || a.maxRows !== undefined) && !tablodakiler.has(a)) sinirsizlar.push(`${ad}.${yol.join('.')}`)
        if (a.fields) dolas(ad, a.fields, yol)
        a.blocks?.forEach((b) => dolas(ad, b.fields, [...yol, b.slug]))
        a.tabs?.forEach((s) => dolas(ad, s.fields, yol))
      }
    }
    for (const k of yapi.collections) dolas(k.slug, k.fields as unknown as GezginAlan[], [])
    for (const g of yapi.globals) dolas(g.slug, g.fields as unknown as GezginAlan[], [])
    // Yapısal sayılar: eski adres listesi ve ana sayfa bölümleri (yedi satır)
    for (const k of yapi.collections) {
      const eski = alanBul(k.fields as unknown as GezginAlan[], 'previousSlugs')
      if (eski) {
        expect(eski.maxRows, `${k.slug}.previousSlugs`).toBe(ESKI_ADRES_SINIRI)
        tablodakiler.add(eski)
      }
    }
    const bolumler = alanBul(tekil('appearance')?.alanlar ?? [], 'homeSections')
    expect(bolumler?.maxRows).toBe(7)
    expect(bolumler?.minRows).toBe(7)
    if (bolumler) tablodakiler.add(bolumler)
    sinirsizlar.length = 0
    for (const k of yapi.collections) dolas(k.slug, k.fields as unknown as GezginAlan[], [])
    for (const g of yapi.globals) dolas(g.slug, g.fields as unknown as GezginAlan[], [])
    // Payload'ın kendi iç koleksiyonlarındaki (işler, kilitler…) ve Lexical'in alanları tablo dışındadır.
    const bizimkiler = sinirsizlar.filter((s) => !/^payload-|^_/.test(s) && !/\.root\./.test(s))
    expect(bizimkiler).toEqual([])
  })

  it('sınır açıklamaları alanlarda yazılıdır (Türkçe, sayılar tablodan)', () => {
    const duyuruBasligi = alanlariCoz('announcements.title')[0] as GezginAlan & { admin?: { description?: string } }
    expect(duyuruBasligi.admin?.description).toBe('Duyuru kartında, listede ve duyuru sayfasında görünür. Önerilen 70, en fazla 90 karakter.')
    const seoBaslik = alanlariCoz('seo.title')[0] as GezginAlan & { admin?: { description?: string } }
    expect(seoBaslik.admin?.description).toContain('en fazla 70 karakter')
  })
})

describe('yapılandırma kuralları', () => {
  it('bütün içerik koleksiyonlarında ve tekil kayıtlarda taslak, sürüm ve çöp kutusu açık', () => {
    const icerik = ['announcements', 'lessons', 'calendar-notes', 'madrasas', 'registration-programs', 'contact-points', 'works', 'daily-quotes', 'board-members', 'pages', 'ui-texts']
    for (const slug of icerik) {
      const k = yapi.collections.find((c) => c.slug === slug)
      expect(k?.versions && typeof k.versions === 'object' ? !!k.versions.drafts : false, `${slug}: taslak`).toBe(true)
      expect(k?.trash, `${slug}: çöp kutusu`).toBe(true)
    }
    for (const slug of ['site-settings', 'admin-settings', 'appearance', 'about-page', 'risale-page']) {
      const g = yapi.globals.find((x) => x.slug === slug)
      expect(g?.versions && typeof g.versions === 'object' ? !!g.versions.drafts : false, `${slug}: taslak`).toBe(true)
    }
    expect(yapi.collections.find((c) => c.slug === 'media')?.trash).toBe(true)
  })

  it('medrese konumu bir group alanıdır (point değil) ve alan düzeyi erişimi vardır', () => {
    const konum = alanBul(koleksiyon('madrasas')?.alanlar ?? [], 'location') as GezginAlan & { access?: { read?: unknown; update?: unknown } }
    expect(konum.type).toBe('group')
    expect(konum.access?.read).toBeTypeOf('function')
    expect(konum.access?.update).toBeTypeOf('function')
    expect(konum.fields?.some((f) => f.type === 'point')).toBeFalsy()
  })

  it('medrese defaultPopulate yalnızca güvenli alanları içerir', () => {
    const m = yapi.collections.find((c) => c.slug === 'madrasas')
    expect(m?.defaultPopulate).toEqual({ slug: true, name: true, district: true, neighborhood: true })
  })

  it('ziyaretçiye okuma açık tek koleksiyon medyadır; tekil kayıtların hiçbiri açık değildir', async () => {
    for (const k of yapi.collections) {
      if (k.slug === 'media') continue
      // erişim fonksiyonu ziyaretçi (kullanıcısız) isteği için false/Where döndürmeli
      const sonuc = k.access?.read ? await k.access.read({ req: { user: null } as never }) : true
      if (k.slug === 'users' || k.slug.startsWith('payload-')) continue
      expect(sonuc, k.slug).toBe(false)
    }
    for (const g of yapi.globals) {
      const sonuc = g.access?.read ? await g.access.read({ req: { user: null } as never }) : true
      expect(sonuc, g.slug).toBe(false)
    }
  })

  it('yerelleştirme: beş dil, Türkçe kaynak, Arapça sağdan sola', () => {
    const l = yapi.localization
    expect(l && l.locales.map((x) => x.code)).toEqual(['tr', 'en', 'ar', 'ku', 'zza'])
    expect(l && l.defaultLocale).toBe('tr')
    expect(l && l.locales.find((x) => x.code === 'ar')?.rtl).toBe(true)
  })
})
