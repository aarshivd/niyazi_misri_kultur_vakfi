import { describe, expect, it } from 'vitest'
import { PANEL_TEST_KULLANICILARI, PANEL_TEST_VARSAYILAN_SIFRE, panelTestReddi, panelTestSifresi } from '@/seed/panel-test'
import { testVeritabaniMi, testVeritabaniUri } from '../test-veritabani'

const TEST_DB = 'postgres://u:p@localhost:5433/niyazimisri_test'
const DEV_DB = 'postgres://u:p@localhost:5433/niyazimisri'

describe('--panel-test koruması', () => {
  it('test veritabanında ve geliştirme ortamında izin verir', () => {
    expect(panelTestReddi({ APP_ENV: 'development', DATABASE_URI: TEST_DB })).toBeNull()
    expect(panelTestReddi({ DATABASE_URI: `${TEST_DB}?sslmode=disable` })).toBeNull()
  })

  it('staging ve production ortamında reddeder', () => {
    expect(panelTestReddi({ APP_ENV: 'staging', DATABASE_URI: TEST_DB })).toMatch(/staging/)
    expect(panelTestReddi({ APP_ENV: 'production', DATABASE_URI: TEST_DB })).toMatch(/production/)
  })

  it('adı _test ile bitmeyen veritabanında reddeder (bilinen şifreli hesap geliştirme veritabanına yazılmaz)', () => {
    expect(panelTestReddi({ APP_ENV: 'development', DATABASE_URI: DEV_DB })).toMatch(/_test/)
    expect(panelTestReddi({ APP_ENV: 'development' })).toMatch(/_test/)
  })

  it('şifre ortamdan gelir, boşsa yerel öntanımlıya düşer', () => {
    expect(panelTestSifresi({ PANEL_TEST_PASSWORD: ' gizli-sifre-1 ' })).toBe('gizli-sifre-1')
    expect(panelTestSifresi({ PANEL_TEST_PASSWORD: '' })).toBe(PANEL_TEST_VARSAYILAN_SIFRE)
    expect(panelTestSifresi({})).toBe(PANEL_TEST_VARSAYILAN_SIFRE)
  })

  it('üç rolün kullanıcısı var; çevirmen en ve ar dillerinde', () => {
    expect(PANEL_TEST_KULLANICILARI.map((k) => k.role)).toEqual(['admin', 'editor', 'translator'])
    expect(PANEL_TEST_KULLANICILARI.find((k) => k.role === 'translator')?.languages).toEqual(['en', 'ar'])
  })
})

describe('test veritabanı adı', () => {
  it('yalnızca _test ile bitenler test veritabanıdır', () => {
    expect(testVeritabaniMi(TEST_DB)).toBe(true)
    expect(testVeritabaniMi(DEV_DB)).toBe(false)
    expect(testVeritabaniMi('postgres://u:p@h/niyazimisri_testi')).toBe(false)
    expect(testVeritabaniMi(undefined)).toBe(false)
  })

  it('DATABASE_URI_TEST yoksa veya test veritabanı değilse hata verir', () => {
    expect(() => testVeritabaniUri({})).toThrow(/DATABASE_URI_TEST/)
    expect(() => testVeritabaniUri({ DATABASE_URI_TEST: DEV_DB })).toThrow(/_test/)
    expect(testVeritabaniUri({ DATABASE_URI_TEST: TEST_DB })).toBe(TEST_DB)
  })
})
