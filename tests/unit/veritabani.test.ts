import { describe, expect, it } from 'vitest'

import { veritabaniModu } from '@/lib/veritabani'

describe('veritabaniModu', () => {
  it('geliştirmede push açık, prodMigrations kapalı', () => {
    expect(veritabaniModu('development')).toEqual({ push: true, prodMigrations: false })
  })

  it('PAYLOAD_PUSH=0 geliştirmede şema eşitlemesini kapatır', () => {
    expect(veritabaniModu('development', true)).toEqual({ push: false, prodMigrations: false })
  })

  it.each(['staging', 'production'])('%s ortamında push kapalı, prodMigrations açık', (env) => {
    expect(veritabaniModu(env)).toEqual({ push: false, prodMigrations: true })
  })

  it('tanımsız veya bilinmeyen ortamda ikisi de kapalı', () => {
    expect(veritabaniModu(undefined)).toEqual({ push: false, prodMigrations: false })
    expect(veritabaniModu('test')).toEqual({ push: false, prodMigrations: false })
  })
})
