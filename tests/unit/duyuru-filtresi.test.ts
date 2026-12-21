import { describe, expect, it } from 'vitest'
import type { DuyuruKartVerisi } from '../../src/sections/duyurular/duyuru-verisi'
import {
  arsivAylari,
  duyuruGorunumu,
  filtreParametreleri,
  filtreyiOku,
  VARSAYILAN_FILTRE,
} from '../../src/sections/duyurular/filtre'

function kart(slug: string, gun: string | null, ek: Partial<DuyuruKartVerisi> = {}): DuyuruKartVerisi {
  return {
    slug,
    baslik: { text: slug, lang: 'tr' },
    kategori: 'duyuru',
    gun,
    ozet: null,
    gorsel: null,
    sabit: false,
    ...ek,
  }
}

const KARTLAR = [
  kart('a', '2026-10-26'),
  kart('sabit', '2026-10-24', { kategori: 'kayit', sabit: true }),
  kart('b', '2026-10-20'),
  kart('c', '2026-10-18', { kategori: 'kayit' }),
  kart('d', '2026-09-28', { kategori: 'faaliyet' }),
  kart('e', '2026-08-31', { kategori: 'faaliyet' }),
]

describe('filtreyiOku / filtreParametreleri', () => {
  it('geçerli kategori ve ayı okur', () => {
    expect(filtreyiOku(new URLSearchParams('kategori=kayit&ay=2026-10'))).toEqual({ kategori: 'kayit', ay: '2026-10' })
  })

  it('geçersiz değerleri yok sayar', () => {
    expect(filtreyiOku(new URLSearchParams('kategori=baska&ay=2026-13'))).toEqual(VARSAYILAN_FILTRE)
    expect(filtreyiOku(new URLSearchParams('ay=2026-1'))).toEqual(VARSAYILAN_FILTRE)
    expect(filtreyiOku(new URLSearchParams(''))).toEqual(VARSAYILAN_FILTRE)
  })

  it('varsayılanı adrese yazmaz, seçileni yazar', () => {
    expect(filtreParametreleri(VARSAYILAN_FILTRE).toString()).toBe('')
    expect(filtreParametreleri({ kategori: 'haber', ay: '2026-09' }).toString()).toBe('kategori=haber&ay=2026-09')
  })
})

describe('duyuruGorunumu', () => {
  it('Tümü: sabitlenmiş öne çıkar ve ızgarada tekrar etmez, sıra yeniden eskiye', () => {
    const g = duyuruGorunumu(KARTLAR, VARSAYILAN_FILTRE)
    expect(g.sabit?.slug).toBe('sabit')
    expect(g.izgara.map((k) => k.slug)).toEqual(['a', 'b', 'c', 'd', 'e'])
  })

  it('sabitlenmiş duyuru yalnızca kendi kategorisi seçiliyken görünür', () => {
    expect(duyuruGorunumu(KARTLAR, { kategori: 'kayit', ay: null }).sabit?.slug).toBe('sabit')
    const baska = duyuruGorunumu(KARTLAR, { kategori: 'duyuru', ay: null })
    expect(baska.sabit).toBeNull()
    expect(baska.izgara.map((k) => k.slug)).toEqual(['a', 'b'])
  })

  it('kategori ve ay birlikte çalışır', () => {
    const g = duyuruGorunumu(KARTLAR, { kategori: 'faaliyet', ay: '2026-09' })
    expect(g.sabit).toBeNull()
    expect(g.izgara.map((k) => k.slug)).toEqual(['d'])
  })

  it('sabitlenmiş duyuru ay süzgecine uymuyorsa görünmez', () => {
    const g = duyuruGorunumu(KARTLAR, { kategori: null, ay: '2026-09' })
    expect(g.sabit).toBeNull()
    expect(g.izgara.map((k) => k.slug)).toEqual(['d'])
  })

  it('birden çok sabitlenmişte en yenisi öne çıkar, diğeri ızgarada kalır', () => {
    const g = duyuruGorunumu([kart('eski', '2026-10-01', { sabit: true }), kart('yeni', '2026-10-10', { sabit: true })], VARSAYILAN_FILTRE)
    expect(g.sabit?.slug).toBe('yeni')
    expect(g.izgara.map((k) => k.slug)).toEqual(['eski'])
  })

  it('boş sonuç: sabit yok, ızgara boş', () => {
    expect(duyuruGorunumu(KARTLAR, { kategori: 'etkinlik', ay: null })).toEqual({ sabit: null, izgara: [] })
  })
})

describe('arsivAylari', () => {
  it('bulunan ayları yeniden eskiye, en çok 6 tane verir', () => {
    const kartlar = ['2026-10-26', '2026-10-01', '2026-09-28', '2026-08-31', '2026-07-20', '2026-06-01', '2026-05-02', '2026-04-04'].map((g) => kart(g, g))
    expect(arsivAylari(kartlar)).toEqual(['2026-10', '2026-09', '2026-08', '2026-07', '2026-06', '2026-05'])
  })

  it('tarihsiz duyuruyu ve duyurusuz ayı atlar', () => {
    expect(arsivAylari([kart('x', null), kart('y', '2026-03-01')])).toEqual(['2026-03'])
    expect(arsivAylari([])).toEqual([])
  })
})
