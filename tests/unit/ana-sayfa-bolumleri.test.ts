import { describe, expect, it } from 'vitest'
import { BOLUMLER, bolumKurallari, gorunurBolumler, normallestir } from '@/lib/ana-sayfa-bolumleri'
import seed from '../../seed/gorunum.json'

const satirlar = (liste: string[], gizli: string[] = []) =>
  liste.map((section) => ({ section, visible: !gizli.includes(section) }))

describe('normallestir', () => {
  it('eksik bölümleri sona görünür olarak ekler', () => {
    const r = normallestir([{ section: 'dersler', visible: false }])
    expect(r.map((s) => s.section)).toEqual(['dersler', 'risale', 'kayit', 'hizmetler', 'medreseler', 'akis', 'vecize'])
    expect(r[0]).toEqual({ section: 'dersler', visible: false })
    expect(r.slice(1).every((s) => s.visible)).toBe(true)
  })

  it('tekrar ve bilinmeyen bölümleri siler, id korunur', () => {
    const r = normallestir([
      { section: 'risale', visible: true, id: 'a' },
      { section: 'risale', visible: false },
      { section: 'bilinmeyen', visible: true },
      null,
      'x',
    ])
    expect(r.filter((s) => s.section === 'risale')).toEqual([{ section: 'risale', visible: true, id: 'a' }])
    expect(r).toHaveLength(7)
  })

  it('geçersiz girdi (undefined, dizi değil) tasarım sırasını verir', () => {
    expect(normallestir(undefined).map((s) => s.section)).toEqual([...BOLUMLER])
    expect(normallestir('abc').map((s) => s.section)).toEqual([...BOLUMLER])
  })

  it('seed sırası zaten normal', () => {
    expect(normallestir(seed.veri.homeSections)).toEqual(seed.veri.homeSections)
  })
})

describe('bolumKurallari', () => {
  const kodlar = (girdi: unknown) => bolumKurallari(girdi).map((b) => `${b.seviye}:${b.kod}`)

  it('tasarım sırası sorunsuz (koyu ilk bölüm; art arda aynı ton yok)', () => {
    expect(kodlar(satirlar([...BOLUMLER]))).toEqual([])
  })

  it('kapatılamaz bölümü gizlemek engeldir', () => {
    expect(kodlar(satirlar([...BOLUMLER], ['kayit']))).toContain('engel:bolum-kapatilamaz')
    expect(kodlar(satirlar([...BOLUMLER], ['dersler']))).toContain('engel:bolum-kapatilamaz')
    expect(kodlar(satirlar([...BOLUMLER], ['medreseler']))).toContain('engel:bolum-kapatilamaz')
  })

  it('kapatılabilir bölümü gizlemek serbesttir', () => {
    expect(kodlar(satirlar([...BOLUMLER], ['akis', 'vecize']))).toEqual([])
    expect(kodlar(satirlar([...BOLUMLER], ['risale']))).toContain('engel:ilk-bolum-acik')
  })

  it('ana gösterimden sonraki ilk görünür bölüm açık zeminliyse engeldir', () => {
    const sira = ['kayit', 'risale', 'dersler', 'hizmetler', 'medreseler', 'akis', 'vecize']
    expect(kodlar(satirlar(sira))).toContain('engel:ilk-bolum-acik')
    // ilk görünür bölüm: gizli olanlar sayılmaz
    const gizli = ['hizmetler', 'akis']
    expect(kodlar(satirlar(['hizmetler', 'dersler', 'kayit', 'medreseler', 'risale', 'akis', 'vecize'], gizli))).not.toContain(
      'engel:ilk-bolum-acik',
    )
  })

  it('aynı tonda art arda iki bölüm uyarıdır', () => {
    const sira = ['risale', 'dersler', 'kayit', 'hizmetler', 'medreseler', 'akis', 'vecize']
    const r = kodlar(satirlar(sira))
    expect(r).toContain('uyari:ayni-ton')
    expect(r.filter((k) => k.startsWith('engel'))).toEqual([])
  })

  it('gorunurBolumler gizlileri dışarıda bırakır', () => {
    expect([...gorunurBolumler(satirlar([...BOLUMLER], ['akis']))]).not.toContain('akis')
  })
})
