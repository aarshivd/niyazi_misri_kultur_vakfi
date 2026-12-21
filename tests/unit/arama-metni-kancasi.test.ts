import { describe, expect, it } from 'vitest'
import { aramaMetniKancasi } from '@/hooks/ortak'

type Girdi = Parameters<ReturnType<typeof aramaMetniKancasi>>[0]

function calistir(data: Record<string, unknown>, originalDoc?: Record<string, unknown>, locale = 'tr') {
  const kanca = aramaMetniKancasi((d) => [d.name, d.neighborhood, d.cardTag])
  return kanca({ data, originalDoc, req: { locale } } as unknown as Girdi) as Record<string, unknown>
}

describe('aramaMetniKancasi', () => {
  it('kaynak alanlardan normalleştirilmiş metin üretir', () => {
    const sonuc = calistir({ name: "Kur'an Medresesi", neighborhood: 'Yeşiltepe' })
    expect(sonuc.searchText).toBe('kuran medresesi yesiltepe')
  })

  it('yer tutucu parçaları ([Mahalle]) arama metnine girmez', () => {
    const sonuc = calistir({ name: 'Merkez Medresesi', neighborhood: '[Mahalle]', cardTag: '[Etiket]' })
    expect(sonuc.searchText).toBe('merkez medresesi')
  })

  it('kısmi güncellemede mevcut belgeyle birleştirir', () => {
    const sonuc = calistir({ neighborhood: 'Yeşiltepe' }, { name: 'Darende Medresesi' })
    expect(sonuc.searchText).toBe('darende medresesi yesiltepe')
  })

  it("locale 'all' yazımında dokunmaz", () => {
    const sonuc = calistir({ name: 'X' }, undefined, 'all')
    expect(sonuc.searchText).toBeUndefined()
  })
})
