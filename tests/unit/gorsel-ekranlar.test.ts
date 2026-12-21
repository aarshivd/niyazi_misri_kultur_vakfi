import { describe, expect, it } from 'vitest'
import { EKRANLAR } from '../visual/ekranlar'
import { argumanlariAyristir, ekranSec, guvenliAd, uygulamaGerekliMi } from '../visual/secim'

const adlar = (s: ReturnType<typeof ekranSec>) => s.map((c) => `${c.ekran.ad}/${c.genislik}`)

describe('görsel karşılaştırma · argümanlar', () => {
  it('ekran adlarını ve seçenekleri ayırır', () => {
    expect(
      argumanlariAyristir(['Programlar', 'Medreseler', '--telefon', '--kabuk', '--dev']),
    ).toEqual({
      oneler: ['Programlar', 'Medreseler'],
      genislik: 'telefon',
      kabuk: true,
      dev: true,
    })
    expect(argumanlariAyristir([])).toEqual({ oneler: [], kabuk: false, dev: false })
  })

  it('bilinmeyen seçenekte hata verir; ekran adındaki çift tire seçenek sayılmaz', () => {
    expect(() => argumanlariAyristir(['--yok'])).toThrow(/Bilinmeyen/)
    expect(argumanlariAyristir(['Programlar--liste-gorunumu']).oneler).toEqual([
      'Programlar--liste-gorunumu',
    ])
  })
})

describe('görsel karşılaştırma · ekran seçimi', () => {
  it('önek eşleşir: Programlar → liste görünümü, ders paneli ve panel-tam dahil', () => {
    const ad = adlar(ekranSec(argumanlariAyristir(['Programlar'])))
    expect(ad).toContain('Programlar/masaustu')
    expect(ad).toContain('Programlar/telefon')
    expect(ad).toContain('Programlar--liste-gorunumu/masaustu')
    expect(ad).toContain('Programlar-Ders-Paneli/telefon')
    expect(ad).toContain('Programlar-Ders-Paneli--panel-tam/masaustu')
    expect(ad.some((a) => a.startsWith('Vakfimiz'))).toBe(false)
  })

  it('genişlik seçeneği ve tanımlı genişlikler birlikte süzer', () => {
    expect(adlar(ekranSec(argumanlariAyristir(['Ana-Sayfa', '--masaustu'])))).toEqual([
      'Ana-Sayfa/masaustu',
      'Ana-Sayfa--dil-secici-acik/masaustu',
    ])
    expect(adlar(ekranSec(argumanlariAyristir(['Menu'])))).toEqual(['Menu/telefon'])
  })

  it('eşleşmeyen ad hata verir', () => {
    expect(() => ekranSec(argumanlariAyristir(['YokBoyleEkran']))).toThrow(/Eşleşen ekran yok/)
  })

  it('ad verilmezse yalnızca hazır ekranlar; --kabuk ile kabuk ekranları', () => {
    // Hazır bayrağı sayfa görevleri ilerledikçe açılır; testin sonucu o duruma bağlı olmasın diye kendi tablosunu kurar.
    const kapali = EKRANLAR.map((e) => ({ ...e, hazir: false }))
    const hazir = [{ ...kapali[0]!, hazir: true }, ...kapali.slice(1)]
    expect(adlar(ekranSec(argumanlariAyristir([]), hazir))).toEqual([
      'Ana-Sayfa/masaustu',
      'Ana-Sayfa/telefon',
    ])
    expect(adlar(ekranSec(argumanlariAyristir([]), kapali))).toEqual([])
    expect(adlar(ekranSec(argumanlariAyristir(['--kabuk']))).sort()).toEqual([
      'Ana-Sayfa/masaustu',
      'Ana-Sayfa/telefon',
      'Arapca-Ana-Sayfa/telefon',
      'Arapca-Menu/telefon',
      'Menu/telefon',
    ])
  })

  it('sunucu yalnızca hazır ekran veya --kabuk varken gerekir', () => {
    const secim = ekranSec(argumanlariAyristir(['Ana-Sayfa']))
    expect(uygulamaGerekliMi(secim, false)).toBe(EKRANLAR.find((e) => e.ad === 'Ana-Sayfa')!.hazir)
    expect(uygulamaGerekliMi(secim, true)).toBe(true)
  })
})

describe('görsel karşılaştırma · ekran tablosu', () => {
  it('docs/10 tablosundaki her tasarım ekranı tanımlı, adlar benzersiz', () => {
    const ad = EKRANLAR.map((e) => e.ad)
    expect(new Set(ad).size).toBe(ad.length)
    for (const beklenen of [
      'Ana-Sayfa',
      'Ana-Sayfa--dil-secici-acik',
      'Menu',
      'Arapca-Ana-Sayfa',
      'Arapca-Menu',
      'Vakfimiz',
      'Risale-i-Nur',
      'Risale-i-Nur--acik-durum',
      'Programlar',
      'Programlar--liste-gorunumu',
      'Programlar-Ders-Paneli',
      'Programlar-Ders-Paneli--panel-tam',
      'Medreseler',
      'Medreseler-Medrese-Paneli',
      'Medreseler-Medrese-Paneli--panel-tam',
      'Duyurular',
      'Duyuru-Ayrintisi',
      'Kayit-ve-Iletisim',
      'Kayit-ve-Iletisim--lise-darende',
    ]) {
      expect(ad, beklenen).toContain(beklenen)
    }
  })

  it('guvenliAd dosya adına uygun karakterler bırakır', () => {
    expect(guvenliAd('Medreseler-Medrese-Paneli--panel-tam')).toBe(
      'Medreseler-Medrese-Paneli--panel-tam',
    )
    expect(guvenliAd('a/b c')).toBe('a_b_c')
  })
})
