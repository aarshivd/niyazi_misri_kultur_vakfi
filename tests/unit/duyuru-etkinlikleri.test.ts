import { describe, expect, it } from 'vitest'
import type { PublicDers } from '../../src/lib/public-dto'
import { ETKINLIK_ADAYI, yaklasanEtkinlikler } from '../../src/sections/duyurular/etkinlikler'

const AN = new Date('2026-10-27T16:28:00+03:00') // tasarımın anı

function ders(ek: Partial<PublicDers> & { slug: string }): PublicDers {
  return {
    id: ek.slug,
    previousSlugs: [],
    title: { text: ek.slug, lang: 'tr' },
    type: 'etkinlik',
    period: 'aylik',
    day: null,
    time: '10.00',
    date: '2026-11-15',
    startDate: null,
    endDate: null,
    timeText: null,
    durationText: null,
    madrasa: null,
    placeText: null,
    book: null,
    teacher: null,
    exceptions: [],
    image: null,
    featuredEvent: true,
    ...ek,
  }
}

describe('yaklasanEtkinlikler', () => {
  it('yalnızca öne çıkarılan dersleri, en yakın tarihten başlayarak verir', () => {
    const liste = yaklasanEtkinlikler(
      [
        ders({ slug: 'sonra', date: '2026-11-29', time: '14.00' }),
        ders({ slug: 'once', date: '2026-11-15' }),
        ders({ slug: 'sade', date: '2026-11-01', featuredEvent: false }),
      ],
      AN,
    )
    expect(liste.map((e) => e.slug)).toEqual(['once', 'sonra'])
    expect(liste[0]).toMatchObject({ gun: '2026-11-15', alt: '10.00' })
  })

  it('"Medrese · saat" satırı: medrese adı, yoksa yer metni', () => {
    const medrese = { slug: 'genclik', name: { text: 'Gençlik Medresesi', lang: 'tr' } } as PublicDers['madrasa']
    const liste = yaklasanEtkinlikler(
      [ders({ slug: 'a', madrasa: medrese }), ders({ slug: 'b', date: '2026-11-16', placeText: { text: 'Vakıf Merkezi', lang: 'tr' } })],
      AN,
    )
    expect(liste.map((e) => e.alt)).toEqual(['Gençlik Medresesi · 10.00', 'Vakıf Merkezi · 10.00'])
  })

  it('tarihi geçen etkinlik düşer', () => {
    const gecmis = ders({ slug: 'gecmis', date: '2026-10-20' })
    expect(yaklasanEtkinlikler([gecmis], AN)).toEqual([])
    // Aynı gün saati geçmişse düşer, geçmemişse kalır.
    expect(yaklasanEtkinlikler([ders({ slug: 'bugun', date: '2026-10-27', time: '15.00' })], AN)).toEqual([])
    expect(yaklasanEtkinlikler([ders({ slug: 'bugun', date: '2026-10-27', time: '20.00' })], AN).map((e) => e.slug)).toEqual(['bugun'])
  })

  it('aday sayısı sınırlıdır', () => {
    const cok = Array.from({ length: ETKINLIK_ADAYI + 3 }, (_, i) => ders({ slug: `e${i}`, date: `2026-12-${String(i + 1).padStart(2, '0')}` }))
    expect(yaklasanEtkinlikler(cok, AN)).toHaveLength(ETKINLIK_ADAYI)
  })
})
