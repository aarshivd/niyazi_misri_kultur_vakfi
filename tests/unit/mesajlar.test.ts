import { describe, expect, it } from 'vitest'
import { derinBirlestir, mesajBul, mesajYedegi, mesajlariBirlestir } from '@/lib/mesajlar'

const TR = { nav: { home: 'Ana Sayfa', about: 'Vakfımız' }, brand: { line1: 'NİYAZİ MISRİ' } }

describe('derinBirlestir', () => {
  it('iç içe nesneleri birleştirir, metinlerde sağdaki kazanır', () => {
    expect(derinBirlestir(TR, { nav: { home: 'Home' } })).toEqual({
      nav: { home: 'Home', about: 'Vakfımız' },
      brand: { line1: 'NİYAZİ MISRİ' },
    })
  })

  it('girdileri değiştirmez', () => {
    const kopya = structuredClone(TR)
    derinBirlestir(TR, { nav: { home: 'Home' } })
    expect(TR).toEqual(kopya)
  })
})

describe('mesajlariBirlestir', () => {
  it('eksik anahtar Türkçeye düşer', () => {
    const sonuc = mesajlariBirlestir({ trVarsayilan: TR, dilVarsayilan: { nav: { home: 'Home' } } })
    expect(mesajBul(sonuc, 'nav.home')).toBe('Home')
    expect(mesajBul(sonuc, 'nav.about')).toBe('Vakfımız')
  })

  it('sıra: trÖntanımlı ← trDeğişiklik ← LÖntanımlı ← LDeğişiklik', () => {
    const katman = (deger: string) => ({ nav: { home: deger } })
    const sadeceTr = mesajlariBirlestir({ trVarsayilan: katman('tr-varsayilan'), trDegisiklik: katman('tr-degisiklik') })
    expect(mesajBul(sadeceTr, 'nav.home')).toBe('tr-degisiklik')

    const dilli = mesajlariBirlestir({
      trVarsayilan: katman('tr-varsayilan'),
      trDegisiklik: katman('tr-degisiklik'),
      dilVarsayilan: katman('dil-varsayilan'),
    })
    expect(mesajBul(dilli, 'nav.home')).toBe('dil-varsayilan')

    const hepsi = mesajlariBirlestir({
      trVarsayilan: katman('tr-varsayilan'),
      trDegisiklik: katman('tr-degisiklik'),
      dilVarsayilan: katman('dil-varsayilan'),
      dilDegisiklik: katman('dil-degisiklik'),
    })
    expect(mesajBul(hepsi, 'nav.home')).toBe('dil-degisiklik')
  })

  it('dilde öntanımlısı olmayan anahtarda Türkçe değişiklik geçerli olur', () => {
    const sonuc = mesajlariBirlestir({
      trVarsayilan: TR,
      trDegisiklik: { nav: { about: 'Hakkımızda' } },
      dilVarsayilan: { nav: { home: 'Home' } },
    })
    expect(mesajBul(sonuc, 'nav.about')).toBe('Hakkımızda')
  })
})

describe('mesajBul ve mesajYedegi', () => {
  it('olmayan veya metin olmayan yol undefined', () => {
    expect(mesajBul(TR, 'nav.yok')).toBeUndefined()
    expect(mesajBul(TR, 'nav')).toBeUndefined()
    expect(mesajBul(TR, 'yok.yok.yok')).toBeUndefined()
  })

  it('yedek ham anahtar adı değil Türkçe metin, o da yoksa boş metin döndürür', () => {
    expect(mesajYedegi(TR, 'nav.home')).toBe('Ana Sayfa')
    expect(mesajYedegi(TR, 'nav.yok')).toBe('')
  })
})
