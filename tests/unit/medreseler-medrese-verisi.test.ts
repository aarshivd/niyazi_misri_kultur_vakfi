import { describe, expect, it } from 'vitest'
import {
  filtreParametreleri,
  filtreyiOku,
  medreseleriSuz,
  medreseliIlceler,
  yakinSirala,
  ARAMA_EN_FAZLA,
} from '@/sections/medreseler/medrese-verisi'
import { kart, publicMedrese } from './medreseler-fixture'
import { medreseKarti } from '@/sections/medreseler/medrese-verisi'

const MERKEZ = kart({ slug: 'merkez', district: 'battalgazi', districtName: 'Battalgazi', name: { text: 'Vakıf Merkezi', lang: 'tr' }, neighborhood: 'Çavuşoğlu' })
const YESILYURT = kart({ slug: 'yesilyurt', district: 'yesilyurt', districtName: 'Yeşilyurt', name: { text: 'Yeşilyurt Medresesi', lang: 'tr' }, neighborhood: 'Çarşı' })
const GENCLIK = kart({ slug: 'genclik', district: 'yesilyurt', districtName: 'Yeşilyurt', name: { text: 'Gençlik Medresesi', lang: 'tr' }, neighborhood: 'Işıklı' })
const HEKIMHAN = kart({ slug: 'hekimhan', district: 'hekimhan', districtName: 'Hekimhan', name: { text: 'Hekimhan Ders Halkası', lang: 'tr' } })
const HEPSI = [MERKEZ, YESILYURT, GENCLIK, HEKIMHAN]

const adlar = (l: readonly { slug: string }[]) => l.map((k) => k.slug)

describe('medreseKarti', () => {
  it('konum anahtarı taşımaz; yalnızca haritaVar', () => {
    const k = medreseKarti(
      publicMedrese({ slug: 'a', district: 'darende', hasLocation: true }),
      { contact: { phone: '', whatsapp: '', email: '' } },
      (ad) => ad,
    )
    expect(k.haritaVar).toBe(true)
    expect(JSON.stringify(k)).not.toMatch(/"(lat|lng|location|coordinates)"/i)
  })

  it('kart "Ara" genel hatta düşer; paneldeki iletişim düşmez', () => {
    const k = kart({ slug: 'a', district: 'darende' })
    expect(k.kartTelHref).toBe('tel:+905321112233')
    expect(k.kartTelVar).toBe(true)
    expect(k.iletisim.telVar).toBe(false)
    expect(k.iletisim.telHref).toBeNull()
    expect(k.iletisim.waHref).toBeNull()
    expect(k.iletisim.waVar).toBe(false)
  })

  it('medresenin kendi numarası: bağlantılar ve hazır mesaj', () => {
    const k = kart({ slug: 'a', district: 'darende', phone: '0 (532) 999 88 77', whatsapp: '+905329998877', name: { text: 'Darende Medresesi', lang: 'tr' } })
    expect(k.kartTelHref).toBe('tel:+905329998877')
    expect(k.iletisim.telHref).toBe('tel:+905329998877')
    expect(k.iletisim.telefon).toBe('0 (532) 999 88 77')
    expect(k.iletisim.waHref).toBe(`https://wa.me/905329998877?text=${encodeURIComponent('Merhaba Darende Medresesi')}`)
  })

  it('yer tutucu numara bağlantısız ama görünür (veridir, olduğu gibi)', () => {
    const k = kart({ slug: 'a', district: 'darende', phone: '[Telefon]', whatsapp: '[Telefon]' })
    expect(k.iletisim.telefon).toBe('[Telefon]')
    expect(k.iletisim.telVar).toBe(true)
    expect(k.iletisim.telHref).toBeNull()
    expect(k.iletisim.waVar).toBe(true)
    expect(k.iletisim.waHref).toBeNull()
  })

  it('eski kısa adlar slugAdlari içinde; ilk fotoğraf kapak', () => {
    const f = (n: number) => ({ url: `/f${n}.webp`, alt: `f${n}`, width: 1, height: 1, focalX: 50, focalY: 50 })
    const k = kart({ slug: 'yeni', previousSlugs: ['eski'], district: 'kale', photos: [f(1), f(2)] })
    expect(k.slugAdlari).toEqual(['yeni', 'eski'])
    expect(k.foto?.url).toBe('/f1.webp')
    expect(k.fotolar).toHaveLength(2)
    expect(kart({ slug: 'b', district: 'kale' }).foto).toBeNull()
  })
})

describe('medreseliIlceler', () => {
  it('yalnızca medresesi olan ilçeler, harita sırasıyla', () => {
    expect(medreseliIlceler(HEPSI)).toEqual(['battalgazi', 'hekimhan', 'yesilyurt'])
    expect(medreseliIlceler([])).toEqual([])
  })
})

