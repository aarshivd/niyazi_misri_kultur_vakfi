import { beforeAll, describe, expect, it } from 'vitest'

// Bütünleşik test: ayrı test veritabanına (DATABASE_URI_TEST) karşı çalışır, geliştirme veritabanına dokunmaz.
describe('GET /api/saglik', () => {
  beforeAll(() => {
    const test = process.env.DATABASE_URI_TEST
    if (!test) throw new Error('DATABASE_URI_TEST tanımlı değil (.env.example\'a bakın).')
    process.env.DATABASE_URI = test
    process.env.APP_ENV = 'development'
    process.env.PAYLOAD_SECRET ||= 'test-gizli-anahtar-test-gizli-anahtar'
  })

  it('veritabanı çalışırken { ok: true } döner', async () => {
    const { GET } = await import('@/app/api/saglik/route')
    const yanit = await GET()
    expect(yanit.status).toBe(200)
    expect(await yanit.json()).toEqual({ ok: true })
  })
})
