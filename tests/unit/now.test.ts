import { describe, expect, it } from 'vitest'
import { now } from '@/lib/now'

describe('now()', () => {
  it('SITE_NOW tanımlıysa her zaman o anı döner', () => {
    const an = now({ SITE_NOW: '2026-10-27T16:28:00+03:00' })
    expect(an.toISOString()).toBe('2026-10-27T13:28:00.000Z')
  })

  it('NODE_ENV production olsa da SITE_NOW geçerlidir', () => {
    const env = { SITE_NOW: '2026-10-27T16:28:00+03:00', NODE_ENV: 'production' }
    expect(now(env).getUTCHours()).toBe(13)
  })

  it('SITE_NOW yoksa ya da boşsa gerçek saati döner', () => {
    const once = Date.now()
    expect(now({}).getTime()).toBeGreaterThanOrEqual(once)
    expect(now({ SITE_NOW: '  ' }).getTime()).toBeGreaterThanOrEqual(once)
  })

  it('geçersiz SITE_NOW hata fırlatır', () => {
    expect(() => now({ SITE_NOW: 'dün' })).toThrow(/SITE_NOW/)
  })
})
