import { describe, expect, it } from 'vitest'
import { panelIpucuBasliklari, PANEL_KAYNAGI } from '@/lib/payload-basliklari'

describe('panelIpucuBasliklari', () => {
  const payload = {
    source: '/:path*',
    headers: [
      { key: 'Accept-CH', value: 'Sec-CH-Prefers-Color-Scheme' },
      { key: 'Vary', value: 'Sec-CH-Prefers-Color-Scheme' },
      { key: 'Critical-CH', value: 'Sec-CH-Prefers-Color-Scheme' },
      { key: 'X-Powered-By', value: 'Next.js, Payload' },
    ],
  }

  it('istemci ipucu başlıkları yalnızca /admin kuralına gider; X-Powered-By genel kalır', () => {
    const sonuc = panelIpucuBasliklari([payload])
    expect(sonuc).toEqual([
      { source: '/:path*', headers: [{ key: 'X-Powered-By', value: 'Next.js, Payload' }] },
      {
        source: PANEL_KAYNAGI,
        headers: [
          { key: 'Accept-CH', value: 'Sec-CH-Prefers-Color-Scheme' },
          { key: 'Vary', value: 'Sec-CH-Prefers-Color-Scheme' },
          { key: 'Critical-CH', value: 'Sec-CH-Prefers-Color-Scheme' },
        ],
      },
    ])
  })

  it('başka kurallara (CSP, güvenlik başlıkları) dokunmaz; ipucu taşımayan genel kural aynen kalır', () => {
    const csp = { source: '/((?!api).*)', headers: [{ key: 'Content-Security-Policy', value: "default-src 'self'" }] }
    const genel = { source: '/:path*', headers: [{ key: 'X-Content-Type-Options', value: 'nosniff' }] }
    expect(panelIpucuBasliklari([csp, genel])).toEqual([csp, genel])
  })

  it('yalnızca ipucu taşıyan genel kural tamamen panele taşınır', () => {
    const sonuc = panelIpucuBasliklari([{ source: '/:path*', headers: [{ key: 'Critical-CH', value: 'x' }] }])
    expect(sonuc).toEqual([{ source: PANEL_KAYNAGI, headers: [{ key: 'Critical-CH', value: 'x' }] }])
  })
})
