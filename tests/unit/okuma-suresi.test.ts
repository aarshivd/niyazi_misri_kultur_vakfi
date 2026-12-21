import { describe, expect, it } from 'vitest'
import { kelimeSayisi, okumaSuresi } from '../../src/lib/okuma-suresi'
import type { ZenginMetin } from '../../src/lib/zengin-metin'

const metin = (s: string) => ({ tur: 'metin' as const, metin: s, kalin: false, italik: false })
const paragraf = (s: string): ZenginMetin[number] => ({ tur: 'paragraf', cocuklar: [metin(s)] })
const kelimeler = (n: number) => Array.from({ length: n }, (_, i) => `k${i}`).join(' ')

describe('okumaSuresi', () => {
  it('boş veya yok metin en az 1 dakika verir', () => {
    expect(okumaSuresi(null)).toBe(1)
    expect(okumaSuresi([])).toBe(1)
  })

  it('kelime sayısı / 200, yukarı yuvarlanır', () => {
    expect(okumaSuresi([paragraf(kelimeler(200))])).toBe(1)
    expect(okumaSuresi([paragraf(kelimeler(201))])).toBe(2)
    expect(okumaSuresi([paragraf(kelimeler(400))])).toBe(2)
    expect(okumaSuresi([paragraf(kelimeler(401))])).toBe(3)
  })
})

describe('kelimeSayisi', () => {
  it('paragraf, başlık, liste ve bağlantı içindeki metni sayar', () => {
    const agac: ZenginMetin = [
      { tur: 'baslik', seviye: 2, cocuklar: [metin('Ne zaman')] },
      { tur: 'paragraf', cocuklar: [metin('Bir '), { tur: 'baglanti', href: '/x', dis: false, cocuklar: [metin('iki')] }, { tur: 'satirSonu' }, metin('üç')] },
      { tur: 'liste', sirali: false, ogeler: [[metin('dört beş')], [metin('altı')]] },
    ]
    expect(kelimeSayisi(agac)).toBe(2 + 3 + 3)
  })

  it('fazla boşlukları kelime saymaz', () => {
    expect(kelimeSayisi([paragraf('  a   b  ')])).toBe(2)
  })
})
