import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { hizSiniri, hizSiniriniSifirla, hizSiniriBoyutu } from '@/lib/rate-limit'

const istek = (basliklar: Record<string, string> = {}) => new Request('http://localhost/api/x', { headers: basliklar })
const cf = (ip: string) => istek({ 'cf-connecting-ip': ip })

beforeEach(() => {
  hizSiniriniSifirla()
  vi.stubEnv('APP_ENV', 'development')
})
afterEach(() => {
  vi.unstubAllEnvs()
})

describe('hizSiniri', () => {
  it('limite kadar izin verir, sonrakini retryAfter ile reddeder', () => {
    const s = hizSiniri({ ad: 't-limit', limit: 10 })
    for (let i = 0; i < 10; i++) expect(s.denetle(cf('1.1.1.1'), 1_000)).toEqual({ izin: true })
    expect(s.denetle(cf('1.1.1.1'), 1_000)).toEqual({ izin: false, retryAfter: 60 })
  })

  it('retryAfter en eski kaydın pencereden çıkmasına kalan süredir (en az 1 sn, yukarı yuvarlanır)', () => {
    const s = hizSiniri({ ad: 't-bekleme', limit: 2 })
    s.denetle(cf('1.1.1.1'), 0)
    s.denetle(cf('1.1.1.1'), 30_000)
    expect(s.denetle(cf('1.1.1.1'), 45_500)).toEqual({ izin: false, retryAfter: 15 })
    expect(s.denetle(cf('1.1.1.1'), 59_999)).toEqual({ izin: false, retryAfter: 1 })
  })

  it('pencere kayınca yeniden izin verir (reddedilen istek sayılmaz)', () => {
    const s = hizSiniri({ ad: 't-kayma', limit: 2 })
    s.denetle(cf('1.1.1.1'), 0)
    s.denetle(cf('1.1.1.1'), 10_000)
    expect(s.denetle(cf('1.1.1.1'), 20_000).izin).toBe(false)
    expect(s.denetle(cf('1.1.1.1'), 20_001).izin).toBe(false)
    // İlk kayıt 60 sn sonra pencereden çıkar; ikincisi hâlâ içeride.
    expect(s.denetle(cf('1.1.1.1'), 60_000).izin).toBe(true)
    expect(s.denetle(cf('1.1.1.1'), 60_001).izin).toBe(false)
    expect(s.denetle(cf('1.1.1.1'), 70_000).izin).toBe(true)
  })

  it('istemciler birbirinden ayrı sayılır; sınırlayıcılar birbirinden ayrı sayılır', () => {
    const a = hizSiniri({ ad: 't-a', limit: 1 })
    const b = hizSiniri({ ad: 't-b', limit: 1 })
    expect(a.denetle(cf('1.1.1.1'), 0).izin).toBe(true)
    expect(a.denetle(cf('1.1.1.1'), 1).izin).toBe(false)
    expect(a.denetle(cf('2.2.2.2'), 1).izin).toBe(true)
    expect(b.denetle(cf('1.1.1.1'), 1).izin).toBe(true)
  })

  it('geliştirmede CF-Connecting-IP yoksa x-forwarded-for ilk değeri, o da yoksa ortak "yerel" anahtar', () => {
    const s = hizSiniri({ ad: 't-dev', limit: 1 })
    expect(s.denetle(istek({ 'x-forwarded-for': '9.9.9.9, 8.8.8.8' }), 0).izin).toBe(true)
    expect(s.denetle(istek({ 'x-forwarded-for': '9.9.9.9, 7.7.7.7' }), 1).izin).toBe(false)
    expect(s.denetle(istek({ 'x-forwarded-for': '6.6.6.6' }), 1).izin).toBe(true)
    expect(s.denetle(istek(), 0).izin).toBe(true)
    expect(s.denetle(istek(), 1).izin).toBe(false)
  })

  it('CF-Connecting-IP, x-forwarded-for değerine üstündür', () => {
    const s = hizSiniri({ ad: 't-oncelik', limit: 1 })
    expect(s.denetle(istek({ 'cf-connecting-ip': '1.1.1.1', 'x-forwarded-for': '2.2.2.2' }), 0).izin).toBe(true)
    expect(s.denetle(istek({ 'cf-connecting-ip': '1.1.1.1', 'x-forwarded-for': '3.3.3.3' }), 1).izin).toBe(false)
  })

  it('üretimde ve hazırlıkta CF-Connecting-IP taşımayan istek muaftır; x-forwarded-for yok sayılır', () => {
    for (const ortam of ['production', 'staging']) {
      vi.stubEnv('APP_ENV', ortam)
      hizSiniriniSifirla()
      const s = hizSiniri({ ad: `t-${ortam}`, limit: 1 })
      for (let i = 0; i < 5; i++) expect(s.denetle(istek(), i).izin).toBe(true)
      for (let i = 0; i < 5; i++) expect(s.denetle(istek({ 'x-forwarded-for': '5.5.5.5' }), i).izin).toBe(true)
      // Başlıklı istek yine sınırlanır.
      expect(s.denetle(cf('1.1.1.1'), 0).izin).toBe(true)
      expect(s.denetle(cf('1.1.1.1'), 1).izin).toBe(false)
    }
  })

  it('anahtar sayısı sınırlıdır: en eski kovalar atılır, yeni anahtarlar çalışmaya devam eder', () => {
    const s = hizSiniri({ ad: 't-bellek', limit: 1 })
    for (let i = 0; i < 10_050; i++) expect(s.denetle(cf(`ip-${i}`), 0).izin).toBe(true)
    // En eskiler atılmıştır: yeniden başlar (sayaç sıfır); en yeniler hâlâ sınırlıdır.
    expect(s.denetle(cf('ip-0'), 1).izin).toBe(true)
    expect(s.denetle(cf('ip-10049'), 1).izin).toBe(false)
  })

  it('süresi dolmuş kovalar sonraki isteklerde kendiliğinden temizlenir', () => {
    const s = hizSiniri({ ad: 't-temizlik', limit: 1 })
    for (let i = 0; i < 100; i++) s.denetle(cf(`ip-${i}`), 0)
    expect(hizSiniriBoyutu('t-temizlik')).toBe(100)
    // Çok sonra gelen tek istek en eski kovalardan birkaçını süpürür: depo küçülür (yeni anahtar eklense de 100'ün altında kalır).
    expect(s.denetle(cf('ip-yeni'), 120_000).izin).toBe(true)
    expect(hizSiniriBoyutu('t-temizlik')).toBeLessThan(100)
    // Süpürülen ve süresi dolan kovalar yeniden izin alır.
    for (let i = 0; i < 100; i++) expect(s.denetle(cf(`ip-${i}`), 120_000).izin).toBe(true)
  })

  it('özel pencere süresi uygulanır', () => {
    const s = hizSiniri({ ad: 't-pencere', limit: 1, pencereMs: 5_000 })
    expect(s.denetle(cf('1.1.1.1'), 0).izin).toBe(true)
    expect(s.denetle(cf('1.1.1.1'), 1_000)).toEqual({ izin: false, retryAfter: 4 })
    expect(s.denetle(cf('1.1.1.1'), 5_000).izin).toBe(true)
  })

  it('hizSiniriniSifirla sayaçları siler', () => {
    const s = hizSiniri({ ad: 't-sifirla', limit: 1 })
    s.denetle(cf('1.1.1.1'), 0)
    expect(s.denetle(cf('1.1.1.1'), 1).izin).toBe(false)
    hizSiniriniSifirla()
    expect(s.denetle(cf('1.1.1.1'), 2).izin).toBe(true)
  })
})
