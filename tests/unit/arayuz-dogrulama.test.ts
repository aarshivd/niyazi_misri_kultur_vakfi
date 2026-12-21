import { describe, expect, it } from 'vitest'
import { arayuzMetniDogrula } from '@/lib/arayuz-dogrulama'
import { adAlani, tumAnahtarlar, varsayilanMetin } from '@/lib/arayuz-varsayilanlari'
import { arayuzMetniSiniri } from '@/lib/icerik-sinirlari'
import { asenkronKayitKurallari, kayitKurallari } from '@/lib/denetim/kurallar'
import type { KuralBaglami } from '@/lib/denetim/tipler'

const SIMDI = '2026-10-27T13:28:00.000Z'
const kodlar = (deger: string, varsayilan: string) => arayuzMetniDogrula(deger, varsayilan).map((h) => `${h.seviye}:${h.kod}`)

describe('arayüz metni doğrulaması', () => {
  const SATIR = 'Sıradaki vakit: {name} {time}'
  const ZENGIN = 'İmsaka <b>{minutes} dk</b> kaldı'

  it('öntanımlının aynısı ve yer tutucuları koruyan yeni metin temiz', () => {
    expect(kodlar(SATIR, SATIR)).toEqual([])
    expect(kodlar('Bir sonraki vakit: {name} {time}', SATIR)).toEqual([])
    expect(kodlar('İmsaka <b>{minutes} dakika</b> var', ZENGIN)).toEqual([])
  })

  it('başta veya sonda boşluk engeldir', () => {
    expect(kodlar(' Bir sonraki: {name} {time}', SATIR)).toContain('engel:bosluk')
    expect(kodlar('Bir sonraki: {name} {time} ', SATIR)).toContain('engel:bosluk')
  })

  it('bozuk biçim engeldir (kapanmamış süslü parantez, kapanmamış etiket)', () => {
    expect(kodlar('Vakit: {name {time}', SATIR)).toContain('engel:bicim-gecersiz')
    expect(kodlar('İmsaka <b>{minutes} dk kaldı', ZENGIN)).toContain('engel:bicim-gecersiz')
  })

  it('eksik ve fazla yer tutucu engeldir; ileti adı söyler', () => {
    const eksik = arayuzMetniDogrula('Sıradaki vakit: {name}', SATIR)
    expect(eksik.map((h) => h.kod)).toContain('yer-tutucu-eksik')
    expect(eksik.find((h) => h.kod === 'yer-tutucu-eksik')?.mesaj).toContain('{time}')
    const fazla = arayuzMetniDogrula('Sıradaki vakit: {name} {time} {ek}', SATIR)
    expect(fazla.find((h) => h.kod === 'yer-tutucu-fazla')?.mesaj).toContain('{ek}')
  })

  it('zengin metin etiketi eksik veya fazlaysa engeldir', () => {
    expect(kodlar('İmsaka {minutes} dk kaldı', ZENGIN)).toContain('engel:etiket-eksik')
    expect(kodlar('Vakit: <i>{name}</i> {time}', SATIR)).toContain('engel:etiket-fazla')
  })

  it('düz metindeki < ve > engeldir; öntanımlıda varsa serbest', () => {
    expect(kodlar('Vakit: {name} {time} > yarın', SATIR)).toContain('engel:ayrac')
    expect(kodlar('Vakit < {name} {time}', SATIR)).toContain('engel:ayrac')
    expect(kodlar('Vakit > {name} {time}', 'Önceki > {name} {time}')).not.toContain('engel:ayrac')
  })

  it('plural değişken adı da denetlenir', () => {
    const v = '{count, plural, one {# ders} other {# ders}} var'
    expect(kodlar('{count, plural, one {# ders} other {# ders}} bulunuyor', v)).toEqual([])
    expect(kodlar('{sayi, plural, one {# ders} other {# ders}} var', v).sort()).toEqual(['engel:yer-tutucu-eksik', 'engel:yer-tutucu-fazla'])
  })

  it('uzunluk: önerilen aşılırsa uyarı, en fazla aşılırsa engel', () => {
    const v = 'Kayıt ve İletişim'
    const s = arayuzMetniSiniri(v.length)
    expect(kodlar('a'.repeat(s.onerilen), v)).toEqual([])
    expect(kodlar('a'.repeat(s.onerilen + 1), v)).toEqual(['uyari:uzunluk-onerilen'])
    expect(kodlar('a'.repeat(s.enFazla), v)).toEqual(['uyari:uzunluk-onerilen'])
    expect(kodlar('a'.repeat(s.enFazla + 1), v)).toEqual(['engel:uzunluk'])
  })

  it('her ileti eyleme dönük ve teknik terim içermez', () => {
    const hepsi = [
      ...arayuzMetniDogrula(' x {a', SATIR),
      ...arayuzMetniDogrula('Vakit: {name}', SATIR),
      ...arayuzMetniDogrula('a'.repeat(200), 'kısa'),
    ]
    expect(hepsi.length).toBeGreaterThan(0)
    for (const h of hepsi) {
      expect(h.mesaj).not.toMatch(/ICU|parser|syntax|slug/i)
      expect(h.mesaj.length).toBeGreaterThan(10)
    }
  })
})

