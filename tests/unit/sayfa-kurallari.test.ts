import { describe, expect, it } from 'vitest'
import { kisaAdAyrilmisMi } from '@/lib/adresler'
import { sayfaBlokKurallari } from '@/lib/denetim/kurallar/pages'
import { BLOK_TONU, blokTonu } from '@/lib/sayfa-bloklari'
import { SAYFA_BLOKLARI } from '@/blocks'

const bloklar = (...turler: string[]) => turler.map((blockType) => ({ blockType }))
const kodlar = (layout: unknown) => sayfaBlokKurallari(layout).map((b) => `${b.seviye}:${b.kod}`)

describe('sayfaBlokKurallari', () => {
  it('boş ve geçersiz düzen bulgu üretmez (zorunluluğu alan kuralı denetler)', () => {
    expect(sayfaBlokKurallari([])).toEqual([])
    expect(sayfaBlokKurallari(undefined)).toEqual([])
  })

  it('ilk blok sayfa başlığı değilse engel', () => {
    const b = sayfaBlokKurallari(bloklar('richText', 'pageHero'))
    expect(b[0]).toMatchObject({ seviye: 'engel', kod: 'ilk-blok-baslik', alan: 'layout.0' })
  })

  it('ilk blok sayfa başlığıysa engel yok', () => {
    expect(kodlar(bloklar('pageHero', 'richText', 'quote', 'faq'))).toEqual([])
  })

  it('ikinci sayfa başlığı engel ve alan yolu o blok', () => {
    const b = sayfaBlokKurallari(bloklar('pageHero', 'richText', 'pageHero'))
    expect(b.filter((x) => x.kod === 'tek-baslik-blogu')).toEqual([expect.objectContaining({ seviye: 'engel', alan: 'layout.2' })])
  })

  it('aynı tonda iki blok art arda uyarı verir, yayını durdurmaz', () => {
    const b = sayfaBlokKurallari(bloklar('pageHero', 'quote', 'richText', 'faq'))
    expect(b.map((x) => `${x.seviye}:${x.kod}:${x.alan}`)).toEqual([
      'uyari:ayni-ton-art-arda:layout.1', // hero (koyu) + söz (koyu)
      'uyari:ayni-ton-art-arda:layout.3', // metin (açık) + sık sorulanlar (açık)
    ])
  })

  it('dönüşümlü tonlarda uyarı yok', () => {
    expect(kodlar(bloklar('pageHero', 'richText', 'lessonList', 'cards', 'contactBox'))).toEqual([])
  })
})

describe('blok tonu tablosu', () => {
  it('her blok türünün tonu tanımlı (yeni blok eklenirse tablo da güncellenir)', () => {
    for (const blok of SAYFA_BLOKLARI) expect(BLOK_TONU, blok.slug).toHaveProperty(blok.slug)
  })

  it('bilinmeyen tür açık sayılır', () => {
    expect(blokTonu('yok')).toBe('acik')
    expect(blokTonu(undefined)).toBe('acik')
  })
})

describe('ayrılmış kısa adlar', () => {
  it('bileşen örnek sayfası da ayrılmıştır', () => {
    expect(kisaAdAyrilmisMi('bilesenler')).toBe(true)
  })
})
