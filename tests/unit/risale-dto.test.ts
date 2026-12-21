import { describe, expect, it, vi } from 'vitest'
import { toPublicEser, toPublicRisale } from '@/lib/public-dto'
import { SIMGE_SECENEKLERI } from '@/lib/simgeler'

// docs/06 → "Herkese açık veri dönüştürücüleri": Risale-i Nur sayfası ve eser tanıtımı.
const lexical = (...metinler: string[]) => ({
  root: { type: 'root', children: metinler.map((m) => ({ type: 'paragraph', children: [{ type: 'text', text: m, format: 0 }] })) },
})
const BOS = {
  heroLead: null,
  whatIs: null,
  facts: [],
  topicsLead: null,
  topics: [],
  bio: null,
  lifeEvents: [],
  historyLead: null,
  history: [],
  sourcesNote: null,
  startersTip: null,
  joinSteps: [],
  seo: { title: null, description: null, image: null },
  ceviriNotu: false,
  ceviriTamam: [],
}

describe('toPublicRisale', () => {
  it('belge yoksa veya boşsa boş DTO döner (her dilde)', () => {
    for (const dil of ['tr', 'en', 'ar', 'ku', 'zza'] as const) {
      expect(toPublicRisale(null, dil)).toEqual({ ...BOS, ceviriNotu: false })
    }
    expect(toPublicRisale({}, 'tr')).toEqual(BOS)
    expect(toPublicRisale({}, 'en')).toEqual({ ...BOS, ceviriNotu: true })
  })

  it('gövdeler Lexical ağacına çevrilir; yalnızca boş paragraf içeren dil Türkçeye düşer', () => {
    const d = toPublicRisale({ whatIs: { tr: lexical('Bir', 'İki') }, bio: { tr: lexical('Hayat'), en: lexical('') } }, 'en')
    expect(d.whatIs?.lang).toBe('tr')
    expect(d.whatIs?.text).toHaveLength(2)
    expect(d.whatIs?.text[0]).toMatchObject({ tur: 'paragraf' })
    expect(d.bio?.lang).toBe('tr')
    expect(JSON.stringify(d)).not.toContain('"version"')
  })

  it('izin listesi: bilinmeyen alanlar ve kimlikler çıktıya girmez', () => {
    const d = toPublicRisale({ id: 7, secret: 'x', heroLead: { tr: 'Giriş' }, facts: [{ id: 'a', label: { tr: 'L' }, value: { tr: 'V' }, ek: 1 }] }, 'tr')
    expect(Object.keys(d).sort()).toEqual(Object.keys(BOS).sort())
    expect(d.facts[0]).toEqual({ icon: 'user', label: { text: 'L', lang: 'tr' }, value: { text: 'V', lang: 'tr' } })
    expect(JSON.stringify(d)).not.toContain('secret')
  })

  it('bilgi kutusu: simge boş veya geçersizse sıraya göre öntanımlı; geçerli simge korunur; etiketi ya da değeri boş satır düşer', () => {
    const satir = (extra: object = {}) => ({ label: { tr: 'L' }, value: { tr: 'V' }, ...extra })
    const d = toPublicRisale({ facts: [satir(), satir({ icon: 'pin' }), satir({ icon: 'yok' }), satir(), { label: { tr: 'Yalnız etiket' } }, { value: { tr: 'Yalnız değer' } }] }, 'tr')
    expect(d.facts.map((f) => f.icon)).toEqual(['user', 'pin', 'book', 'lamp'])
  })

  it('tarihçe: yer ve simge isteğe bağlı (öntanımlı konum); başlığı boş durak düşer; yıl aralığı kırpılır', () => {
    const d = toPublicRisale(
      {
        history: [
          { years: ' 1926 ', place: { tr: 'Barla' }, title: { tr: 'Başlıyor' }, text: { tr: 'Metin' } },
          { years: '1935–1943', title: { tr: 'Yersiz' }, icon: 'globe' },
          { years: '1940', title: { tr: '' }, text: { tr: 'Başlıksız' } },
        ],
      },
      'tr',
    )
    expect(d.history).toHaveLength(2)
    expect(d.history[0]).toMatchObject({ years: '1926', icon: 'pin', place: { text: 'Barla', lang: 'tr' } })
    expect(d.history[1]).toMatchObject({ years: '1935–1943', icon: 'globe', place: null, text: null })
  })

  it('hayat olayı: metni boşsa düşer; konu: başlığı boşsa düşer, simge yoksa kitap', () => {
    const d = toPublicRisale(
      { lifeEvents: [{ year: '1877', text: { tr: 'Doğdu' } }, { year: '1900', text: {} }], topics: [{ title: { tr: 'Konu' } }, { icon: 'star', text: { tr: 'Başlıksız' } }] },
      'tr',
    )
    expect(d.lifeEvents).toEqual([{ year: '1877', text: { text: 'Doğdu', lang: 'tr' } }])
    expect(d.topics).toEqual([{ icon: 'book', title: { text: 'Konu', lang: 'tr' }, text: null }])
  })

  it('eksik çeviri Türkçeye düşer ve lang işaretiyle gelir', () => {
    const d = toPublicRisale({ heroLead: { tr: 'Türkçe', en: 'English' }, sourcesNote: { tr: 'Kaynak' }, joinSteps: [{ title: { tr: 'Adım', en: 'Step' }, text: { tr: 'Metin' } }] }, 'en')
    expect(d.heroLead).toEqual({ text: 'English', lang: 'en' })
    expect(d.sourcesNote).toEqual({ text: 'Kaynak', lang: 'tr' })
    expect(d.joinSteps[0]).toEqual({ title: { text: 'Step', lang: 'en' }, text: { text: 'Metin', lang: 'tr' } })
  })

  it('çeviri notu: Türkçede false; başka dilde yalnızca durum "tamam" ise false', () => {
    expect(toPublicRisale({ translationStatus: { en: 'eksik' } }, 'tr').ceviriNotu).toBe(false)
    expect(toPublicRisale({ translationStatus: { en: 'tamam' } }, 'en').ceviriNotu).toBe(false)
    expect(toPublicRisale({ translationStatus: { en: 'taslak' } }, 'en').ceviriNotu).toBe(true)
    expect(toPublicRisale({}, 'ku').ceviriNotu).toBe(true)
  })

  it('bozuk veri çökmez: dizi olmayan listeler ve sayı değerli metinler yok sayılır', () => {
    const d = toPublicRisale({ facts: 'bozuk', topics: 5, history: [null, 'x', { title: { tr: 123 } }], heroLead: { tr: 42 }, lifeEvents: { a: 1 } }, 'tr')
    expect(d.facts).toEqual([])
    expect(d.topics).toEqual([])
    expect(d.history).toEqual([])
    expect(d.heroLead).toBeNull()
    expect(d.lifeEvents).toEqual([])
  })

  it('SEO alanları dile göre çözülür', () => {
    const d = toPublicRisale({ meta: { title: { tr: 'Başlık', en: 'Title' }, description: { tr: 'Açıklama' } } }, 'en')
    expect(d.seo).toEqual({ title: { text: 'Title', lang: 'en' }, description: { text: 'Açıklama', lang: 'tr' }, image: null })
  })

  it('bozuk zengin metin ağacı boş gövdeye düşer, sayfa çökmez', () => {
    const hata = vi.spyOn(console, 'error').mockImplementation(() => {})
    const d = toPublicRisale({ whatIs: { tr: { root: { type: 'root', children: 'bozuk' } } } }, 'tr')
    expect(d.whatIs).toBeNull()
    hata.mockRestore()
  })
})

