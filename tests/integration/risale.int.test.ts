import { beforeAll, describe, expect, it } from 'vitest'
import * as q from '@/lib/queries'
import { payloadAl, type Payload } from './yardimci'

// docs/04-sayfalar/03-risale-i-nur.md: Risale-i Nur sayfası verisi ve eser tanıtımları (seed'den).

let payload: Payload

beforeAll(async () => {
  payload = await payloadAl()
})

const TR = { dil: 'tr' } as const
const YASAK_ANAHTARLAR = ['location', 'lat', 'lng', 'coordinates', 'latitude', 'longitude']
const DILLER = ['tr', 'en', 'ar', 'ku', 'zza'] as const
// docs/04-sayfalar/03-risale-i-nur.md → "Eserler" ve "Nereden başlamalı?" (sıra: `order`).
const ESERLER = ['Sözler', 'Mektubat', "Lem'alar", 'Şuâlar', 'Asâ-yı Mûsâ', 'Mesnevî-i Nuriye', "İşârâtü'l-İ'câz", 'Tarihçe-i Hayat', 'Lâhikalar']
const BASLANGICLAR = ['Haşir Risalesi', 'Gençlik Rehberi', "Âyetü'l-Kübrâ", 'Hastalar Risalesi', 'İhtiyarlar Risalesi']

function anahtarlar(deger: unknown, bulunan = new Set<string>()): Set<string> {
  if (Array.isArray(deger)) deger.forEach((d) => anahtarlar(d, bulunan))
  else if (deger && typeof deger === 'object') {
    for (const [a, d] of Object.entries(deger)) {
      bulunan.add(a)
      anahtarlar(d, bulunan)
    }
  }
  return bulunan
}

describe('Risale-i Nur sayfası sorgusu', () => {
  it('4 bilgi kutusu, 6 konu, 6 hayat olayı, 8 tarihçe durağı ve 3 adım dolu gelir', async () => {
    const s = await q.risaleSayfasi(TR)
    expect(s.facts).toHaveLength(4)
    expect(s.topics).toHaveLength(6)
    expect(s.lifeEvents).toHaveLength(6)
    expect(s.history).toHaveLength(8)
    expect(s.joinSteps).toHaveLength(3)
    expect(s.heroLead?.text).toContain("Kur'an-ı Kerim'in iman hakikatlerini")
    expect(s.ceviriNotu).toBe(false)
  })

  it('nedir ve Bediüzzaman gövdeleri düz paragraflardan oluşur (ham Lexical ağacı değil)', async () => {
    const s = await q.risaleSayfasi(TR)
    for (const govde of [s.whatIs, s.bio]) {
      expect(govde?.lang).toBe('tr')
      expect(govde?.text.length).toBeGreaterThan(0)
      for (const blok of govde?.text ?? []) {
        expect(['paragraf', 'baslik', 'liste']).toContain(blok.tur)
        expect(blok).not.toHaveProperty('type')
        expect(blok).not.toHaveProperty('version')
      }
    }
  })

  it('bilgi kutusu, konu ve tarihçe simgeleri tasarımdaki gibidir (seed)', async () => {
    const s = await q.risaleSayfasi(TR)
    expect(s.facts.map((f) => f.icon)).toEqual(['user', 'cal', 'book', 'lamp'])
    expect(s.topics.map((k) => k.icon)).toEqual(['star', 'mushaf', 'sun', 'mosque', 'lamp', 'users'])
    expect(s.history.map((d) => d.icon)).toEqual(['pin', 'pin', 'pin', 'pin', 'pin', 'pin', 'book', 'globe'])
  })

  it('tarihçe yıl aralıkları ve yerler docs/04 ile aynıdır; son durak "Bugün"', async () => {
    const s = await q.risaleSayfasi(TR)
    expect(s.history.map((d) => d.years)).toEqual(['1926', '1935–1943', '1943–1944', '1944–1947', '1948–1949', '1951–1952', '1956–1957', 'Bugün'])
    expect(s.history.map((d) => d.place?.text)).toEqual(['Barla', 'Eskişehir · Kastamonu', 'Denizli', 'Emirdağ', 'Afyon', 'İstanbul', 'Külliyat', 'Birçok dilde'])
    expect(s.lifeEvents.map((o) => o.year)).toEqual(['1877', '1907', '1911', '1916', '1926', '1960'])
  })

  it('kaynak notu ve başlangıç önerisi gelir', async () => {
    const s = await q.risaleSayfasi(TR)
    expect(s.sourcesNote?.text).toContain('TDV İslâm Ansiklopedisi')
    expect(s.startersTip?.text).toMatch(/^Önerimiz:/)
  })

  it('Türkçe olmayan dilde çevirisi tamam olmayan sayfa çeviri notu alır ve Türkçeye düşer', async () => {
    const s = await q.risaleSayfasi({ dil: 'en' })
    expect(s.ceviriNotu).toBe(true)
    expect(s.facts).toHaveLength(4)
    expect(s.facts[0]?.label.lang).toBe('tr')
  })

  it('çıktıda yalnızca izin listesindeki alanlar vardır; kimlik ve sürüm alanı yok', async () => {
    const s = await q.risaleSayfasi(TR)
    expect(Object.keys(s).sort()).toEqual(
      ['bio', 'ceviriNotu', 'ceviriTamam', 'facts', 'heroLead', 'history', 'historyLead', 'joinSteps', 'lifeEvents', 'seo', 'sourcesNote', 'startersTip', 'topics', 'topicsLead', 'whatIs'].sort(),
    )
    const bulunan = anahtarlar(s)
    for (const a of ['id', '_status', 'createdAt', 'updatedAt', 'translationStatus', 'reviewStatus']) expect(bulunan.has(a), a).toBe(false)
  })

  it("çıktı JSON'unda location / lat / lng anahtarı yoktur (5 dil)", async () => {
    for (const dil of DILLER) {
      const cikti = { sayfa: await q.risaleSayfasi({ dil }), eserler: await q.eserler({ dil }) }
      const bulunan = anahtarlar(cikti)
      for (const a of YASAK_ANAHTARLAR) expect(bulunan.has(a), `${dil}: ${a}`).toBe(false)
      const json = JSON.stringify(cikti)
      for (const a of ['location', 'lat', 'lng']) expect(json.includes(`"${a}"`), `${dil}: "${a}"`).toBe(false)
    }
  })
})

