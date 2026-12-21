import { describe, expect, it } from 'vitest'
import type { GezginAlan } from '@/lib/denetim/alan-gezgini'
import { bosDizileriTamamla } from '@/lib/denetim/form-verisi'
import { denetle } from '@/lib/denetim/motor'

const kartlar: GezginAlan = { name: 'cards', type: 'array', minRows: 2, maxRows: 6, fields: [{ name: 'title', type: 'text', maxLength: 10 }] }

describe('bosDizileriTamamla', () => {
  it('eksik, 0 ve null dizi değerleri boş diziye döner; dolu diziye dokunulmaz', () => {
    expect(bosDizileriTamamla([kartlar], {})).toEqual({ cards: [] })
    expect(bosDizileriTamamla([kartlar], { cards: 0 })).toEqual({ cards: [] })
    expect(bosDizileriTamamla([kartlar], { cards: null })).toEqual({ cards: [] })
    expect(bosDizileriTamamla([kartlar], { cards: [{ title: 'a' }] })).toEqual({ cards: [{ title: 'a' }] })
  })

  it('iç içe diziler, gruplar, sekmeler ve bloklar dolaşılır', () => {
    const alanlar: GezginAlan[] = [
      { name: 'grup', type: 'group', fields: [kartlar] },
      { type: 'tabs', tabs: [{ name: 'sekme', fields: [kartlar] }, { fields: [{ name: 'bos', type: 'array', fields: [] }] }] },
      { name: 'layout', type: 'blocks', blocks: [{ slug: 'cards', fields: [kartlar] }] },
    ]
    const sonuc = bosDizileriTamamla(alanlar, { grup: {}, layout: [{ blockType: 'cards' }] })
    expect(sonuc).toEqual({ grup: { cards: [] }, sekme: { cards: [] }, bos: [], layout: [{ blockType: 'cards', cards: [] }] })
  })

  it('girdiyi değiştirmez', () => {
    const girdi = { cards: 0 }
    bosDizileriTamamla([kartlar], girdi)
    expect(girdi).toEqual({ cards: 0 })
  })

  it('motor: tamamlanmayan boş dizi "en az" kuralını kaçırırdı, tamamlanınca engel verir', async () => {
    const baglam = { dil: 'tr', simdi: '2026-10-27T13:28:00.000Z', yayindaki: null }
    expect(await denetle({ alanlar: [kartlar], veri: { cards: 0 }, baglam })).toEqual([])
    const sonuc = await denetle({ alanlar: [kartlar], veri: bosDizileriTamamla([kartlar], { cards: 0 }), baglam })
    expect(sonuc.map((b) => b.kod)).toEqual(['satir-az'])
  })
})
