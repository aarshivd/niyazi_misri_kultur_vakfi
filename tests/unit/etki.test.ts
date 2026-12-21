import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { dilliAdresler, etkilenenAdresler, type EtkiHedefi } from '@/lib/etki'

describe('etkilenenAdresler (docs/06 → Yenileme tablosu)', () => {
  it('duyuru: ana sayfa, liste, ayrıntı (eski slug dahil) ve liste bloklu sayfalar', () => {
    const e = etkilenenAdresler('announcements', {
      slug: 'yeni-ad',
      eskiSlugler: ['eski-ad'],
      duyuruListeSayfalari: ['yaz-okulu'],
    })
    expect(e.tum).toBe(false)
    expect(e.yollar).toEqual(['/', '/duyurular', '/duyurular/yeni-ad', '/duyurular/eski-ad', '/yaz-okulu'])
  })

  it('duyuru: her duyurunun "Diğer duyurular" bölümü bayatlayacağı için bütün yayındaki duyuru ayrıntıları da yenilenir', () => {
    const e = etkilenenAdresler('announcements', { slug: 'b', tumDuyurular: ['a', 'b', 'c'] })
    expect(e.yollar).toEqual(['/', '/duyurular', '/duyurular/b', '/duyurular/a', '/duyurular/c'])
  })

  it('ders ve takvim notu aynı adresleri yeniler', () => {
    const beklenen = ['/', '/programlar', '/medreseler', '/duyurular', '/dersler-sayfasi']
    for (const hedef of ['lessons', 'calendar-notes'] as const) {
      expect(etkilenenAdresler(hedef, { dersListeSayfalari: ['dersler-sayfasi'] }).yollar).toEqual(beklenen)
    }
  })

  it('medrese, eser, söz, kurul, vakfımız, risale', () => {
    expect(etkilenenAdresler('madrasas').yollar).toEqual(['/', '/medreseler', '/programlar', '/duyurular', '/kayit-ve-iletisim'])
    // Ders listesi bloğu taşıyan sayfalar: ders kartı medrese adını ve fotoğrafını gösterir.
    expect(etkilenenAdresler('madrasas', { dersListeSayfalari: ['yaz-okulu'] }).yollar).toEqual([
      '/',
      '/medreseler',
      '/programlar',
      '/duyurular',
      '/kayit-ve-iletisim',
      '/yaz-okulu',
    ])
    expect(etkilenenAdresler('works').yollar).toEqual(['/', '/risale-i-nur'])
    expect(etkilenenAdresler('daily-quotes').yollar).toEqual(['/'])
    expect(etkilenenAdresler('board-members').yollar).toEqual(['/vakfimiz'])
    expect(etkilenenAdresler('about-page').yollar).toEqual(['/vakfimiz', '/'])
    expect(etkilenenAdresler('risale-page').yollar).toEqual(['/risale-i-nur'])
  })

  it('kayıt programı ve iletişim noktası: kayıt sayfası ve ilgili duyurular', () => {
    for (const hedef of ['registration-programs', 'contact-points'] as const) {
      expect(etkilenenAdresler(hedef, { ilgiliDuyurular: ['kayit-duyurusu'] }).yollar).toEqual([
        '/',
        '/kayit-ve-iletisim',
        '/duyurular/kayit-duyurusu',
      ])
    }
  })

  it('sayfalar: kendi adresi (eski slug dahil); alt bilgi başlığı değişirse hepsi', () => {
    expect(etkilenenAdresler('pages', { slug: 'yeni', eskiSlugler: ['eski'] }).yollar).toEqual(['/yeni', '/eski'])
    expect(etkilenenAdresler('pages', { slug: 'yeni', altBilgidekiSayfaDegisti: true })).toEqual({ yollar: [], tum: true })
  })

  it('site geneli kayıtlar bütün sayfaları yeniler; sistem kayıtları yenilemez', () => {
    for (const hedef of ['site-settings', 'admin-settings', 'appearance', 'ui-texts', 'media'] as const) {
      expect(etkilenenAdresler(hedef).tum, hedef).toBe(true)
    }
    for (const hedef of ['users', 'audit-logs', 'site-checks', 'system-status', 'prayer-times', 'push-subscriptions'] as const) {
      expect(etkilenenAdresler(hedef), hedef).toEqual({ yollar: [], tum: false })
    }
  })

  it('dilliAdresler beş dilin adreslerini üretir', () => {
    expect(dilliAdresler(['/', '/duyurular'])).toEqual([
      '/tr',
      '/tr/duyurular',
      '/en',
      '/en/duyurular',
      '/ar',
      '/ar/duyurular',
      '/ku',
      '/ku/duyurular',
      '/zza',
      '/zza/duyurular',
    ])
  })
})

describe('etki.ts ↔ docs/06 yenileme tablosu', () => {
  it('tablodaki her koleksiyon etki.ts\'te işlenir', () => {
    const belge = readFileSync('docs/06-veri-modeli.md', 'utf8')
    const bolum = belge.slice(belge.indexOf('## Yenileme tablosu'))
    const satirlar = bolum.split('\n').filter((s) => s.startsWith('| ') && !s.startsWith('| Değişen') && !s.startsWith('|---'))
    const adlar = new Set<string>()
    for (const satir of satirlar) {
      const sol = satir.split('|')[1] ?? ''
      for (const ad of sol.split(',')) adlar.add(ad.trim())
    }
    expect(adlar.size).toBeGreaterThanOrEqual(15)
    for (const ad of adlar) {
      expect(() => etkilenenAdresler(ad as EtkiHedefi), ad).not.toThrow()
      expect(etkilenenAdresler(ad as EtkiHedefi), ad).toBeDefined()
    }
  })

  it('tablo satırları: yok yazan satırlar yenilemez, diğerleri bir şey yeniler', () => {
    const belge = readFileSync('docs/06-veri-modeli.md', 'utf8')
    const bolum = belge.slice(belge.indexOf('## Yenileme tablosu'))
    const satirlar = bolum.split('\n').filter((s) => s.startsWith('| ') && !s.startsWith('| Değişen') && !s.startsWith('|---'))
    for (const satir of satirlar) {
      const [, sol = '', sag = ''] = satir.split('|')
      for (const ad of sol.split(',').map((s) => s.trim())) {
        const e = etkilenenAdresler(ad as EtkiHedefi, { slug: 'x' })
        const yok = sag.trim() === 'yok'
        expect(e.tum || e.yollar.length > 0, ad).toBe(!yok)
      }
    }
  })
})