describe('öntanımlı metinler', () => {
  it('dildeki metin, yoksa Türkçesi; olmayan anahtar undefined', () => {
    expect(varsayilanMetin('nav.home', 'tr')).toBe('Ana Sayfa')
    expect(varsayilanMetin('nav.home', 'en')).not.toBe('Ana Sayfa')
    expect(varsayilanMetin('nav.home', 'xx')).toBe('Ana Sayfa')
    expect(varsayilanMetin('yok.boyle.anahtar', 'tr')).toBeUndefined()
  })

  it('anahtarlar ad alanına göre ayrılır ve sıralıdır', () => {
    expect(adAlani('home.hero.lead')).toBe('home')
    const liste = tumAnahtarlar()
    expect(liste.length).toBeGreaterThan(100)
    expect([...liste].sort((a, b) => a.localeCompare(b, 'tr'))).toEqual(liste)
  })
})

describe('arayüz metni kayıt kuralı', () => {
  const baglam = (dil: string, digerler?: Record<string, string>): KuralBaglami => ({
    dil,
    simdi: SIMDI,
    yayindaki: null,
    ...(digerler ? { digerDiller: { veri: { value: digerler }, diller: Object.keys(digerler) } } : {}),
  })
  const kural = kayitKurallari['ui-texts']!

  it('anahtar yoksa veya değer boşsa bulgu yok', () => {
    expect(kural({ value: 'x' }, baglam('tr'))).toEqual([])
    expect(kural({ key: 'nav.home', value: '' }, baglam('tr'))).toEqual([])
    expect(kural({ key: 'yok.boyle', value: 'x {a' }, baglam('tr'))).toEqual([])
  })

  it('açık dilin metni denetlenir; bulgu alanı value', () => {
    const b = kural({ key: 'header.nextPrayerLabel', value: 'Sıradaki: {name}' }, baglam('tr'))
    expect(b.map((x) => x.kod)).toContain('arayuz-yer-tutucu-eksik')
    expect(b[0]?.alan).toBe('value')
    expect(b[0]?.dil).toBeUndefined()
  })

  it('diğer diller son taslaktan denetlenir ve bulgu o dili taşır', () => {
    const b = kural({ key: 'header.nextPrayerLabel', value: 'Sıradaki vakit: {name} {time}' }, baglam('tr', { en: 'Next prayer: {name}', ar: 'التالي {name} {time}' }))
    expect(b.filter((x) => x.dil === 'en').map((x) => x.kod)).toContain('arayuz-yer-tutucu-eksik')
    expect(b.filter((x) => x.dil === 'ar')).toEqual([])
    expect(b.filter((x) => x.dil === undefined)).toEqual([])
  })

  it('uyarı seviyesi uyarı olarak, engel engel olarak döner', () => {
    const v = varsayilanMetin('nav.home', 'tr')!
    const s = arayuzMetniSiniri(v.length)
    expect(kural({ key: 'nav.home', value: 'a'.repeat(s.onerilen + 1) }, baglam('tr')).map((x) => `${x.seviye}:${x.kod}`)).toEqual(['uyari:arayuz-uzunluk-onerilen'])
    expect(kural({ key: 'nav.home', value: 'a'.repeat(s.enFazla + 1) }, baglam('tr')).map((x) => `${x.seviye}:${x.kod}`)).toEqual(['engel:arayuz-uzunluk'])
  })

  it('asenkron tabloda ui-texts yok (yalnızca appearance)', () => {
    expect(Object.keys(asenkronKayitKurallari)).toEqual(['appearance'])
  })
})
