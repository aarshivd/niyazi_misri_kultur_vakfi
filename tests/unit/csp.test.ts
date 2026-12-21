import { describe, expect, it } from 'vitest'
import { CSP_KAYNAGI, GUVENLIK_BASLIKLARI, GUVENLIK_KAYNAGI, SITE_CSP } from '@/lib/csp'

// Next kaynak deseni (path-to-regexp) ile aynı sonucu veren, `proxy-kapsami.test.ts` kalıbında bir düzenli ifade; desen bilinçli olarak ikisinde de aynı biçimdedir.
const eslesir = (yol: string) => new RegExp(`^${CSP_KAYNAGI}$`).test(yol)

describe('site CSP', () => {
  it('docs/02 yönergelerinin hepsini taşır', () => {
    const yonergeler = SITE_CSP.split('; ')
    for (const beklenen of [
      "default-src 'self'",
      "script-src 'self' 'unsafe-inline'",
      "style-src 'self' 'unsafe-inline'",
      "img-src 'self' data: blob:",
      "font-src 'self'",
      "connect-src 'self'",
      'frame-src https://www.youtube-nocookie.com',
      "worker-src 'self'",
      "manifest-src 'self'",
      "object-src 'none'",
      "base-uri 'self'",
      "form-action 'self'",
      "frame-ancestors 'self'",
    ]) {
      expect(yonergeler, beklenen).toContain(beklenen)
    }
  })

  it('http sunucuyu bozacak yükseltme yönergesi ve R2 alanı yok; çerçeveleme yalnızca kendi alanından', () => {
    expect(SITE_CSP).not.toContain('upgrade-insecure-requests')
    expect(SITE_CSP).not.toMatch(/r2|cloudflarestorage/i)
    expect(SITE_CSP).not.toContain("frame-ancestors 'none'")
    expect(SITE_CSP).not.toMatch(/\*/)
  })

  it('güvenlik başlıkları docs/02 ile aynı ve her yola uygulanır', () => {
    const baslik = Object.fromEntries(GUVENLIK_BASLIKLARI.map((b) => [b.key, b.value]))
    expect(baslik['Strict-Transport-Security']).toMatch(/^max-age=\d{7,}$/)
    expect(baslik['X-Content-Type-Options']).toBe('nosniff')
    expect(baslik['Referrer-Policy']).toBe('strict-origin-when-cross-origin')
    expect(baslik['Permissions-Policy']).toBe('geolocation=(self), camera=(), microphone=()')
    expect(GUVENLIK_KAYNAGI).toBe('/:path*')
  })

  it('site sayfalarına uygulanır; panel, API, simge, Next ve uzantılı dosyalara uygulanmaz', () => {
    for (const yol of ['/', '/tr', '/tr/vakfimiz', '/ar/duyurular/bir-duyuru', '/kvkk', '/adminler', '/apiler/x', '/tr/medreseler']) {
      expect(eslesir(yol), yol).toBe(true)
    }
    for (const yol of ['/admin', '/admin/collections/pages', '/api/saglik', '/api/onizleme', '/simge/logo', '/_next/static/a.js', '/serwist/sw.js', '/manifest.webmanifest', '/robots.txt']) {
      expect(eslesir(yol), yol).toBe(false)
    }
  })
})
