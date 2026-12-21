import { describe, expect, it } from 'vitest'
import { dilOznitelikleri, icAdres } from '@/lib/yerel-gosterim'

// Türkçeye düşen metin lang="tr" ile işaretlenir; Arapça sayfada ayrıca dir="ltr" (docs/07).
describe('dilOznitelikleri', () => {
  it('metnin dili sayfa diliyle aynıysa işaret eklenmez', () => {
    expect(dilOznitelikleri({ lang: 'tr' }, 'tr')).toEqual({})
    expect(dilOznitelikleri({ lang: 'en' }, 'en')).toEqual({})
    expect(dilOznitelikleri({ lang: 'ar' }, 'ar')).toEqual({})
  })

  it('Türkçeye düşen metin lang="tr" alır', () => {
    for (const dil of ['en', 'ku', 'zza'] as const) {
      expect(dilOznitelikleri({ lang: 'tr' }, dil)).toEqual({ lang: 'tr' })
    }
  })

  it('Arapça sayfada Türkçeye düşen metin lang="tr" ve dir="ltr" alır', () => {
    expect(dilOznitelikleri({ lang: 'tr' }, 'ar')).toEqual({ lang: 'tr', dir: 'ltr' })
  })

  it('yalnızca Arapça sayfada dir eklenir', () => {
    expect(dilOznitelikleri({ lang: 'tr' }, 'en')).not.toHaveProperty('dir')
  })
})

describe('icAdres', () => {
  it('geçerli iç adresi olduğu gibi döndürür (sorgu ve çapa dahil)', () => {
    expect(icAdres('/programlar')).toBe('/programlar')
    expect(icAdres('/kayit-ve-iletisim?program=kuran#kayit')).toBe('/kayit-ve-iletisim?program=kuran#kayit')
    expect(icAdres('/programlar?donem=donemlik')).toBe('/programlar?donem=donemlik')
    expect(icAdres('/duyurular?kategori=etkinlik')).toBe('/duyurular?kategori=etkinlik')
  })

  it('dış adres, şemalı adres ve // ile başlayan adres null döner', () => {
    for (const a of ['https://ornek.com', 'http://ornek.com', 'javascript:alert(1)', 'mailto:a@b.co', '//ornek.com', 'programlar']) {
      expect(icAdres(a), a).toBeNull()
    }
  })

  it('boşluklu ve geçersiz karakterli adres null döner', () => {
    expect(icAdres('/ders programı')).toBeNull()
    expect(icAdres(' /programlar')).toBeNull()
    expect(icAdres('/programlar ')).toBeNull()
    expect(icAdres('/çok-güzel')).toBeNull()
  })

  it('dizge olmayan veya boş girdi null döner', () => {
    for (const g of [null, undefined, 42, {}, [], '']) expect(icAdres(g), String(g)).toBeNull()
  })
})
