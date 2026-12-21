import { describe, expect, it } from 'vitest'
import { toPublicVakit, type PublicVakitGunu } from '@/lib/public-dto'
import { ertesiGun, istanbulDakikasi, siradakiVakit } from '@/lib/vakit-hesabi'

const gun = (date: string, imsak: string): PublicVakitGunu => ({
  place: 'merkez',
  date,
  source: 'diyanet',
  times: { imsak, gunes: '06:41', ogle: '12:16', ikindi: '15:12', aksam: '17:40', yatsi: '18:57' },
})

const VERI = [gun('2026-10-27', '05:19'), gun('2026-10-28', '05:20')]

describe('siradakiVakit', () => {
  it('tasarımın sabit anında (16:28) sıradaki vakit Akşam 17:40', () => {
    expect(siradakiVakit(VERI, new Date('2026-10-27T16:28:00+03:00'))).toEqual({ ad: 'aksam', saat: '17:40', yarin: false })
  })

  it('gün başında İmsak, vakitle aynı dakikada bir sonraki', () => {
    expect(siradakiVakit(VERI, new Date('2026-10-27T00:10:00+03:00'))?.ad).toBe('imsak')
    expect(siradakiVakit(VERI, new Date('2026-10-27T17:40:00+03:00'))?.ad).toBe('yatsi')
  })

  it('Yatsı geçince yarının İmsakı; yarın verisi yoksa null', () => {
    expect(siradakiVakit(VERI, new Date('2026-10-27T21:00:00+03:00'))).toEqual({ ad: 'imsak', saat: '05:20', yarin: true })
    expect(siradakiVakit([VERI[0]!], new Date('2026-10-27T21:00:00+03:00'))).toBeNull()
  })

  it('sunucu UTC olsa da İstanbul gününe göre hesaplanır (UTC 21:30 = İstanbul ertesi gün 00:30)', () => {
    const an = new Date('2026-10-27T21:30:00Z')
    expect(istanbulDakikasi(an)).toBe(30)
    expect(siradakiVakit(VERI, an)).toEqual({ ad: 'imsak', saat: '05:20', yarin: false })
  })
})

describe('ertesiGun', () => {
  it('ay ve yıl sınırı', () => {
    expect(ertesiGun('2026-10-31')).toBe('2026-11-01')
    expect(ertesiGun('2026-12-31')).toBe('2027-01-01')
  })
})

describe('toPublicVakit', () => {
  const doc = { id: 7, place: 'merkez', date: '2026-10-27', imsak: '05:19', gunes: '06:41', ogle: '12:16', ikindi: '15:12', aksam: '17:40', yatsi: '18:57', source: 'diyanet' }

  it('yalnızca yer, gün, kaynak ve altı saat taşır (kayıt kimliği gitmez)', () => {
    const v = toPublicVakit(doc)
    expect(v).toEqual(gun('2026-10-27', '05:19'))
    expect(v).not.toHaveProperty('id')
  })

  it('bilinmeyen kaynak kaydı eler', () => {
    expect(toPublicVakit({ ...doc, source: 'baska' })).toBeNull()
  })

  it('bozuk saat veya gün kaydı eler', () => {
    expect(toPublicVakit({ ...doc, aksam: '25:99' })).toBeNull()
    expect(toPublicVakit({ ...doc, date: '27.10.2026' })).toBeNull()
  })
})
