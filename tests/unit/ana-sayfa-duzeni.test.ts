import { describe, expect, it } from 'vitest'
import { BOLUMLER } from '@/lib/ana-sayfa-bolumleri'
import { anaSayfaDuzeni } from '@/lib/ana-sayfa-duzeni'

const satirlar = (liste: string[], gizli: string[] = []) => liste.map((section) => ({ section, visible: !gizli.includes(section) }))

describe('anaSayfaDuzeni', () => {
  it('öntanımlı sırada tasarımdaki sırayı, ilk bölüm risale ve night-2 geçişini verir', () => {
    const d = anaSayfaDuzeni(satirlar([...BOLUMLER]))
    expect(d.sira).toEqual([...BOLUMLER])
    expect(d.ilk).toBe('risale')
    expect(d.heroFade).toBe('night-2')
    expect(d.vakitBagli).toBe(true)
    expect(d.filmVar).toBe(true)
  })

  it('gizli bölümler atlanır, ilk görünür bölüm afterHero olur ve geçiş rengini verir', () => {
    const d = anaSayfaDuzeni(satirlar(['dersler', 'risale', 'kayit', 'hizmetler', 'medreseler', 'akis', 'vecize'], ['risale']))
    expect(d.sira).toEqual(['dersler', 'kayit', 'hizmetler', 'medreseler', 'akis', 'vecize'])
    expect(d.ilk).toBe('dersler')
    expect(d.heroFade).toBe('night')
  })

  it('geçiş rengi ilk bölümün gerçek zeminidir (medreseler night-2, vecize night)', () => {
    expect(anaSayfaDuzeni(satirlar(['medreseler', 'kayit', 'dersler', 'risale', 'hizmetler', 'akis', 'vecize'])).heroFade).toBe('night-2')
    expect(anaSayfaDuzeni(satirlar(['vecize', 'kayit', 'dersler', 'risale', 'hizmetler', 'medreseler', 'akis'])).heroFade).toBe('night')
  })

  it('vecize gizliyken vakit çipi bağlantısızdır', () => {
    const d = anaSayfaDuzeni(satirlar([...BOLUMLER], ['vecize']))
    expect(d.vakitBagli).toBe(false)
    expect(d.sira).not.toContain('vecize')
  })

  it('hizmetler gizliyken tanıtım filmi kartı da yoktur', () => {
    expect(anaSayfaDuzeni(satirlar([...BOLUMLER], ['hizmetler'])).filmVar).toBe(false)
  })

  it('kimlikler sıradan bağımsızdır: aynı küme, farklı sıra', () => {
    const ters = anaSayfaDuzeni(satirlar([...BOLUMLER].reverse()))
    expect([...ters.sira].sort()).toEqual([...BOLUMLER].sort())
  })

  it('bozuk girdi tasarım sırasına düşer', () => {
    expect(anaSayfaDuzeni(undefined).sira).toEqual([...BOLUMLER])
    expect(anaSayfaDuzeni('x').ilk).toBe('risale')
  })
})
