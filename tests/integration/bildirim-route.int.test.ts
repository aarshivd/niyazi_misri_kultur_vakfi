import { beforeAll, beforeEach, describe, expect, it } from 'vitest'
import { DELETE, POST } from '@/app/api/bildirim/route'
import { hizSiniriniSifirla } from '@/lib/rate-limit'
import { payloadAl, type Payload } from './yardimci'

// docs/08 → "Bildirim (Web Push)": POST/DELETE /api/bildirim. Route doğrudan çağrılır.
let payload: Payload

const ADRES = 'https://fcm.googleapis.com/fcm/send/abonelik-deneme-1'
const gecerli = (ek: Record<string, unknown> = {}) => ({ subscription: { endpoint: ADRES, keys: { p256dh: 'anahtar-p256dh', auth: 'anahtar-auth' } }, locale: 'en', ...ek })

const istek = (yontem: 'POST' | 'DELETE', govde: unknown, ek: Record<string, string> = {}) =>
  new Request('http://localhost:3000/api/bildirim', {
    method: yontem,
    headers: { 'Content-Type': 'application/json', ...ek },
    body: typeof govde === 'string' ? govde : JSON.stringify(govde),
  })

const abonelikler = async (endpoint = ADRES) =>
  (await payload.find({ collection: 'push-subscriptions', where: { endpoint: { equals: endpoint } }, pagination: false, depth: 0, overrideAccess: true })).docs as unknown as {
    id: number
    locale: string
    failures: number
    keys: { p256dh: string; auth: string }
  }[]

beforeAll(async () => {
  payload = await payloadAl()
})

beforeEach(async () => {
  hizSiniriniSifirla()
  await payload.delete({ collection: 'push-subscriptions', where: { id: { exists: true } }, overrideAccess: true })
})

describe('POST /api/bildirim', () => {
  it('geçerli aboneliği ekler; no-store ve noindex ile 204 döner', async () => {
    const yanit = await POST(istek('POST', gecerli()))
    expect(yanit.status).toBe(204)
    expect(yanit.headers.get('cache-control')).toBe('private, no-store')
    expect(yanit.headers.get('x-robots-tag')).toContain('noindex')
    const [kayit, ...fazla] = await abonelikler()
    expect(fazla).toHaveLength(0)
    expect(kayit).toMatchObject({ locale: 'en', failures: 0, keys: { p256dh: 'anahtar-p256dh', auth: 'anahtar-auth' } })
  })

  it('aynı adres tekrar gelirse yeni kayıt açmaz; dil ve anahtarı günceller, hata sayacını sıfırlar', async () => {
    await POST(istek('POST', gecerli()))
    await payload.update({ collection: 'push-subscriptions', where: { endpoint: { equals: ADRES } }, data: { failures: 3 }, overrideAccess: true })
    expect((await POST(istek('POST', gecerli({ locale: 'ar', subscription: { endpoint: ADRES, keys: { p256dh: 'yeni', auth: 'yeni-auth' } } })))).status).toBe(204)
    const kayitlar = await abonelikler()
    expect(kayitlar).toHaveLength(1)
    expect(kayitlar[0]).toMatchObject({ locale: 'ar', failures: 0, keys: { p256dh: 'yeni', auth: 'yeni-auth' } })
  })

  it.each([
    ['bozuk JSON', '{bozuk'],
    ['boş gövde', ''],
    ['anahtarsız abonelik', { subscription: { endpoint: ADRES }, locale: 'tr' }],
    ['geçersiz dil', gecerli({ locale: 'de' })],
    ['dil yok', { subscription: gecerli().subscription }],
    ['http adresi', gecerli({ subscription: { endpoint: 'http://fcm.googleapis.com/fcm/send/x', keys: { p256dh: 'a', auth: 'b' } } })],
    ['bilinmeyen push servisi', gecerli({ subscription: { endpoint: 'https://ornek.org/push/x', keys: { p256dh: 'a', auth: 'b' } } })],
    ['iç ağ adresi', gecerli({ subscription: { endpoint: 'https://127.0.0.1/push', keys: { p256dh: 'a', auth: 'b' } } })],
    ['alan adı taklidi', gecerli({ subscription: { endpoint: 'https://fcm.googleapis.com.saldirgan.example/x', keys: { p256dh: 'a', auth: 'b' } } })],
    ['kullanıcı bilgisiyle kandırma', gecerli({ subscription: { endpoint: 'https://fcm.googleapis.com@saldirgan.example/x', keys: { p256dh: 'a', auth: 'b' } } })],
    ['bağlantı noktalı adres', gecerli({ subscription: { endpoint: 'https://fcm.googleapis.com:8443/x', keys: { p256dh: 'a', auth: 'b' } } })],
  ])('%s → 400, kayıt açılmaz', async (_ad, govde) => {
    expect((await POST(istek('POST', govde))).status).toBe(400)
    expect(await payload.count({ collection: 'push-subscriptions', overrideAccess: true })).toMatchObject({ totalDocs: 0 })
  })

  it('bilinen push servisleri kabul edilir (Chrome, Firefox, Safari, Edge)', async () => {
    for (const endpoint of [
      'https://fcm.googleapis.com/fcm/send/a',
      'https://updates.push.services.mozilla.com/wpush/v2/a',
      'https://web.push.apple.com/a',
      'https://wns2-par02p.notify.windows.com/w/?token=a',
    ]) {
      expect((await POST(istek('POST', gecerli({ subscription: { endpoint, keys: { p256dh: 'a', auth: 'b' } } })))).status).toBe(204)
    }
  })

  it('çok büyük gövde → 413', async () => {
    const buyuk = JSON.stringify(gecerli({ ekstra: 'x'.repeat(5000) }))
    expect((await POST(istek('POST', buyuk))).status).toBe(413)
  })

  it('hız sınırı: dakikada 10 isteği aşınca 429 ve Retry-After', async () => {
    const baslik = { 'cf-connecting-ip': '203.0.113.7' }
    for (let i = 0; i < 10; i++) expect((await POST(istek('POST', gecerli(), baslik))).status).toBe(204)
    const yanit = await POST(istek('POST', gecerli(), baslik))
    expect(yanit.status).toBe(429)
    expect(Number(yanit.headers.get('retry-after'))).toBeGreaterThan(0)
  })
})

describe('DELETE /api/bildirim', () => {
  it('aboneliği siler; olmayan adres için de 204 döner', async () => {
    await POST(istek('POST', gecerli()))
    expect((await DELETE(istek('DELETE', { endpoint: ADRES }))).status).toBe(204)
    expect(await abonelikler()).toHaveLength(0)
    expect((await DELETE(istek('DELETE', { endpoint: ADRES }))).status).toBe(204)
  })

  it.each([
    ['adres yok', {}],
    ['adres sayı', { endpoint: 5 }],
    ['bozuk JSON', '{bozuk'],
  ])('%s → 400', async (_ad, govde) => {
    expect((await DELETE(istek('DELETE', govde))).status).toBe(400)
  })
})
