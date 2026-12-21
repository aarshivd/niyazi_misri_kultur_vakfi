import { expect, test } from '@playwright/test'

// Güvenlik (docs/02 → "Güvenlik"): gerçek (üretim derlemeli) sunucuya karşı yetki ve hız sınırı davranışı. Başlıklar "guvenlik" ile başlar.
// Test ortamında (`APP_ENV=development`) hız sınırı istemciyi `x-forwarded-for`'dan ayırır; her test kendi sahte adresini kullanır, öteki testlerin sayacına dokunmaz.
const YONLENDIRME_YOK = { maxRedirects: 0 } as const
const ADRES = (son: number) => ({ 'x-forwarded-for': `203.0.113.${son}` })

test.describe('guvenlik', () => {
  test.beforeEach(({}, testInfo) => {
    test.skip(testInfo.project.name !== 'masaustu', 'sunucu davranışı; tarayıcıdan bağımsız, bir kez yeter')
  })

  test('guvenlik: /api/cron/* anahtarsız, yanlış anahtarla ve GET ile reddedilir; gövde sızdırmaz', async ({ request }) => {
    for (const is of ['yenile', 'namaz-vakitleri', 'site-denetimi', 'olmayan-is']) {
      const anahtarsiz = await request.post(`/api/cron/${is}`, YONLENDIRME_YOK)
      expect(anahtarsiz.status(), `${is} anahtarsız`).toBe(401)
      expect(await anahtarsiz.json()).toEqual({ ok: false })
      const yanlis = await request.post(`/api/cron/${is}`, { ...YONLENDIRME_YOK, headers: { Authorization: 'Bearer yanlis-anahtar' } })
      expect(yanlis.status(), `${is} yanlış anahtar`).toBe(401)
      const bicimsiz = await request.post(`/api/cron/${is}`, { ...YONLENDIRME_YOK, headers: { Authorization: 'Basic abc' } })
      expect(bicimsiz.status(), `${is} Basic`).toBe(401)
      expect(anahtarsiz.headers()['cache-control']).toContain('no-store')
    }
    // GET yöntemi tanımlı değil.
    expect((await request.get('/api/cron/yenile', YONLENDIRME_YOK)).status()).toBe(405)
  })

  test('guvenlik: /api/onizleme ve /api/panel/* girişsiz 401/403, taslak çerezi vermez', async ({ request }) => {
    const onizleme = await request.get('/api/onizleme?yol=%2Ftr', YONLENDIRME_YOK)
    expect(onizleme.status()).toBe(401)
    expect(onizleme.headers()['set-cookie'] ?? '').not.toContain('__prerender_bypass')
    // Açık yönlendirme yok: dış adres girişsiz yine 401 (oturum kontrolü yol kontrolünden önce).
    expect((await request.get('/api/onizleme?yol=https%3A%2F%2Fevil.example', YONLENDIRME_YOK)).status()).toBe(401)
    for (const yol of ['/api/panel/yayin-ozeti?koleksiyon=announcements&id=1', '/api/panel/yayin-ozeti', '/api/panel/olmayan']) {
      expect([401, 403, 404], yol).toContain((await request.get(yol, YONLENDIRME_YOK)).status())
      expect((await request.get(yol, YONLENDIRME_YOK)).status(), yol).not.toBe(200)
    }
  })

  test('guvenlik: ziyaretçi korumalı koleksiyonları REST ile okuyamaz', async ({ request }) => {
    for (const koleksiyon of ['users', 'madrasas', 'contact-points', 'ui-texts', 'audit-logs', 'payload-jobs']) {
      const yanit = await request.get(`/api/${koleksiyon}`, YONLENDIRME_YOK)
      expect([401, 403], koleksiyon).toContain(yanit.status())
    }
  })

  test('guvenlik: /api/ara sınırı aşılınca 429 ve Retry-After döner; başka istemci etkilenmez', async ({ request }) => {
    const sorgu = '/api/ara?q=kuran&dil=tr'
    let ilk429 = 0
    for (let i = 1; i <= 35; i++) {
      const yanit = await request.get(sorgu, { headers: ADRES(10), ...YONLENDIRME_YOK })
      if (yanit.status() === 429) {
        ilk429 = i
        expect(Number(yanit.headers()['retry-after'])).toBeGreaterThan(0)
        expect(yanit.headers()['cache-control']).toContain('no-store')
        break
      }
      expect(yanit.status()).toBe(200)
    }
    // docs/02: /api/ara IP başına dakikada 30 → 31. istek reddedilir.
    expect(ilk429).toBe(31)
    expect((await request.get(sorgu, { headers: ADRES(11), ...YONLENDIRME_YOK })).status()).toBe(200)
  })

  test('guvenlik: üretim başlıkları — kök yanıtta HSTS, nosniff, Referrer-Policy, Permissions-Policy ve CSP var; panelde CSP yok', async ({ request }) => {
    const sayfa = (await request.get('/tr', YONLENDIRME_YOK)).headers()
    const panel = (await request.get('/admin/login', YONLENDIRME_YOK)).headers()
    for (const baslik of [sayfa, panel]) {
      expect(baslik['strict-transport-security']).toMatch(/max-age=\d+/)
      expect(baslik['x-content-type-options']).toBe('nosniff')
      expect(baslik['referrer-policy']).toBe('strict-origin-when-cross-origin')
      expect(baslik['permissions-policy']).toBe('geolocation=(self), camera=(), microphone=()')
    }
    expect(sayfa['content-security-policy']).toContain("frame-ancestors 'self'")
    expect(panel['content-security-policy']).toBeUndefined()
  })
})
