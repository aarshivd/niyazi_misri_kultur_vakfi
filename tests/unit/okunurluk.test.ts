import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import {
  anaGosterimOkunurlugu,
  etkinSaydamlik,
  KONTRAST_ENGEL,
  KONTRAST_UYARI,
  kontrastOrani,
  metinBolgesiParlakligi,
  onerilenOrtu,
  ORTU_RENGI,
  ortuParlakligi,
  parlaklikOku,
  sayfaBasligiOkunurlugu,
} from '@/lib/denetim/okunurluk'

describe('okunurluk · temel hesap', () => {
  it('örtü 60 iken etkin saydamlık 0,64; 80 iken 0,853; üst sınır 1', () => {
    expect(etkinSaydamlik(60)).toBeCloseTo(0.64, 5)
    expect(etkinSaydamlik(80)).toBeCloseTo(0.8533, 3)
    expect(etkinSaydamlik(500)).toBe(1)
  })

  it('metin bölgesi parlaklığı sol ve sağdan büyüğüdür; veri yoksa null', () => {
    expect(metinBolgesiParlakligi({ start: 0.2, end: 0.6 })).toBe(0.6)
    expect(metinBolgesiParlakligi({ start: 0.7, end: 0.1 })).toBe(0.7)
    expect(metinBolgesiParlakligi(null)).toBeNull()
    expect(metinBolgesiParlakligi({})).toBeNull()
  })

  it('kontrast: beyaz zeminde 1; saf siyah zeminde 21', () => {
    expect(kontrastOrani(1, 0, 0)).toBeCloseTo(1, 5)
    expect(kontrastOrani(0, 0, 0)).toBeCloseTo(21, 5)
  })

  it('örtü rengi koyudur ve temaya göre değişir', () => {
    expect(ortuParlakligi('zumrut')).toBeLessThan(0.01)
    expect(ortuParlakligi('lacivert')).not.toBe(ortuParlakligi('zumrut'))
  })

  it('parlaklikOku yalnızca iki sayıyı kabul eder', () => {
    expect(parlaklikOku({ start: 0.1, end: 0.2 })).toEqual({ start: 0.1, end: 0.2 })
    expect(parlaklikOku({ start: 0.1 })).toBeNull()
    expect(parlaklikOku(null)).toBeNull()
    expect(parlaklikOku('x')).toBeNull()
  })
})

describe('okunurluk · ana gösterim', () => {
  it('koyu görsel her örtüde tamam; öneri en küçük değerdir', () => {
    const s = anaGosterimOkunurlugu({ start: 0.05, end: 0.05 }, 40, 'zumrut')!
    expect(s.seviye).toBe('tamam')
    expect(s.kontrast).toBeGreaterThanOrEqual(KONTRAST_UYARI)
    expect(s.onerilenOrtu).toBe(40)
  })

  it('parlak görsel ve düşük örtü: tamam değil', () => {
    const s = anaGosterimOkunurlugu({ start: 0.85, end: 0.4 }, 40, 'zumrut')!
    expect(s.seviye).not.toBe('tamam')
    expect(s.kontrast).toBeLessThan(KONTRAST_UYARI)
  })

  it("öneri 4,5:1'e ulaşan en küçük 5'lik değerdir", () => {
    const L = 0.3
    const oneri = onerilenOrtu(L, 'zumrut')
    expect(oneri).not.toBeNull()
    expect(oneri! % 5).toBe(0)
    expect(kontrastOrani(L, etkinSaydamlik(oneri!), ortuParlakligi('zumrut'))).toBeGreaterThanOrEqual(KONTRAST_UYARI)
    if (oneri! > 40) expect(kontrastOrani(L, etkinSaydamlik(oneri! - 5), ortuParlakligi('zumrut'))).toBeLessThan(KONTRAST_UYARI)
  })

  it("beyaz görsel bile örtü 80'de 4,5:1'i geçer; 40'ta engeldir ve öneri 80 olur", () => {
    const yuksek = anaGosterimOkunurlugu({ start: 1, end: 1 }, 80, 'zumrut')!
    expect(yuksek.seviye).toBe('tamam')
    const dusuk = anaGosterimOkunurlugu({ start: 1, end: 1 }, 40, 'zumrut')!
    expect(dusuk.kontrast).toBeLessThan(KONTRAST_ENGEL)
    expect(dusuk.seviye).toBe('engel')
    expect(dusuk.onerilenOrtu).toBe(80)
  })

  it('aralıktaki hiçbir değer yetmiyorsa öneri null (savunmacı dal: ölçek dışı parlaklık)', () => {
    expect(onerilenOrtu(3, 'zumrut')).toBeNull()
  })

  it('parlaklık bilgisi yoksa tahmin yapılmaz', () => {
    expect(anaGosterimOkunurlugu(null, 60, 'zumrut')).toBeNull()
  })

  it('örtüyü artırmak kontrastı azaltmaz', () => {
    let onceki = 0
    for (let ortu = 40; ortu <= 80; ortu += 5) {
      const k = anaGosterimOkunurlugu({ start: 0.6, end: 0.6 }, ortu, 'komur')!.kontrast
      expect(k).toBeGreaterThanOrEqual(onceki)
      onceki = k
    }
  })
})

describe('okunurluk · sayfa başlığı', () => {
  it('sabit 0,70 saydamlıkla hesaplanır ve öneri vermez', () => {
    const s = sayfaBasligiOkunurlugu({ start: 0.9, end: 0.9 }, 'zumrut')!
    expect(s.saydamlik).toBe(0.7)
    expect(s.onerilenOrtu).toBeNull()
    expect(s.seviye).not.toBe('tamam')
  })
})

describe('okunurluk · örtü renkleri temalar.css ile aynı', () => {
  const css = readFileSync('src/app/(frontend)/temalar.css', 'utf-8')
  const blokOverlay = (baslangic: RegExp): [number, number, number] => {
    const bas = css.search(baslangic)
    expect(bas).toBeGreaterThanOrEqual(0)
    const eslesme = /--overlay-rgb:\s*(\d+)\s+(\d+)\s+(\d+)/.exec(css.slice(bas))
    expect(eslesme).not.toBeNull()
    return [Number(eslesme![1]), Number(eslesme![2]), Number(eslesme![3])]
  }
  it('zümrüt, lacivert, kömür', () => {
    expect([...ORTU_RENGI.zumrut]).toEqual(blokOverlay(/:root\s*\{/))
    expect([...ORTU_RENGI.lacivert]).toEqual(blokOverlay(/data-tema=["']?lacivert/))
    expect([...ORTU_RENGI.komur]).toEqual(blokOverlay(/data-tema=["']?komur/))
  })
})
