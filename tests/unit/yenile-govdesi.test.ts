import { describe, expect, it } from 'vitest'
import { YENILE_GOVDESI } from '@/lib/yenile-govdesi'

describe('YENILE_GOVDESI (POST /api/cron/yenile gövdesi)', () => {
  const gecerli = (yollar: unknown) => YENILE_GOVDESI.safeParse({ yollar }).success

  it('dil önekli sayfa adreslerini kabul eder (ana sayfa, sayfa, duyuru ayrıntısı)', () => {
    expect(gecerli(['/tr', '/en/medreseler', '/zza/duyurular/kis-donemi-kayitlari', '/ar/kayit-ve-iletisim'])).toBe(true)
  })

  it('bilinmeyen dil, dil öneksiz, fazla derin ve tuhaf adresleri reddeder', () => {
    for (const yol of ['/xx', '/', 'tr/medreseler', '/tr/a/b/c', '/tr//medreseler', '/tr/Medreseler', '/tr/../admin', '/admin', '/api/cron/yenile', '/tr/medreseler?x=1', '//evil.test', 'https://evil.test/tr']) {
      expect(gecerli([yol]), yol).toBe(false)
    }
  })

  it('boş liste, 2000\'den fazla öğe ve dizi olmayan değer reddedilir', () => {
    expect(gecerli([])).toBe(false)
    expect(gecerli(Array.from({ length: 2001 }, () => '/tr'))).toBe(false)
    expect(gecerli(Array.from({ length: 2000 }, () => '/tr'))).toBe(true)
    expect(gecerli('/tr')).toBe(false)
  })

  it('fazladan alan reddedilir', () => {
    expect(YENILE_GOVDESI.safeParse({ yollar: ['/tr'], tum: true }).success).toBe(false)
  })
})