describe('Eser tanıtımları sorgusu', () => {
  it('9 eser ve 5 başlangıç önerisi order sırasında gelir', async () => {
    const hepsi = await q.eserler(TR)
    const eser = hepsi.filter((e) => e.kind === 'eser')
    const baslangic = hepsi.filter((e) => e.kind === 'baslangic')
    expect(eser.map((e) => e.name.text)).toEqual(ESERLER)
    expect(baslangic.map((e) => e.name.text)).toEqual(BASLANGICLAR)
    expect(hepsi.map((e) => e.order)).toEqual([...hepsi.map((e) => e.order)].sort((a, b) => a - b))
  })

  it('yalnızca Haşir Risalesi öne çıkarılmıştır; başlangıç kitle simgeleri tasarımdaki gibidir', async () => {
    const baslangic = (await q.eserler(TR)).filter((e) => e.kind === 'baslangic')
    expect(baslangic.filter((e) => e.highlight).map((e) => e.name.text)).toEqual(['Haşir Risalesi'])
    expect(baslangic.map((e) => e.audienceIcon)).toEqual(['lamp', 'grad', 'star', 'user', 'users'])
    expect(baslangic.map((e) => e.audience?.text)).toEqual(['İlk adım için', 'Gençler için', 'Derinleşmek için', 'Hastalara', 'Yaşlılara'])
    expect(baslangic[0]?.placeInCollection?.text).toBe('Sözler · Onuncu Söz')
  })

  it('eserlerin kapak renkleri geçerlidir ve ana sayfa için 5 cilt işaretlidir', async () => {
    const hepsi = await q.eserler(TR)
    for (const e of hepsi) expect(e.coverColor).toMatch(/^c[1-9]$/)
    expect(hepsi.filter((e) => e.showOnHome).map((e) => e.name.text)).toEqual(['Sözler', 'Mektubat', "Lem'alar", 'Şuâlar', 'Tarihçe-i Hayat'])
  })

  it('sıra alanı değişince sıra değişir; test sonunda eski haline döner', async () => {
    const ilk = (await payload.find({ collection: 'works', where: { order: { equals: 1 } }, depth: 0, limit: 1, overrideAccess: true })).docs[0]
    if (!ilk) throw new Error('order=1 olan eser yok')
    const yaz = (order: number) =>
      payload.update({ collection: 'works', id: ilk.id, data: { order, _status: 'published' }, overrideAccess: true, context: { disableRevalidate: true, seed: true } })
    try {
      await yaz(20)
      const sonra = (await q.eserler(TR)).filter((e) => e.kind === 'eser').map((e) => e.name.text)
      expect(sonra).toEqual([...ESERLER.slice(1), 'Sözler'])
    } finally {
      await yaz(1)
    }
    expect((await q.eserler(TR)).filter((e) => e.kind === 'eser').map((e) => e.name.text)).toEqual(ESERLER)
  })

  it('çıktıda yalnızca izin listesindeki alanlar vardır; satın alma, indirme veya okuma adresi yok', async () => {
    const hepsi = await q.eserler(TR)
    for (const e of hepsi) {
      expect(Object.keys(e).sort()).toEqual(
        ['audience', 'audienceIcon', 'coverColor', 'description', 'highlight', 'kind', 'name', 'order', 'placeInCollection', 'showOnHome'].sort(),
      )
    }
    expect(JSON.stringify(hepsi)).not.toMatch(/https?:|href|download|url/i)
  })
})
