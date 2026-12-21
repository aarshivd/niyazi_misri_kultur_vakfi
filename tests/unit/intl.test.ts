import { describe, expect, it } from 'vitest'
import { DILLER } from '@/lib/diller'
import { ayAdi, dersSaati, formatDate, gunAdi, intlYereli, vakitSaati } from '@/lib/intl'

// 27 Ekim 2026 Salı, 16:28 İstanbul (UTC+3)
const AN = new Date('2026-10-27T16:28:00+03:00')

describe('tarih biçimleri', () => {
  it('Türkçe uzun, kısa ve rozet biçimi', () => {
    expect(formatDate(AN, 'tr', 'uzun')).toBe('27 Ekim 2026, Salı')
    expect(formatDate(AN, 'tr', 'kisa')).toBe('27 Ekim')
    expect(formatDate(AN, 'tr', 'rozet')).toBe('27 / Ekim')
  })

  it('Zazaca Türkçe kalıbı kullanır', () => {
    expect(intlYereli('zza')).toBe('tr-TR')
    expect(formatDate(AN, 'zza', 'uzun')).toBe(formatDate(AN, 'tr', 'uzun'))
  })

  it('İngilizce ay ve gün adı', () => {
    expect(formatDate(AN, 'en', 'kisa')).toBe('27 October')
    expect(gunAdi(AN, 'en')).toBe('Tuesday')
    expect(ayAdi(AN, 'en')).toBe('October')
  })

  it('Arapçada rakamlar Latin (0-9) kalır', () => {
    const uzun = formatDate(AN, 'ar', 'uzun')
    expect(uzun).toContain('27')
    expect(uzun).toContain('2026')
    expect(uzun).not.toMatch(/[٠-٩]/)
    expect(uzun).toMatch(/[؀-ۿ]/)
  })

  it('Kurmancî için boş olmayan parçalar üretir', () => {
    const uzun = formatDate(AN, 'ku', 'uzun')
    expect(uzun).toContain('27')
    expect(ayAdi(AN, 'ku')).not.toBe('')
    expect(gunAdi(AN, 'ku')).not.toBe('')
  })

  it('her dilde tarih parçaları dolu', () => {
    for (const dil of DILLER) {
      expect(formatDate(AN, dil, 'uzun')).not.toMatch(/undefined|^\s|\s$/)
      expect(ayAdi(AN, dil)).not.toBe('')
    }
  })

  it('gün sınırı İstanbul saatine göre (UTC 22:30 = ertesi gün 01:30)', () => {
    const gece = new Date('2026-10-27T22:30:00Z')
    expect(formatDate(gece, 'tr', 'kisa')).toBe('28 Ekim')
  })
})

describe('saat biçimleri', () => {
  it('ders saati nokta, vakit saati iki nokta', () => {
    expect(dersSaati(new Date('2026-10-27T19:30:00+03:00'))).toBe('19.30')
    expect(vakitSaati(new Date('2026-10-27T17:40:00+03:00'))).toBe('17:40')
  })

  it('gece yarısı 00 olarak yazılır, 24 değil', () => {
    expect(vakitSaati(new Date('2026-10-27T00:05:00+03:00'))).toBe('00:05')
  })

  it('sunucu UTC olsa da İstanbul saati', () => {
    expect(vakitSaati(new Date('2026-10-27T13:28:00Z'))).toBe('16:28')
  })
})
