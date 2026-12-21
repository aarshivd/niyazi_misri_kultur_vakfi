import { describe, expect, it } from 'vitest'
import { haversineKm, kmYuvarla, kutudaMi, TURKIYE_KUTUSU } from '@/lib/mesafe'

const ANKARA = { lat: 39.9334, lng: 32.8597 }
const ISTANBUL = { lat: 41.0082, lng: 28.9784 }
const MALATYA = { lat: 38.35, lng: 38.31 }

describe('haversineKm', () => {
  it('bilinen iki nokta: Ankara - İstanbul yaklaşık 350 km', () => {
    const km = haversineKm(ANKARA, ISTANBUL)
    expect(km).toBeGreaterThan(345)
    expect(km).toBeLessThan(355)
  })

  it('simetriktir', () => {
    expect(haversineKm(ANKARA, MALATYA)).toBeCloseTo(haversineKm(MALATYA, ANKARA), 9)
  })

  it('aynı nokta için sıfırdır', () => {
    expect(haversineKm(MALATYA, MALATYA)).toBe(0)
  })

  it('bir derece enlem yaklaşık 111,2 km', () => {
    expect(haversineKm({ lat: 38, lng: 38 }, { lat: 39, lng: 38 })).toBeCloseTo(111.19, 1)
  })

  it('karşıt noktalarda NaN üretmez', () => {
    const km = haversineKm({ lat: 0, lng: 0 }, { lat: 0, lng: 180 })
    expect(Number.isFinite(km)).toBe(true)
    expect(km).toBeCloseTo(20015.1, 0)
  })
})

describe('kmYuvarla', () => {
  it("1 km'nin altı 0, diğerleri en yakın tam sayı", () => {
    expect(kmYuvarla(0)).toBe(0)
    expect(kmYuvarla(0.4)).toBe(0)
    expect(kmYuvarla(0.999)).toBe(0)
    expect(kmYuvarla(1)).toBe(1)
    expect(kmYuvarla(1.49)).toBe(1)
    expect(kmYuvarla(1.5)).toBe(2)
    expect(kmYuvarla(37.6)).toBe(38)
  })
})

describe('kutudaMi', () => {
  it('Türkiye kutusu içindeki ve sınırdaki noktaları kabul eder', () => {
    expect(kutudaMi(MALATYA)).toBe(true)
    expect(kutudaMi(TURKIYE_KUTUSU.enAz)).toBe(true)
    expect(kutudaMi(TURKIYE_KUTUSU.enFazla)).toBe(true)
  })

  it('kutu dışını ve sayı olmayanı reddeder', () => {
    expect(kutudaMi({ lat: 51.5, lng: -0.12 })).toBe(false)
    expect(kutudaMi({ lat: 38.3, lng: 50 })).toBe(false)
    expect(kutudaMi({ lat: 35.4, lng: 38 })).toBe(false)
    expect(kutudaMi({ lat: Number.NaN, lng: 38 })).toBe(false)
    expect(kutudaMi({ lat: 38, lng: Number.POSITIVE_INFINITY })).toBe(false)
  })
})
