import { describe, expect, it } from 'vitest'
import { ILCELER } from '@/lib/ilceler'
import geo from '@/lib/geo/malatya-ilceler.json'
import type { PublicMedrese } from '@/lib/public-dto'
import {
  adresSatiri,
  genelWaNumarasi,
  gorunenMedreseler,
  HARITA_ILCELERI,
  ilceNoktalari,
  medreseSatirlari,
} from '@/sections/home/medrese-verisi'

function medrese(ek: Partial<PublicMedrese> & { slug: string; district: string }): PublicMedrese {
  return {
    previousSlugs: [],
    name: { text: `Medrese ${ek.slug}`, lang: 'tr' },
    districtName: ek.district,
    neighborhood: '',
    photos: [],
    about: null,
    cardTag: null,
    cardTime: null,
    services: [],
    contactName: '',
    phone: '',
    whatsapp: '',
    visitingHours: null,
    hasLocation: false,
    order: 0,
    ...ek,
  }
}

const ayarlar = { contact: { phone: '+905321112233', whatsapp: '+905324445566', email: '' } }
const bosAyarlar = { contact: { phone: '', whatsapp: '', email: '' } }
const mesaj = (ad: string) => `Merhaba ${ad}`

describe('harita verisi', () => {
  it('harita ilçe kodları ILCELER ile birebir aynıdır', () => {
    expect([...Object.keys(geo.districts)].sort()).toEqual(ILCELER.map((i) => i.value).sort())
    expect(HARITA_ILCELERI).toHaveLength(13)
  })
})

describe('medreseSatirlari', () => {
  it('medrese numarası varsa onu, yoksa genel hattı kullanır', () => {
    const [kendi, genel] = medreseSatirlari(
      [
        medrese({ slug: 'a', district: 'darende', phone: '0 (532) 999 88 77', whatsapp: '+905329998877' }),
        medrese({ slug: 'b', district: 'kale' }),
      ],
      ayarlar,
      mesaj,
    )
    expect(kendi!.telHref).toBe('tel:+905329998877')
    expect(kendi!.waHref).toBe(`https://wa.me/905329998877?text=${encodeURIComponent('Merhaba Medrese a')}`)
    expect(genel!.telHref).toBe('tel:+905321112233')
    expect(genel!.waHref).toBe(`https://wa.me/905324445566?text=${encodeURIComponent('Merhaba Medrese b')}`)
  })

  it('hiçbir numara yoksa ya da yer tutucuysa bağlantı null olur', () => {
    const [m] = medreseSatirlari([medrese({ slug: 'a', district: 'kale', phone: '[Telefon]', whatsapp: '[Telefon]' })], bosAyarlar, mesaj)
    expect(m!.telHref).toBeNull()
    expect(m!.waHref).toBeNull()
  })

  it('koordinat ve açık adres taşımaz; yalnızca hasLocation geçer', () => {
    const [m] = medreseSatirlari([medrese({ slug: 'a', district: 'kale', hasLocation: true })], ayarlar, mesaj)
    expect(m!.hasLocation).toBe(true)
    expect(Object.keys(m!).sort()).toEqual(
      ['slug', 'name', 'district', 'districtName', 'neighborhood', 'cardTag', 'cardTime', 'hasLocation', 'telHref', 'waHref', 'telVar', 'waVar'].sort(),
    )
  })
})

describe('ilceNoktalari ve gorunenMedreseler', () => {
  const satirlar = medreseSatirlari(
    [
      medrese({ slug: 'm', district: 'battalgazi' }),
      medrese({ slug: 'y1', district: 'yesilyurt' }),
      medrese({ slug: 'y2', district: 'yesilyurt' }),
      medrese({ slug: 'd', district: 'darende' }),
      medrese({ slug: 'x', district: 'bilinmeyen' }),
    ],
    ayarlar,
    mesaj,
  )

  it('medresesi olan ilçeler nokta alır; battalgazi ve yesilyurt ayrıdır; bilinmeyen kod atlanır', () => {
    expect(ilceNoktalari(satirlar)).toEqual(['battalgazi', 'darende', 'yesilyurt'])
  })

  it('Tümü: ilk 3 (sıra korunur); ilçe seçiliyse o ilçenin tümü', () => {
    expect(gorunenMedreseler(satirlar, null).map((s) => s.slug)).toEqual(['m', 'y1', 'y2'])
    expect(gorunenMedreseler(satirlar, 'yesilyurt').map((s) => s.slug)).toEqual(['y1', 'y2'])
    expect(gorunenMedreseler(satirlar, 'battalgazi').map((s) => s.slug)).toEqual(['m'])
    expect(gorunenMedreseler(satirlar, 'kale')).toEqual([])
  })
})

describe('genelWaNumarasi ve adresSatiri', () => {
  it('genel WhatsApp numarasını normalize eder; yoksa null', () => {
    expect(genelWaNumarasi(ayarlar)).toBe('+905324445566')
    expect(genelWaNumarasi(bosAyarlar)).toBeNull()
  })
  it('mahalle boşsa yalnızca ilçe', () => {
    expect(adresSatiri('Zafer Mah.', 'Battalgazi')).toBe('Zafer Mah. · Battalgazi')
    expect(adresSatiri(null, 'Battalgazi')).toBe('Battalgazi')
  })
})
