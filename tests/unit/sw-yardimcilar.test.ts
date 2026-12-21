import { describe, expect, it } from 'vitest'
import {
  bildirimVerisiniOku,
  cssStatikAdresleri,
  hedefAdresi,
  onbellegeAlinabilirMi,
  sayfaIstegiMi,
  statikAdresleri,
  yasakliYol,
} from '@/lib/sw/yardimcilar'

describe('yasakliYol', () => {
  it('/admin, /api/ ve /serwist/ altı servis çalışanına girmez', () => {
    for (const yol of ['/admin', '/admin/collections/x', '/api/vakitler', '/api/media/file/a.jpg', '/serwist/sw.js']) expect(yasakliYol(yol)).toBe(true)
  })

  it('benzer adlı sayfalar yasaklı değildir', () => {
    for (const yol of ['/tr', '/tr/admin', '/administrator', '/apiary', '/tr/programlar']) expect(yasakliYol(yol)).toBe(false)
  })
})

describe('onbellegeAlinabilirMi', () => {
  it('yalnızca 200 ve gizli olmayan yanıt', () => {
    expect(onbellegeAlinabilirMi(200, 's-maxage=31536000, stale-while-revalidate')).toBe(true)
    expect(onbellegeAlinabilirMi(200, null)).toBe(true)
    expect(onbellegeAlinabilirMi(200, 'public, max-age=60')).toBe(true)
  })

  it('taslak önizleme (private, no-store) önbelleğe girmez', () => {
    expect(onbellegeAlinabilirMi(200, 'private, no-cache, no-store, max-age=0, must-revalidate')).toBe(false)
    expect(onbellegeAlinabilirMi(200, 'no-store')).toBe(false)
    expect(onbellegeAlinabilirMi(200, 'private')).toBe(false)
    expect(onbellegeAlinabilirMi(200, 'max-age=0, No-Store')).toBe(false)
  })

  it('200 dışı durumlar girmez', () => {
    for (const durum of [0, 204, 301, 304, 404, 500]) expect(onbellegeAlinabilirMi(durum, 's-maxage=60')).toBe(false)
  })
})

describe('sayfaIstegiMi', () => {
  const ist = (ek: Partial<Parameters<typeof sayfaIstegiMi>[0]>) => sayfaIstegiMi({ kip: 'cors', hedef: '', rscBasligi: false, yol: '/tr/programlar', ...ek })

  it('gezinme isteği sayfadır', () => {
    expect(ist({ kip: 'navigate', hedef: 'document' })).toBe(true)
  })

  it('SerwistProvider’ın CACHE_URLS isteği (cors, hedef boş, RSC yok) sayfadır', () => {
    expect(ist({})).toBe(true)
    expect(ist({ yol: '/tr/duyurular/yaz-okulu' })).toBe(true)
  })

  it('Next RSC/ön yükleme istekleri sayfa değildir', () => {
    expect(ist({ rscBasligi: true })).toBe(false)
  })

  it('yasaklı yollar ve dosyalar sayfa değildir; yasaklı yolda gezinme bile', () => {
    expect(ist({ yol: '/api/vakitler' })).toBe(false)
    expect(ist({ yol: '/admin', kip: 'navigate', hedef: 'document' })).toBe(false)
    expect(ist({ yol: '/_next/static/chunks/a.js' })).toBe(false)
    expect(ist({ yol: '/simge/logo' })).toBe(true)
    expect(ist({ yol: '/manifest.webmanifest' })).toBe(false)
    expect(ist({ yol: '/icons.svg' })).toBe(false)
  })

  it('görsel, yazı tipi vb. hedefli istekler sayfa değildir', () => {
    expect(ist({ hedef: 'image' })).toBe(false)
    expect(ist({ hedef: 'script' })).toBe(false)
  })
})

describe('bildirimVerisiniOku', () => {
  it('geçerli gövdeyi alır, alanları sınırlar', () => {
    expect(bildirimVerisiniOku({ title: ' Başlık ', body: 'Özet', url: '/tr/duyurular/a', lang: 'ar' })).toEqual({ title: 'Başlık', body: 'Özet', url: '/tr/duyurular/a', lang: 'ar' })
    const uzun = bildirimVerisiniOku({ title: 'a'.repeat(500), body: 'b'.repeat(900), url: '/x', lang: 'tr' })
    expect(uzun?.title).toHaveLength(200)
    expect(uzun?.body).toHaveLength(400)
  })

  it('eksik veya geçersiz alanlarda yedek: gövde boş, adres /, dil tr', () => {
    expect(bildirimVerisiniOku({ title: 'x' })).toEqual({ title: 'x', body: '', url: '/', lang: 'tr' })
    expect(bildirimVerisiniOku({ title: 'x', lang: 'de', url: 5, body: 7 })).toEqual({ title: 'x', body: '', url: '/', lang: 'tr' })
  })

  it('başlıksız veya nesne olmayan gövde bildirim üretmez', () => {
    for (const ham of [null, undefined, 'metin', 5, [], {}, { title: '' }, { title: '   ' }, { title: 5 }]) expect(bildirimVerisiniOku(ham)).toBeNull()
  })
})

describe('hedefAdresi', () => {
  const kaynak = 'https://niyazi.example'

  it('aynı kökenli yolu korur (sorgu ve çapa dahil)', () => {
    expect(hedefAdresi('/tr/duyurular/a', kaynak)).toBe('/tr/duyurular/a')
    expect(hedefAdresi('/tr/programlar?ders=a#x', kaynak)).toBe('/tr/programlar?ders=a#x')
  })

  it('dış adres, protokol göreli adres, ters eğik çizgi ve geçersiz değerler ana sayfaya düşer', () => {
    for (const ham of ['https://kotu.example/x', '//kotu.example/x', '/\\kotu.example', 'javascript:alert(1)', 'tr/a', '', null, undefined, 5]) expect(hedefAdresi(ham, kaynak)).toBe('/')
  })
})

describe('statikAdresleri / cssStatikAdresleri', () => {
  it('HTML’deki /_next/static/ dosyalarını tekrarsız toplar; sorgu ve dış adresleri atlar', () => {
    const html = `<link rel="stylesheet" href="/_next/static/chunks/a.css" data-precedence="next"/>
      <script src="/_next/static/chunks/b.js" async></script><link rel="preload" href="/_next/static/chunks/a.css" as="style"/>
      <script src="https://cdn.example/_next/static/x.js"></script><img src="/varsayilan/amblem.svg"/>`
    expect(statikAdresleri(html)).toEqual(['/_next/static/chunks/a.css', '/_next/static/chunks/b.js'])
  })

  it('CSS içindeki url() başvurularını CSS adresine göre çözer; yalnızca /_next/static/ altındakileri alır', () => {
    const css = `@font-face{src:url(../media/inter.woff2) format("woff2")} .a{background:url('/_next/static/media/x.svg')} .b{background:url(data:image/png;base64,AAA)} .c{background:url(https://kotu.example/a.png)} .d{background:url(/varsayilan/a.webp)}`
    expect(cssStatikAdresleri(css, '/_next/static/chunks/a.css').sort()).toEqual(['/_next/static/media/inter.woff2', '/_next/static/media/x.svg'])
  })
})
