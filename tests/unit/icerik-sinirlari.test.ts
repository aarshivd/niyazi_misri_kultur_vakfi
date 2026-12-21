import { describe, expect, it } from 'vitest'
import {
  aciklama,
  arayuzMetniSiniri,
  DIZI_SINIRLARI,
  GORSEL_KURALLARI,
  gorselAciklamasi,
  gorselDegerlendir,
  METIN_SINIRLARI,
  SAYI_SINIRLARI,
} from '@/lib/icerik-sinirlari'

describe('icerik-sinirlari', () => {
  it('her metin sınırında önerilen ≤ en fazla ve açıklama sayıları yazar', () => {
    for (const [yol, s] of Object.entries(METIN_SINIRLARI)) {
      expect(s.onerilen, yol).toBeLessThanOrEqual(s.enFazla)
      expect(s.nerede.endsWith('.'), yol).toBe(false)
      const metin = aciklama(yol as keyof typeof METIN_SINIRLARI)
      expect(metin).toContain(`Önerilen ${s.onerilen}`)
      expect(metin).toContain(`en fazla ${s.enFazla} karakter`)
    }
  })

  it('örnek açıklama docs/12 ile aynı', () => {
    expect(aciklama('announcements.excerpt')).toBe(
      'Duyuru kartında ve bildirimde görünür. Önerilen 160, en fazla 220 karakter.',
    )
  })

  it('dizi sınırları tutarlı ve açıklama sayıyı yazar', () => {
    for (const [yol, s] of Object.entries(DIZI_SINIRLARI)) {
      expect(s.enAz, yol).toBeLessThanOrEqual(s.enFazla)
    }
    expect(aciklama('about-page.principles')).toContain('Tam 4 ilke')
    expect(aciklama('about-page.services')).toContain('En az 3, en fazla 6 hizmet')
    expect(aciklama('lessons.exceptions')).toContain('En fazla 30 istisna')
  })

  it('docs/12 tablosundaki örnek değerler', () => {
    expect(METIN_SINIRLARI['announcements.title']).toMatchObject({ onerilen: 70, enFazla: 90 })
    expect(METIN_SINIRLARI['madrasas.about']).toMatchObject({ onerilen: 400, enFazla: 800 })
    expect(METIN_SINIRLARI['seo.title']).toMatchObject({ onerilen: 60, enFazla: 70 })
    expect(DIZI_SINIRLARI['madrasas.photos']).toMatchObject({ enAz: 1, enFazla: 8 })
    expect(DIZI_SINIRLARI['site-settings.faq']).toMatchObject({ enFazla: 15 })
    expect(SAYI_SINIRLARI['appearance.hero.overlay']).toMatchObject({ enAz: 40, enFazla: 80, adim: 5, onerilen: 60 })
  })

  it('arayüz metni formülü: önerilen ⌈1,2V⌉, en fazla max(⌈1,4V⌉, V+6)', () => {
    expect(arayuzMetniSiniri(10)).toEqual({ onerilen: 12, enFazla: 16 })
    expect(arayuzMetniSiniri(100)).toEqual({ onerilen: 120, enFazla: 140 })
    expect(arayuzMetniSiniri(3)).toEqual({ onerilen: 4, enFazla: 9 })
  })

  it('görsel değerlendirme: engel, uyarı, tamam', () => {
    expect(gorselDegerlendir('kart', { genislik: 700, yukseklik: 500 })).toBe('engel')
    expect(gorselDegerlendir('kart', { genislik: 900, yukseklik: 600 })).toBe('uyari')
    expect(gorselDegerlendir('kart', { genislik: 1200, yukseklik: 900 })).toBe('tamam')
    expect(gorselDegerlendir('anaGosterim', { genislik: 1500, yukseklik: 800 })).toBe('engel')
    expect(gorselDegerlendir('uygulamaSimgesi', { genislik: 512, yukseklik: 500 })).toBe('engel')
    expect(gorselDegerlendir('uygulamaSimgesi', { genislik: 512, yukseklik: 512 })).toBe('tamam')
    expect(gorselDegerlendir('logo', { genislik: 400, yukseklik: 300 })).toBe('engel')
    expect(gorselDegerlendir('logo', { genislik: 10, yukseklik: 10, svg: true })).toBe('tamam')
    expect(gorselDegerlendir('paylasimGorseli', { genislik: 1200, yukseklik: 630 })).toBe('tamam')
    // 1,91:1'den %3'ten fazla sapma → kırpılacak uyarısı
    expect(gorselDegerlendir('paylasimGorseli', { genislik: 1200, yukseklik: 800 })).toBe('uyari')
  })

  it('görsel açıklaması ölçüleri yazar', () => {
    expect(gorselAciklamasi('kart')).toContain('1200 × 900')
    expect(gorselAciklamasi('kart')).toContain('en az 800 genişlik')
    expect(gorselAciklamasi('uygulamaSimgesi')).toContain('512 × 512 kare')
    expect(Object.keys(GORSEL_KURALLARI)).toHaveLength(8)
  })
})