describe('adres durumu', () => {
  it('geçersiz ilçe Tümü; yakin yalnızca "1"', () => {
    expect(filtreyiOku(new URLSearchParams('ilce=yok&yakin=evet'))).toEqual({ ilce: null, q: '', yakin: false })
    expect(filtreyiOku(new URLSearchParams('ilce=darende&q=ders&yakin=1'))).toEqual({ ilce: 'darende', q: 'ders', yakin: true })
  })

  it('varsayılanlar ve boş arama adrese yazılmaz', () => {
    expect(filtreParametreleri({ ilce: null, q: '   ', yakin: false }).toString()).toBe('')
    expect(filtreParametreleri({ ilce: 'kale', q: 'yeşil', yakin: true }).toString()).toBe('ilce=kale&q=ye%C5%9Fil&yakin=1')
  })

  it('aşırı uzun arama kısaltılır', () => {
    expect(filtreyiOku(new URLSearchParams(`q=${'a'.repeat(500)}`)).q).toHaveLength(ARAMA_EN_FAZLA)
  })
})

describe('medreseleriSuz', () => {
  it('Türkçe duyarsız: "yesilyurt" ilçe adını bulur', () => {
    expect(adlar(medreseleriSuz(HEPSI, { ilce: null, q: 'yesilyurt' }))).toEqual(['yesilyurt', 'genclik'])
  })

  it('büyük-küçük harf ve ı/i: "GENCLIK", "halkasi", "ISIKLI"', () => {
    expect(adlar(medreseleriSuz(HEPSI, { ilce: null, q: 'GENCLIK' }))).toEqual(['genclik'])
    expect(adlar(medreseleriSuz(HEPSI, { ilce: null, q: 'halkasi' }))).toEqual(['hekimhan'])
    expect(adlar(medreseleriSuz(HEPSI, { ilce: null, q: 'ISIKLI' }))).toEqual(['genclik'])
    expect(adlar(medreseleriSuz(HEPSI, { ilce: null, q: 'çavuşoğlu' }))).toEqual(['merkez'])
    expect(adlar(medreseleriSuz(HEPSI, { ilce: null, q: 'İŞİK' }))).toEqual(['genclik'])
  })

  it('mahalle ve çok sözcük: hepsi geçmeli', () => {
    expect(adlar(medreseleriSuz(HEPSI, { ilce: null, q: 'yesilyurt carsi' }))).toEqual(['yesilyurt'])
    expect(adlar(medreseleriSuz(HEPSI, { ilce: null, q: 'yesilyurt hekimhan' }))).toEqual([])
  })

  it('ilçe filtresiyle birlikte çalışır', () => {
    expect(adlar(medreseleriSuz(HEPSI, { ilce: 'yesilyurt', q: 'genc' }))).toEqual(['genclik'])
    expect(adlar(medreseleriSuz(HEPSI, { ilce: 'hekimhan', q: 'genc' }))).toEqual([])
    expect(adlar(medreseleriSuz(HEPSI, { ilce: 'yesilyurt', q: '' }))).toEqual(['yesilyurt', 'genclik'])
  })

  it('boş ve yalnızca noktalama aramada hepsi; sayfa dilindeki ilçe adı da aranır', () => {
    expect(medreseleriSuz(HEPSI, { ilce: null, q: '  ' })).toHaveLength(4)
    expect(medreseleriSuz(HEPSI, { ilce: null, q: '...' })).toHaveLength(4)
    expect(adlar(medreseleriSuz(HEPSI, { ilce: null, q: 'central' }, (kod) => (kod === 'battalgazi' ? 'Central' : null)))).toEqual(['merkez'])
  })
})

describe('yakinSirala', () => {
  it('km artan; eşitte özgün sıra', () => {
    const km = new Map([
      ['yesilyurt', 3],
      ['merkez', 1],
      ['genclik', 3],
    ])
    expect(adlar(yakinSirala([MERKEZ, YESILYURT, GENCLIK], km))).toEqual(['merkez', 'yesilyurt', 'genclik'])
  })

  it('yuvarlanmış km eşitse sunucunun gerçek mesafe sırası (Map ekleme sırası) belirler', () => {
    // İkisi de "1 km'den yakın" (0); sunucu genclik'i daha yakın bulmuştur, kart sırası ise yesilyurt önde.
    const km = new Map([
      ['genclik', 0],
      ['yesilyurt', 0],
    ])
    expect(adlar(yakinSirala([YESILYURT, GENCLIK], km))).toEqual(['genclik', 'yesilyurt'])
  })

  it('konumsuz ve sonuçta olmayanlar sonda, özgün sırayla', () => {
    const km = new Map([['genclik', 7]])
    expect(adlar(yakinSirala(HEPSI, km))).toEqual(['genclik', 'merkez', 'yesilyurt', 'hekimhan'])
  })

  it('km yoksa sıra değişmez ve girdi değişmez', () => {
    const girdi = [...HEPSI]
    expect(adlar(yakinSirala(girdi, null))).toEqual(adlar(HEPSI))
    expect(girdi).toEqual(HEPSI)
  })
})
