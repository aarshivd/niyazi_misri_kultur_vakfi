import { describe, expect, it } from 'vitest'
import { kalanDakika, kalanSure, kaynakBol, saatDakika } from '../../src/sections/home/vakit-karti'

const an = (saat: string) => new Date(`2026-10-27T${saat}:00+03:00`)

describe('kalanDakika', () => {
  it('tasarımın sabit anında (16:28) akşama 1 sa 12 dk = 72 dk', () => {
    expect(kalanDakika({ ad: 'aksam', saat: '17:40', yarin: false }, an('16:28'))).toBe(72)
  })

  it('yatsıdan sonra yarının imsakına gece yarısını geçerek sayar', () => {
    // 23:30 → ertesi gün 05:20 = 30 + 320 dk
    expect(kalanDakika({ ad: 'imsak', saat: '05:20', yarin: true }, an('23:30'))).toBe(350)
  })

  it('en az 1 dakika döner', () => {
    expect(kalanDakika({ ad: 'aksam', saat: '17:40', yarin: false }, an('17:40'))).toBe(1)
  })
})

describe('kalanSure', () => {
  it('akşam: saat ve dakika, "remaining"', () => {
    expect(kalanSure({ ad: 'aksam', saat: '17:40', yarin: false }, an('16:28'))).toEqual({ anahtar: 'remaining', vakit: 'aksam', hours: 1, minutes: 12 })
  })

  it('bir saatten az kalınca "remainingMinutes"', () => {
    expect(kalanSure({ ad: 'aksam', saat: '17:40', yarin: false }, an('17:10'))).toMatchObject({ anahtar: 'remainingMinutes', hours: 0, minutes: 30 })
  })

  it('tam saatte dakika 0 olur', () => {
    expect(kalanSure({ ad: 'ogle', saat: '12:16', yarin: false }, an('10:16'))).toMatchObject({ anahtar: 'remaining', hours: 2, minutes: 0 })
  })

  it('imsak ve güneş kendi iletilerini kullanır', () => {
    expect(kalanSure({ ad: 'imsak', saat: '05:20', yarin: true }, an('23:30')).anahtar).toBe('remainingImsak')
    expect(kalanSure({ ad: 'gunes', saat: '06:41', yarin: false }, an('04:00')).anahtar).toBe('remainingSunrise')
    expect(kalanSure({ ad: 'gunes', saat: '06:41', yarin: false }, an('06:00')).anahtar).toBe('remainingSunriseMinutes')
    expect(kalanSure({ ad: 'imsak', saat: '05:20', yarin: false }, an('05:00')).anahtar).toBe('remainingImsakMinutes')
  })
})

describe('saatDakika', () => {
  it('HH:MM değerini dakikaya çevirir', () => {
    expect(saatDakika('05:19')).toBe(319)
    expect(saatDakika('00:00')).toBe(0)
  })
})

describe('kaynakBol', () => {
  it('ayet ve hadis kaynağını ilk virgülden böler', () => {
    expect(kaynakBol('Tâhâ Sûresi, 114. âyet', ',')).toEqual({ baslik: 'Tâhâ Sûresi', kalan: ', 114. âyet' })
    expect(kaynakBol("Buhârî, Fezâilü'l-Kur'ân, 21", ',')).toEqual({ baslik: 'Buhârî', kalan: ", Fezâilü'l-Kur'ân, 21" })
  })
  it('vecize kaynağını orta noktadan böler', () => {
    expect(kaynakBol('Bediüzzaman Said Nursî · Hutbe-i Şâmiye', '·')).toEqual({ baslik: 'Bediüzzaman Said Nursî', kalan: ' · Hutbe-i Şâmiye' })
  })
  it('Arapça virgülü de ayırıcı sayar', () => {
    expect(kaynakBol('سورة طه، الآية 114', ',')).toEqual({ baslik: 'سورة طه', kalan: '، الآية 114' })
  })
  it('ayırıcı yoksa tamamı başlık olur', () => {
    expect(kaynakBol('Muvatta', ',')).toEqual({ baslik: 'Muvatta', kalan: '' })
  })
})
