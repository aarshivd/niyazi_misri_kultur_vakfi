import { describe, expect, it } from 'vitest'
import { config } from '@/proxy'

// Proxy (dil yönlendirmesi) hangi adreslerde çalışır? Eşleştirici Next'te `^…$` olarak değerlendirilir.
const eslesir = (yol: string) => new RegExp(`^${config.matcher[0]}$`).test(yol)

describe('proxy eşleştiricisi', () => {
  it('dil öneksiz ve önekli sayfa adreslerinde çalışır (bilinmeyen adres dahil)', () => {
    for (const yol of ['/', '/medreseler', '/yok-boyle', '/tr', '/tr/vakfimiz', '/ar/duyurular/bir-duyuru']) {
      expect(eslesir(yol), yol).toBe(true)
    }
  })

  it('panel, API, Next, simge, çevrim dışı sayfası ve uzantılı dosyalarda çalışmaz', () => {
    for (const yol of ['/admin', '/admin/collections/pages', '/api/saglik', '/_next/static/a.js', '/simge/logo', '/~offline', '/robots.txt', '/sitemap.xml', '/manifest.webmanifest', '/media/a.webp']) {
      expect(eslesir(yol), yol).toBe(false)
    }
  })
})
