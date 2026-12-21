import { describe, expect, it, vi } from 'vitest'
import { degisenAlanlar, degistiMi, esit, yayindakiKayit, yayindakiTekil } from '@/lib/yayindaki'

describe('esit / degistiMi', () => {
  it('derin eşitlik anahtar sırasından bağımsızdır', () => {
    expect(esit({ a: 1, b: [1, 2] }, { b: [1, 2], a: 1 })).toBe(true)
    expect(esit({ a: 1 }, { a: 2 })).toBe(false)
    expect(esit([1, 2], [1, 2, 3])).toBe(false)
    expect(esit(null, undefined)).toBe(true)
    expect(esit('', null)).toBe(false)
  })

  it('hiç yayınlanmamış kayıtta her alan değişmiş sayılır', () => {
    expect(degistiMi('title', { title: { tr: 'A' } }, null)).toBe(true)
  })

  it('yayındakiyle karşılaştırır; satır kimlikleri yok sayılır', () => {
    const yayinda = { slug: 'a', photos: [{ id: 'x', foto: 1 }] }
    expect(degistiMi('slug', { slug: 'a' }, yayinda)).toBe(false)
    expect(degistiMi('slug', { slug: 'b' }, yayinda)).toBe(true)
    expect(degistiMi('photos', { photos: [{ id: 'y', foto: 1 }] }, yayinda)).toBe(false)
    expect(degistiMi('photos', { photos: [{ id: 'y', foto: 2 }] }, yayinda)).toBe(true)
  })

  it('degisenAlanlar yalnızca değişenleri döndürür', () => {
    expect(degisenAlanlar({ a: 1, b: 2, c: 3 }, { a: 1, b: 9, c: 3 }, ['a', 'b', 'c'])).toEqual(['b'])
  })
})

describe('yayindakiKayit / yayindakiTekil', () => {
  it('yayında olmayan (taslak ana satır) kayıt null döner', async () => {
    const payload = {
      findByID: vi.fn(async () => ({ id: 1, _status: 'draft' })),
      findGlobal: vi.fn(),
    } as never
    expect(await yayindakiKayit({ payload }, 'announcements', 1)).toBeNull()
  })

  it('yayındaki kayıt draft:false, tüm dillerle ve çöp dahil okunur', async () => {
    const findByID = vi.fn(async () => ({ id: 1, _status: 'published', slug: 'a' }))
    const payload = { findByID, findGlobal: vi.fn() } as never
    expect(await yayindakiKayit({ payload }, 'announcements', 1)).toMatchObject({ slug: 'a' })
    expect(findByID).toHaveBeenCalledWith(
      expect.objectContaining({ collection: 'announcements', id: 1, draft: false, locale: 'all', trash: true, fallbackLocale: false }),
    )
  })

  it('okuma hatasında null döner (kayıt henüz yok)', async () => {
    const payload = {
      findByID: vi.fn(async () => {
        throw new Error('bulunamadı')
      }),
      findGlobal: vi.fn(),
    } as never
    expect(await yayindakiKayit({ payload }, 'announcements', 1)).toBeNull()
  })

  it('tekil kayıt: yayındaysa döner', async () => {
    const findGlobal = vi.fn(async () => ({ _status: 'published', theme: 'zumrut' }))
    const payload = { findByID: vi.fn(), findGlobal } as never
    expect(await yayindakiTekil({ payload }, 'appearance')).toMatchObject({ theme: 'zumrut' })
    expect(findGlobal).toHaveBeenCalledWith(expect.objectContaining({ slug: 'appearance', draft: false, locale: 'all' }))
  })
})
