import { describe, expect, it } from 'vitest'
import type { GezginAlan } from '@/lib/denetim/alan-gezgini'
import { dilDilimi } from '@/lib/denetim/dil-dilimi'
import { degisenAlanAdlari, EYLEM_ETIKETLERI, GUNLUK_EYLEMLERI, gunlukEylemi, type EylemGirdisi } from '@/lib/gunluk'

const temel: EylemGirdisi = {
  olusturma: false,
  otomatikKayit: false,
  taslakKaydi: false,
  surumGeriYukleme: false,
  yeniCopte: false,
  oncekiCopte: false,
  yeniDurum: 'published',
  yayindaydi: false,
  istenenDurum: undefined,
}
const eylem = (ek: Partial<EylemGirdisi>) => gunlukEylemi({ ...temel, ...ek })

describe('gunlukEylemi', () => {
  it('otomatik kayıt günlüğe yazılmaz (diğer her şeyden önce)', () => {
    expect(eylem({ otomatikKayit: true, taslakKaydi: true })).toBeNull()
    expect(eylem({ otomatikKayit: true, yeniCopte: true })).toBeNull()
  })

  it('oluşturma, taslak kaydetme ve güncelleme', () => {
    expect(eylem({ olusturma: true, taslakKaydi: true })).toBe('create')
    expect(eylem({ taslakKaydi: true })).toBe('update')
    expect(eylem({})).toBe('update')
  })

  it('yayınlama ve yayından kaldırma', () => {
    expect(eylem({ istenenDurum: 'published' })).toBe('publish')
    expect(eylem({ istenenDurum: 'draft', yayindaydi: true })).toBe('unpublish')
    // yayında olmayan kaydın "taslak" yazımı yayından kaldırma değildir
    expect(eylem({ istenenDurum: 'draft', yayindaydi: false })).toBe('update')
  })

  it('çöpe atma ve çöpten geri yükleme previousDoc.deletedAt ↔ doc.deletedAt farkından', () => {
    expect(eylem({ yeniCopte: true, oncekiCopte: false, istenenDurum: 'published' })).toBe('trash')
    expect(eylem({ yeniCopte: false, oncekiCopte: true, istenenDurum: 'published' })).toBe('restore')
    // çöpteki kaydın sonraki güncellemesi çöpe atma sayılmaz
    expect(eylem({ yeniCopte: true, oncekiCopte: true })).toBe('update')
  })

  it('sürüm geri yükleme her şeyi (yayın durumu dahil) geçer', () => {
    expect(eylem({ surumGeriYukleme: true, istenenDurum: 'published' })).toBe('restoreVersion')
    expect(eylem({ surumGeriYukleme: true, taslakKaydi: true })).toBe('restoreVersion')
  })

  it('her eylemin Türkçe etiketi var', () => {
    for (const e of GUNLUK_EYLEMLERI) expect(EYLEM_ETIKETLERI[e], e).toBeTruthy()
  })
})

describe('degisenAlanAdlari', () => {
  const alanlar: GezginAlan[] = [
    { name: 'title', type: 'text', localized: true },
    { name: 'category', type: 'text' },
    { name: 'summary', type: 'group', fields: [{ name: 'term', type: 'text', localized: true }, { name: 'phone', type: 'text' }] },
    { name: 'cards', type: 'array', fields: [{ name: 'text', type: 'text', localized: true }] },
    { name: 'reviewStatus', type: 'select' },
    { name: 'dekor', type: 'ui' },
  ]
  const yayindaki = {
    title: { tr: 'Başlık', en: 'Title' },
    category: 'duyuru',
    summary: { term: { tr: 'Kış', en: 'Winter' }, phone: '+905551112233' },
    cards: [{ id: 'a', text: { tr: 'bir', en: 'one' } }],
    reviewStatus: 'temiz',
  }

  it('değişmeyen kayıtta boş liste', () => {
    const yeni = { title: 'Başlık', category: 'duyuru', summary: { term: 'Kış', phone: '+905551112233' }, cards: [{ id: 'b', text: 'bir' }], reviewStatus: 'uyari' }
    expect(degisenAlanAdlari(alanlar, yeni, yayindaki, 'tr')).toEqual([])
  })

  it('yalnızca değişen üst düzey alan adlarını verir (değer vermez), açık dile göre', () => {
    const yeni = { title: 'Yeni başlık', category: 'duyuru', summary: { term: 'Yaz', phone: '+905551112233' }, cards: [{ id: 'b', text: 'bir' }] }
    expect(degisenAlanAdlari(alanlar, yeni, yayindaki, 'tr')).toEqual(['title', 'summary'])
    // aynı belge İngilizce açıkken: İngilizce değerlerle karşılaştırılır
    const en = { title: 'Title', category: 'duyuru', summary: { term: 'Winter', phone: '+905551112233' }, cards: [{ text: 'one' }] }
    expect(degisenAlanAdlari(alanlar, en, yayindaki, 'en')).toEqual([])
  })

  it('taban yoksa değeri olan her alan değişmiş sayılır; işaretsiz kutu ve boş değerler sayılmaz', () => {
    expect(degisenAlanAdlari(alanlar, { title: 'A', category: '', cards: [] }, null, 'tr')).toEqual(['title'])
    const kutulu: GezginAlan[] = [{ name: 'pinned', type: 'checkbox' }, { name: 'title', type: 'text', localized: true }]
    expect(degisenAlanAdlari(kutulu, { pinned: false, title: 'A' }, null, 'tr')).toEqual(['title'])
    expect(degisenAlanAdlari(kutulu, { pinned: true, title: 'A' }, null, 'tr')).toEqual(['pinned', 'title'])
  })

  it('tek dilli belge de taban olabilir (önceki taslak sürüm)', () => {
    expect(degisenAlanAdlari(alanlar, { title: 'B', category: 'duyuru' }, { title: 'A', category: 'duyuru' }, 'tr')).toEqual(['title'])
  })

  it('sistem alanları ve ui alanları karşılaştırmaya girmez', () => {
    expect(degisenAlanAdlari(alanlar, { reviewStatus: 'engel' }, { reviewStatus: 'temiz' }, 'tr')).toEqual([])
  })
})

describe('dilDilimi', () => {
  it('yerelleştirilmiş değeri açık dilin değerine çevirir; iç içe yapılarda da', () => {
    const alanlar: GezginAlan[] = [
      { name: 'title', type: 'text', localized: true },
      { type: 'tabs', tabs: [{ name: 'meta', fields: [{ name: 'description', type: 'text', localized: true }] }] },
      { name: 'blocks', type: 'blocks', blocks: [{ slug: 'metin', fields: [{ name: 'govde', type: 'text', localized: true }] }] },
    ]
    const belge = {
      title: { tr: 'T', en: 'E' },
      meta: { description: { tr: 'açıklama', en: 'description' } },
      blocks: [{ blockType: 'metin', id: 'x', govde: { tr: 'gövde', en: 'body' } }],
    }
    expect(dilDilimi(alanlar, belge, 'en')).toEqual({ title: 'E', meta: { description: 'description' }, blocks: [{ blockType: 'metin', id: 'x', govde: 'body' }] })
  })
})
