import { describe, expect, it } from 'vitest'
import { bolumKurallari } from '@/lib/ana-sayfa-bolumleri'
import { arayuzMetniDogrula } from '@/lib/arayuz-dogrulama'
import type { GezginAlan } from '@/lib/denetim/alan-gezgini'
import { DIZI_SINIRLARI, METIN_SINIRLARI, arayuzMetniSiniri } from '@/lib/icerik-sinirlari'
import { ZORLAMA_BOLUM_SIRASI, arayuzZorlamaMetni, metniUzat, sinirlaraZorla, uzunMetinUret, yoldanOku, yolaYaz, zenginMetinUret } from '@/seed/zorlama'

const sinirli = (ad: string, tur: 'text' | 'textarea', sinir: string, ek: Partial<GezginAlan> = {}): GezginAlan => ({ name: ad, type: tur, admin: { custom: { sinir } }, ...ek })

describe('uzun metin üretimi', () => {
  it.each(['tr', 'ar'] as const)('%s: tam uzunlukta, boşlukla bitmez, boşluk yığını yok', (dil) => {
    for (const n of [1, 5, 20, 28, 40, 59, 60, 61, 90, 160, 220, 600, 1500]) {
      const m = uzunMetinUret(dil, n)
      expect(m.length, `${dil} ${n}`).toBe(n)
      expect(m.endsWith(' '), `${dil} ${n}`).toBe(false)
      expect(m.includes('  ')).toBe(false)
    }
    expect(uzunMetinUret(dil, 0)).toBe('')
  })
  it('60 karakter ve üstünde ilk sözcük 40 karakterlik bölünmemiş sözcüktür; kısa metinde gerçekçi sözcükler', () => {
    expect(uzunMetinUret('tr', 100).split(' ')[0]).toHaveLength(40)
    expect(uzunMetinUret('ar', 100).split(' ')[0]).toHaveLength(40)
    expect(uzunMetinUret('tr', 30).split(' ').every((s) => s.length <= 30)).toBe(true)
    expect(uzunMetinUret('tr', 30).split(' ').length).toBeGreaterThan(1)
  })
  it('Arapça metin Arapça harf, Türkçe metin Latin harf içerir', () => {
    expect(uzunMetinUret('ar', 50)).toMatch(/[؀-ۿ]/)
    expect(uzunMetinUret('tr', 50)).toMatch(/[A-Za-zğüşöçıİ]/)
  })
  it('metniUzat öntanımlı metni korur ve tam hedef uzunluğa getirir', () => {
    const v = 'Sıradaki vakit: {name} <b>{time}</b>'
    const u = metniUzat(v, 80, 'tr')
    expect(u.startsWith(v)).toBe(true)
    expect(u).toHaveLength(80)
    expect(metniUzat(v, 10, 'tr')).toBe(v)
  })
  it('zengin metin başlık, uzun paragraflar ve liste içerir; Arapçada rtl', () => {
    const tr = JSON.stringify(zenginMetinUret('tr'))
    expect(tr).toContain('"tag":"h2"')
    expect(tr).toContain('"listType":"bullet"')
    expect(JSON.stringify(zenginMetinUret('ar'))).toContain('"direction":"rtl"')
  })
})

