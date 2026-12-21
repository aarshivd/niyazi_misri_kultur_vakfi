import { describe, expect, it } from 'vitest'
import { ceviriDurumlari, tamamOlmayanDiller } from '@/lib/ceviri-durumu'

describe('ceviriDurumlari', () => {
  it('boş dil eksik sayılır (Türkçeye düşüp tamam görünmez)', () => {
    expect(ceviriDurumlari({ tr: 'tamam', ar: 'taslak' })).toEqual({ tr: 'tamam', en: 'eksik', ar: 'taslak', ku: 'eksik', zza: 'eksik' })
  })

  it('geçersiz değer ve boş girdi eksik olur', () => {
    expect(ceviriDurumlari({ tr: 'bilinmeyen' }).tr).toBe('eksik')
    expect(ceviriDurumlari(null).tr).toBe('eksik')
    expect(ceviriDurumlari('x').en).toBe('eksik')
  })

  it('tamamOlmayanDiller', () => {
    expect(tamamOlmayanDiller({ tr: 'tamam', en: 'tamam', ar: 'taslak' })).toEqual(['ar', 'ku', 'zza'])
    expect(tamamOlmayanDiller({ tr: 'tamam', en: 'tamam', ar: 'tamam', ku: 'tamam', zza: 'tamam' })).toEqual([])
  })
})
