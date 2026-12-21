import { describe, expect, it, vi } from 'vitest'
import type { PayloadRequest } from 'payload'
import { ilkKullaniciYonetici } from '@/hooks/ilk-kullanici'

function calistir(istek: { payloadAPI: string; user?: unknown; toplam: number }, data: Record<string, unknown>, operation: 'create' | 'update' = 'create') {
  const req = { payloadAPI: istek.payloadAPI, user: istek.user, payload: { count: vi.fn(async () => ({ totalDocs: istek.toplam })) } } as unknown as PayloadRequest
  return (ilkKullaniciYonetici as unknown as (a: unknown) => Promise<Record<string, unknown>>)({ data, operation, req, collection: {}, context: {} })
}

describe('ilk kullanıcı otomatik yönetici', () => {
  it('panelin oturumsuz REST isteğinde ve kullanıcı yokken yönetici olur', async () => {
    expect((await calistir({ payloadAPI: 'REST', toplam: 0 }, { role: 'editor' })).role).toBe('admin')
  })

  it('Local API (seed, betik, test) etkilenmez', async () => {
    expect((await calistir({ payloadAPI: 'local', toplam: 0 }, { role: 'editor' })).role).toBe('editor')
  })

  it('kullanıcı varsa veya oturum açıksa etkilenmez', async () => {
    expect((await calistir({ payloadAPI: 'REST', toplam: 3 }, { role: 'editor' })).role).toBe('editor')
    expect((await calistir({ payloadAPI: 'REST', toplam: 0, user: { id: 1 } }, { role: 'editor' })).role).toBe('editor')
  })

  it('güncellemede çalışmaz', async () => {
    expect((await calistir({ payloadAPI: 'REST', toplam: 0 }, { role: 'editor' }, 'update')).role).toBe('editor')
  })
})