describe('simge listesi', () => {
  it('tasarımdaki bilgi, yer ve kitle çipi simgeleri seçilebilir', () => {
    for (const ad of ['user', 'cal', 'book', 'lamp', 'pin', 'globe', 'grad', 'star', 'users']) expect(SIMGE_SECENEKLERI).toContain(ad)
  })
})

describe('toPublicEser · kitle simgesi', () => {
  const eser = (extra: object = {}) => toPublicEser({ kind: 'baslangic', name: { tr: 'Haşir' }, ...extra }, 'tr')

  it('geçerli simge korunur; boş, geçersiz veya yoksa null (bileşen sıraya göre öntanımlı verir)', () => {
    expect(eser({ audienceIcon: 'lamp' })?.audienceIcon).toBe('lamp')
    expect(eser({ audienceIcon: 'user' })?.audienceIcon).toBe('user')
    expect(eser({ audienceIcon: 'yok' })?.audienceIcon).toBeNull()
    expect(eser({ audienceIcon: '' })?.audienceIcon).toBeNull()
    expect(eser()?.audienceIcon).toBeNull()
  })

  it('adı olmayan eser düşer; renk yoksa c1', () => {
    expect(toPublicEser({ kind: 'eser', name: {} }, 'tr')).toBeNull()
    expect(eser()?.coverColor).toBe('c1')
  })
})