describe('sınırlara zorlama', () => {
  it('sınırlı metin en fazla uzunluğa gelir (tablodan); korunan alanlar değişmez', () => {
    const veri: Record<string, unknown> = { title: 'Eski', slug: 'eski-ad', seedKey: 'x', excerpt: 'kısa' }
    const alanlar: GezginAlan[] = [sinirli('title', 'text', 'announcements.title'), sinirli('excerpt', 'textarea', 'announcements.excerpt'), { name: 'slug', type: 'text' }, { name: 'seedKey', type: 'text' }]
    const sayac = sinirlaraZorla(alanlar, veri, 'tr')
    expect((veri.title as string).length).toBe(METIN_SINIRLARI['announcements.title'].enFazla)
    expect((veri.excerpt as string).length).toBe(METIN_SINIRLARI['announcements.excerpt'].enFazla)
    expect(veri.slug).toBe('eski-ad')
    expect(veri.seedKey).toBe('x')
    expect(sayac.metin).toBe(2)
  })
  it('sınırlı dizi en fazla satıra çoğaltılır; satır içindeki metinler de zorlanır; satır kimlikleri yenilenir', () => {
    const enFazla = DIZI_SINIRLARI['pages.faq.items'].enFazla
    const veri: Record<string, unknown> = { items: [{ id: 'a', question: 'S?', answer: 'C' }] }
    const alanlar: GezginAlan[] = [
      {
        name: 'items',
        type: 'array',
        admin: { custom: { sinir: 'pages.faq.items' } },
        fields: [sinirli('question', 'text', 'pages.faq.items.question'), sinirli('answer', 'textarea', 'pages.faq.items.answer')],
      },
    ]
    sinirlaraZorla(alanlar, veri, 'ar')
    const satirlar = veri.items as { id?: string; question: string; answer: string }[]
    expect(satirlar).toHaveLength(enFazla)
    expect(satirlar.every((s) => s.question.length === METIN_SINIRLARI['pages.faq.items.question'].enFazla)).toBe(true)
    expect(satirlar.every((s) => s.answer.length === METIN_SINIRLARI['pages.faq.items.answer'].enFazla)).toBe(true)
    expect(satirlar[0]?.id).toBe('a')
    expect(satirlar.slice(1).every((s) => s.id === undefined)).toBe(true)
    expect(satirlar[0]?.question).toMatch(/[؀-ۿ]/)
  })
  it('isteğe bağlı görsel ve metin boşaltılır; zorunlu olanlar kalır; galeri en fazla satıra', () => {
    const veri: Record<string, unknown> = { cover: 7, logo: 3, note: 'not', phone: '0555', gallery: [], photos: [1, 2], about: 'metin' }
    const alanlar: GezginAlan[] = [
      { name: 'cover', type: 'upload' },
      { name: 'logo', type: 'upload', required: true } as GezginAlan,
      { name: 'note', type: 'text' },
      { name: 'phone', type: 'text', required: true } as GezginAlan,
      { name: 'gallery', type: 'upload', hasMany: true },
      { name: 'photos', type: 'upload', hasMany: true, admin: { custom: { sinir: 'madrasas.photos' } }, required: true } as GezginAlan,
    ]
    sinirlaraZorla(alanlar, veri, 'tr')
    expect(veri.cover).toBeNull()
    expect(veri.logo).toBe(3)
    expect(veri.note).toBeNull()
    expect(veri.phone).toBe('0555')
    expect(veri.gallery).toEqual([])
    expect(veri.photos).toHaveLength(DIZI_SINIRLARI['madrasas.photos'].enFazla)
    expect(veri.photos).toEqual(expect.arrayContaining([1, 2]))
  })
  it('grup, sekme, satır ve blok içindeki alanlar dolaşılır; zengin metin uzun metinle değişir', () => {
    const veri: Record<string, unknown> = {
      topStrip: { text: 'a' },
      meta: { description: 'b' },
      layout: [{ blockType: 'quote', text: 'söz', source: 'k' }, { blockType: 'richText', content: { root: {} } }],
    }
    const alanlar: GezginAlan[] = [
      { name: 'topStrip', type: 'group', fields: [sinirli('text', 'text', 'site-settings.topStrip.text')] },
      { type: 'tabs', tabs: [{ name: 'meta', fields: [sinirli('description', 'textarea', 'seo.description')] }] },
      {
        name: 'layout',
        type: 'blocks',
        blocks: [
          { slug: 'quote', fields: [sinirli('text', 'textarea', 'pages.quote.text'), sinirli('source', 'text', 'pages.quote.source')] },
          { slug: 'richText', fields: [{ name: 'content', type: 'richText' }] },
        ],
      },
    ]
    sinirlaraZorla(alanlar, veri, 'tr')
    expect(((veri.topStrip as { text: string }).text).length).toBe(METIN_SINIRLARI['site-settings.topStrip.text'].enFazla)
    expect(((veri.meta as { description: string }).description).length).toBe(METIN_SINIRLARI['seo.description'].enFazla)
    const bloklar = veri.layout as { text?: string; source?: string; content?: unknown }[]
    expect(bloklar[0]?.text?.length).toBe(METIN_SINIRLARI['pages.quote.text'].enFazla)
    expect(bloklar[0]?.source?.length).toBe(METIN_SINIRLARI['pages.quote.source'].enFazla)
    expect(JSON.stringify(bloklar[1]?.content)).toContain('"type":"paragraph"')
  })
  it('ui alanları ve gizli alanlar atlanır', () => {
    const veri: Record<string, unknown> = { gizli: 'x', denetim: 'y' }
    sinirlaraZorla([{ name: 'denetim', type: 'ui' }, { name: 'gizli', type: 'text', admin: { hidden: true } }], veri, 'tr')
    expect(veri).toEqual({ gizli: 'x', denetim: 'y' })
  })
})

describe('ana sayfa bölüm sırası', () => {
  it('öntanımlı olmayan, geçerli (engelsiz) ve kapatılabilenlerden biri kapalı', () => {
    const kodlar = bolumKurallari(ZORLAMA_BOLUM_SIRASI).filter((b) => b.seviye === 'engel')
    expect(kodlar).toEqual([])
    expect(ZORLAMA_BOLUM_SIRASI.map((s) => s.section)).not.toEqual(['risale', 'kayit', 'dersler', 'hizmetler', 'medreseler', 'akis', 'vecize'])
    expect(ZORLAMA_BOLUM_SIRASI.filter((s) => !s.visible).map((s) => s.section)).toEqual(['akis'])
    expect(new Set(ZORLAMA_BOLUM_SIRASI.map((s) => s.section)).size).toBe(7)
  })
})

describe('yol yardımcıları ve arayüz metni', () => {
  it('yoldanOku / yolaYaz iç içe yollarda çalışır; undefined alanı siler', () => {
    const k: Record<string, unknown> = { a: { b: [{ c: 1 }, { c: 2 }] } }
    expect(yoldanOku(k, 'a.b.1.c')).toBe(2)
    expect(yoldanOku(k, 'a.x.y')).toBeUndefined()
    yolaYaz(k, 'a.b.0.c', 9)
    expect(yoldanOku(k, 'a.b.0.c')).toBe(9)
    yolaYaz(k, 'a.b.0.c', undefined)
    expect(yoldanOku(k, 'a.b.0')).toEqual({})
  })
  it('arayüz metni en fazla uzunluğa gelir; yer tutucuları korur; geçerli (yalnızca önerilen uyarısı)', () => {
    const v = 'Sıradaki vakit: {name} {time}'
    for (const dil of ['tr', 'ar'] as const) {
      const u = arayuzZorlamaMetni(v, dil)
      expect(u).toHaveLength(arayuzMetniSiniri(v.length).enFazla)
      expect(arayuzMetniDogrula(u, v).filter((h) => h.seviye === 'engel')).toEqual([])
      expect(u).toContain('{name}')
    }
  })
})
