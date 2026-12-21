import { describe, expect, it } from 'vitest'
import {
  ARAMA_EN_AZ,
  ARAMA_EN_FAZLA,
  aramaMetni,
  aramaYeterliMi,
  kisaAd,
  kisaAdGecerliMi,
  yerTutucuMu,
} from '@/lib/normalize'

describe('arama sınırları', () => {
  it('tek kaynak: en az 2, en fazla 100 karakter', () => {
    expect(ARAMA_EN_AZ).toBe(2)
    expect(ARAMA_EN_FAZLA).toBe(100)
  })
})

describe('aramaYeterliMi', () => {
  it('en az bir kelime 2 karakter olmalı; tek harfli kelimelerden oluşan sorgu yetmez', () => {
    expect(aramaYeterliMi('kuran')).toBe(true)
    expect(aramaYeterliMi('a darende')).toBe(true)
    expect(aramaYeterliMi('ab')).toBe(true)
    for (const q of ['', 'a', 'a b', 'a b c']) expect(aramaYeterliMi(q), q).toBe(false)
    expect(aramaYeterliMi(aramaMetni("'a"))).toBe(false)
    expect(aramaYeterliMi(aramaMetni('%%'))).toBe(false)
  })
})

describe('yerTutucuMu', () => {
  it('köşeli parantezli değeri yer tutucu sayar', () => {
    expect(yerTutucuMu('[Mahalle]')).toBe(true)
    expect(yerTutucuMu('  [Ad Soyad] ')).toBe(true)
    expect(yerTutucuMu('Yeşiltepe')).toBe(false)
    expect(yerTutucuMu('[Mahalle] Merkez')).toBe(false)
    expect(yerTutucuMu('')).toBe(false)
  })
})

describe('aramaMetni', () => {
  it('joker karakterleri boşluğa çevirir (LIKE kaçışı gerekmez)', () => {
    expect(aramaMetni('a%b')).toBe('a b')
    expect(aramaMetni('a_b')).toBe('a b')
    expect(aramaMetni('%%')).toBe('')
    expect(aramaMetni('\\')).toBe('')
  })

  it("kesme işaretlerini siler: Kur'an = kuran, Lem'alar = lemalar", () => {
    expect(aramaMetni("Kur'an")).toBe('kuran')
    expect(aramaMetni('Kur’an-ı Kerim')).toBe('kuran i kerim')
    expect(aramaMetni("Lem'alar")).toBe('lemalar')
  })

  it("Türkçe harfleri Latin karşılığına eşler ve büyük İ/I'yı doğru küçültür", () => {
    expect(aramaMetni('IŞIK ÇİÇEK ĞÜÖ')).toBe('isik cicek guo')
    expect(aramaMetni('Niyâzî-i Mısrî')).toBe('niyazi i misri')
    expect(aramaMetni('Bediüzzaman Said Nursî')).toBe('bediuzzaman said nursi')
  })

  it('noktalamayı boşluğa çevirir, art arda boşluğu teke indirir', () => {
    expect(aramaMetni('  Darende,  Akçadağ!!  ')).toBe('darende akcadag')
  })

  it('Arapça harfleri korur', () => {
    expect(aramaMetni('مقر الوقف')).toBe('مقر الوقف')
  })
})

describe('kisaAd', () => {
  it('Türkçe dönüşümlü kısa ad üretir (seed adresleriyle aynı)', () => {
    expect(kisaAd("Kur'an-ı Kerim Kış Dönemi Kayıtları Başladı")).toBe(
      'kuran-i-kerim-kis-donemi-kayitlari-basladi',
    )
    expect(kisaAd("Risale-i Nur'da İman ve Ahlak")).toBe('risale-i-nurda-iman-ve-ahlak')
    expect(kisaAd('Örnek sayfa: Yaz Okulu')).toBe('ornek-sayfa-yaz-okulu')
  })

  it('baştaki ve sondaki tireleri atar, uzunluğu sınırlar', () => {
    expect(kisaAd('  --Merhaba!!  ')).toBe('merhaba')
    const uzun = kisaAd('a'.repeat(200), 80)
    expect(uzun).toHaveLength(80)
    expect(kisaAd('abc def', 4)).toBe('abc')
  })

  it('geçerlilik deseni', () => {
    expect(kisaAdGecerliMi('kuran-i-kerim')).toBe(true)
    expect(kisaAdGecerliMi('Kuran')).toBe(false)
    expect(kisaAdGecerliMi('-kuran')).toBe(false)
    expect(kisaAdGecerliMi('kuran--kerim')).toBe(false)
    expect(kisaAdGecerliMi('')).toBe(false)
  })
})
