import { describe, expect, it } from 'vitest'
import { acilisDenetimi } from '@/lib/acilis-denetimi'
import { appEnv, siteUrl, vapidPublicKey, visualTest } from '@/lib/config'
import { register } from '@/instrumentation'

describe('config', () => {
  it('APP_ENV öntanımlı development, geçersiz değerde hata', () => {
    expect(appEnv({})).toBe('development')
    expect(appEnv({ APP_ENV: 'staging' })).toBe('staging')
    expect(() => appEnv({ APP_ENV: 'prod' })).toThrow(/APP_ENV/)
  })

  it('SITE_URL sondaki eğik çizgiyi atar, öntanımlı yerel adres', () => {
    expect(siteUrl({ SITE_URL: 'https://ornek.org.tr//' })).toBe('https://ornek.org.tr')
    expect(siteUrl({})).toBe('http://localhost:3000')
  })

  it('VAPID_PUBLIC_KEY boşsa boş metin', () => {
    expect(vapidPublicKey({})).toBe('')
    expect(vapidPublicKey({ VAPID_PUBLIC_KEY: 'abc' })).toBe('abc')
  })

  it('VISUAL_TEST yalnızca "1" iken açıktır', () => {
    expect(visualTest({ VISUAL_TEST: '1' })).toBe(true)
    expect(visualTest({ VISUAL_TEST: '0' })).toBe(false)
    expect(visualTest({})).toBe(false)
  })
})

describe('açılış denetimi (instrumentation)', () => {
  it('production + SITE_NOW açılışı durdurur', () => {
    expect(() =>
      acilisDenetimi({
        APP_ENV: 'production',
        SITE_NOW: '2026-10-27T16:28:00+03:00',
        SITE_URL: 'https://niyazimisri.org.tr',
      }),
    ).toThrow(/SITE_NOW/)
  })

  it('hazırlık ve üretimde SITE_URL zorunlu ve https:// ile başlamalı; geliştirmede yedek adres yeter', () => {
    for (const APP_ENV of ['production', 'staging']) {
      expect(() => acilisDenetimi({ APP_ENV }), APP_ENV + ' (yok)').toThrow(/SITE_URL/)
      expect(() => acilisDenetimi({ APP_ENV, SITE_URL: '' }), APP_ENV + ' (boş)').toThrow(
        /SITE_URL/,
      )
      expect(
        () => acilisDenetimi({ APP_ENV, SITE_URL: 'niyazimisri.org.tr' }),
        APP_ENV + ' (şemasız)',
      ).toThrow(/SITE_URL/)
      expect(
        () => acilisDenetimi({ APP_ENV, SITE_URL: 'http://niyazimisri.org.tr' }),
        APP_ENV + ' (http)',
      ).toThrow(/SITE_URL/)
      expect(
        () => acilisDenetimi({ APP_ENV, SITE_URL: 'https://niyazimisri.org.tr' }),
        APP_ENV + ' (https)',
      ).not.toThrow()
    }
    expect(() => acilisDenetimi({ APP_ENV: 'development' })).not.toThrow()
    expect(() => acilisDenetimi({})).not.toThrow()
  })

  it('production SITE_NOW olmadan, development/staging SITE_NOW ile geçer', () => {
    expect(() =>
      acilisDenetimi({ APP_ENV: 'production', SITE_URL: 'https://niyazimisri.org.tr' }),
    ).not.toThrow()
    expect(() =>
      acilisDenetimi({ APP_ENV: 'development', SITE_NOW: '2026-10-27T16:28:00+03:00' }),
    ).not.toThrow()
    expect(() =>
      acilisDenetimi({
        APP_ENV: 'staging',
        SITE_NOW: '2026-10-27T16:28:00+03:00',
        SITE_URL: 'https://deneme.niyazimisri.org.tr',
      }),
    ).not.toThrow()
  })

  it('register() süreç ortamını denetler', () => {
    const eski = { app: process.env.APP_ENV, now: process.env.SITE_NOW, url: process.env.SITE_URL }
    try {
      process.env.APP_ENV = 'production'
      process.env.SITE_URL = 'https://niyazimisri.org.tr'
      process.env.SITE_NOW = '2026-10-27T16:28:00+03:00'
      expect(() => register()).toThrow(/SITE_NOW/)
      delete process.env.SITE_NOW
      expect(() => register()).not.toThrow()
    } finally {
      if (eski.app === undefined) delete process.env.APP_ENV
      else process.env.APP_ENV = eski.app
      if (eski.now === undefined) delete process.env.SITE_NOW
      else process.env.SITE_NOW = eski.now
      if (eski.url === undefined) delete process.env.SITE_URL
      else process.env.SITE_URL = eski.url
    }
  })
})
