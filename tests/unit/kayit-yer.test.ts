import { describe, expect, it } from 'vitest'
import { acikIlkProgram, geriSayim, isOpen } from '@/lib/kayit'
import { placeLabel } from '@/lib/yer'

const AN = new Date('2026-10-27T16:28:00+03:00')
const kuran = { status: 'open', deadline: '2026-11-15T23:59:00+03:00' }

describe('isOpen', () => {
  it('açık ve süresi geçmemişse açık', () => {
    expect(isOpen(kuran, AN)).toBe(true)
  })
  it('son başvuru anına kadar açık, sonrasında kapalı', () => {
    expect(isOpen(kuran, new Date('2026-11-15T23:59:00+03:00'))).toBe(true)
    expect(isOpen(kuran, new Date('2026-11-16T00:00:00+03:00'))).toBe(false)
  })
  it('durumu kapalı program süresi olsa da kapalı', () => {
    expect(isOpen({ ...kuran, status: 'closed' }, AN)).toBe(false)
  })
  it('son başvuru tarihi boşsa durum belirler', () => {
    expect(isOpen({ status: 'open', deadline: null }, AN)).toBe(true)
  })
})

describe('geriSayim', () => {
  it('İstanbul takvim günü farkı: 27 Ekim → 15 Kasım = 19', () => {
    expect(geriSayim(kuran, AN)).toBe(19)
  })
  it('saatten bağımsızdır (gece yarısından hemen sonra da aynı gün)', () => {
    expect(geriSayim(kuran, new Date('2026-10-27T00:00:30+03:00'))).toBe(19)
    expect(geriSayim(kuran, new Date('2026-10-27T23:59:00+03:00'))).toBe(19)
  })
  it('son günde 0', () => {
    expect(geriSayim(kuran, new Date('2026-11-15T08:00:00+03:00'))).toBe(0)
  })
  it('kapalıysa veya tarih yoksa null', () => {
    expect(geriSayim({ ...kuran, status: 'closed' }, AN)).toBeNull()
    expect(geriSayim(kuran, new Date('2026-11-16T09:00:00+03:00'))).toBeNull()
    expect(geriSayim({ status: 'open', deadline: null }, AN)).toBeNull()
  })
})

describe('acikIlkProgram', () => {
  it('sıradaki açık programı verir, hiçbiri açık değilse null', () => {
    const liste = [
      { key: 'kuran', status: 'closed', deadline: null },
      { key: 'universite', status: 'open', deadline: '2026-11-30T23:59:00+03:00' },
      { key: 'lise', status: 'open', deadline: '2026-11-22T23:59:00+03:00' },
    ]
    expect(acikIlkProgram(liste, AN)?.key).toBe('universite')
    expect(acikIlkProgram(liste, new Date('2027-01-01T00:00:00+03:00'))).toBeNull()
  })
})

describe('placeLabel', () => {
  const medrese = (ad: string, ilce: string) => ({ name: { text: ad }, districtName: ilce })

  it('placeText doluysa onu verir', () => {
    expect(placeLabel({ placeText: { text: 'Malatya geneli' }, madrasa: medrese('Vakıf Merkezi', 'Battalgazi') })).toBe('Malatya geneli')
  })
  it('ad + ilçe', () => {
    expect(placeLabel({ placeText: null, madrasa: medrese('Vakıf Merkezi', 'Battalgazi') })).toBe('Vakıf Merkezi · Battalgazi')
    expect(placeLabel({ placeText: null, madrasa: medrese('Gençlik Medresesi', 'Yeşilyurt') })).toBe('Gençlik Medresesi · Yeşilyurt')
  })
  it('ad ilçeyi içeriyorsa (Türkçe duyarsız) yalnızca ad', () => {
    expect(placeLabel({ placeText: null, madrasa: medrese('Yeşilyurt Medresesi', 'Yeşilyurt') })).toBe('Yeşilyurt Medresesi')
    expect(placeLabel({ placeText: null, madrasa: medrese('YESILYURT medresesi', 'Yeşilyurt') })).toBe('YESILYURT medresesi')
    expect(placeLabel({ placeText: null, madrasa: medrese('Hekimhan Ders Halkası', 'Hekimhan') })).toBe('Hekimhan Ders Halkası')
  })
  it('medrese ve placeText yoksa null', () => {
    expect(placeLabel({ placeText: null, madrasa: null })).toBeNull()
    expect(placeLabel({ placeText: { text: '  ' }, madrasa: null })).toBeNull()
  })
})
