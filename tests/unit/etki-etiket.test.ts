import { describe, expect, it } from 'vitest'
import { bekleyenDiller } from '@/lib/denetim/dil-farki'
import type { GezginAlan } from '@/lib/denetim/alan-gezgini'
import { etkilenenAdresler, type EtkiHedefi, type EtkiVeri } from '@/lib/etki'
import { etiketle, etkiSatirlari } from '@/lib/etki-etiket'

const HEDEFLER: EtkiHedefi[] = [
  'announcements',
  'lessons',
  'calendar-notes',
  'madrasas',
  'registration-programs',
  'contact-points',
  'works',
  'daily-quotes',
  'board-members',
  'pages',
  'ui-texts',
  'media',
  'site-settings',
  'admin-settings',
  'appearance',
  'about-page',
  'risale-page',
  'users',
]

describe('etiketle', () => {
  it('sabit sayfaların Türkçe adları', () => {
    expect(etiketle('/')).toBe('Ana sayfa')
    expect(etiketle('/duyurular')).toBe('Duyurular')
    expect(etiketle('/kayit-ve-iletisim')).toBe('Kayıt ve İletişim')
    expect(etiketle('/risale-i-nur')).toBe('Risale-i Nur')
  })

  it('duyuru ayrıntısı ve sayfa kısa adı', () => {
    expect(etiketle('/duyurular/kis-donemi')).toBe('Duyuru sayfası: kis-donemi')
    expect(etiketle('/yaz-okulu')).toBe('Sayfa: /yaz-okulu')
  })

  it('etki.ts\'in döndürebildiği her adres bir etiket alır (ham yol etiket olmaz)', () => {
    const veri: EtkiVeri = {
      slug: 'kendi',
      eskiSlugler: ['eski'],
      ilgiliDuyurular: ['bir', 'iki'],
      tumDuyurular: ['kendi', 'bir', 'iki', 'uc'],
      dersListeSayfalari: ['ders-sayfasi'],
      duyuruListeSayfalari: ['duyuru-sayfasi'],
    }
    for (const hedef of HEDEFLER) {
      const etki = etkilenenAdresler(hedef, veri)
      for (const satir of etkiSatirlari(etki, ['kendi', 'eski'])) {
        expect(satir.etiket, `${hedef}: ${satir.yol}`).toBeTruthy()
        expect(satir.etiket).not.toBe(satir.yol)
      }
    }
  })
})

describe('etkiSatirlari', () => {
  it('tüm sayfalar tek satır; etkisiz kayıt boş liste', () => {
    expect(etkiSatirlari({ yollar: [], tum: true })).toEqual([{ yol: null, etiket: 'Bütün sayfalar' }])
    expect(etkiSatirlari({ yollar: [], tum: false })).toEqual([])
  })

  it('kendi duyuru sayfası ayrı, diğer duyuru sayfaları tek satırda toplanır', () => {
    const etki = etkilenenAdresler('announcements', { slug: 'kendi', tumDuyurular: ['kendi', 'a', 'b', 'c'] })
    const satirlar = etkiSatirlari(etki, ['kendi'])
    expect(satirlar.map((s) => s.etiket)).toEqual(['Ana sayfa', 'Duyurular', 'Bu kaydın sayfası', 'Diğer duyuru sayfaları (3)'])
    expect(satirlar.find((s) => s.etiket === 'Bu kaydın sayfası')?.yol).toBe('/duyurular/kendi')
  })
})

describe('bekleyenDiller', () => {
  const alanlar: GezginAlan[] = [
    { name: 'title', type: 'text', localized: true },
    { name: 'kategori', type: 'text' },
    { name: 'kartlar', type: 'array', localized: false, fields: [{ name: 'metin', type: 'text', localized: true }] },
  ]
  const DILLER = ['tr', 'en', 'ar'] as const

  it('değişmeyen dil bekleyen değildir; değişen dil listelenir', () => {
    const yayinda = { title: { tr: 'Başlık', en: 'Title' } }
    const taslak = { title: { tr: 'Başlık', en: 'Title changed' } }
    expect(bekleyenDiller(alanlar, taslak, yayinda, DILLER)).toEqual(['en'])
  })

  it('yeni çeviri (yayında boş) bekleyen sayılır; boş değer farkı sayılmaz', () => {
    expect(bekleyenDiller(alanlar, { title: { tr: 'A', ar: 'ب' } }, { title: { tr: 'A' } }, DILLER)).toEqual(['ar'])
    expect(bekleyenDiller(alanlar, { title: { tr: 'A', en: '' } }, { title: { tr: 'A' } }, DILLER)).toEqual([])
  })

  it('yerelleştirilmemiş alan değişikliği hiçbir dili bekleyen yapmaz', () => {
    expect(bekleyenDiller(alanlar, { kategori: 'yeni', title: { tr: 'A' } }, { kategori: 'eski', title: { tr: 'A' } }, DILLER)).toEqual([])
  })

  it('dizi satır kimlikleri farkı sayılmaz', () => {
    const yayinda = { kartlar: [{ id: 'a', metin: { tr: 'x', en: 'y' } }] }
    const taslak = { kartlar: [{ id: 'b', metin: { tr: 'x', en: 'y' } }] }
    expect(bekleyenDiller(alanlar, taslak, yayinda, DILLER)).toEqual([])
    expect(bekleyenDiller(alanlar, { kartlar: [{ id: 'b', metin: { tr: 'x', en: 'z' } }] }, yayinda, DILLER)).toEqual(['en'])
  })

  it('hiç yayınlanmamış kayıtta değeri olan her dil bekleyendir', () => {
    expect(bekleyenDiller(alanlar, { title: { tr: 'A', en: 'B' } }, null, DILLER)).toEqual(['tr', 'en'])
  })
})
