import { describe, expect, it } from 'vitest'
import type { PublicDers } from '@/lib/public-dto'
import { siradakiOturumlar } from '@/lib/ders-takvimi'
import {
  ayAraligiMetni,
  dersKartiVerisi,
  dersTakvimAdresi,
  donemlikZamanMetni,
  haftaAraligiMetni,
  oturumGunAnahtari,
  rozetParcalari,
  tumuTakvimYolu,
} from '../../src/sections/home/ders-verisi'

const gorsel = (url: string) => ({ url, alt: 'alt', width: 10, height: 10, focalX: 20, focalY: 30 })

function ders(ek: Partial<PublicDers> = {}): PublicDers {
  return {
    id: '7',
    slug: 'risale-i-nurda-iman',
    previousSlugs: ['eski-ad'],
    title: { text: 'Risale-i Nur\'da İman', lang: 'tr' },
    type: 'umumi',
    period: 'haftalik',
    day: 'sal',
    time: '20.00',
    date: null,
    startDate: null,
    endDate: null,
    timeText: null,
    durationText: null,
    madrasa: { slug: 'vakif-merkezi', name: { text: 'Vakıf Merkezi', lang: 'tr' }, district: 'battalgazi', districtName: 'Battalgazi', neighborhood: 'X', photo: gorsel('/medrese.webp') },
    placeText: null,
    book: { text: 'gizli kitap', lang: 'tr' },
    teacher: 'Gizli Hoca',
    exceptions: [{ date: '2026-10-29', status: 'moved', newDate: '2026-10-30', newTime: '19.30', note: { text: '29 Ekim yerine', lang: 'tr' } }],
    image: null,
    featuredEvent: false,
    ...ek,
  }
}

describe('dersKartiVerisi', () => {
  it('yalnızca izin listesindeki alanları taşır; istisna notu, hoca, kitap ve eski adlar gitmez', () => {
    const v = dersKartiVerisi(ders())
    expect(Object.keys(v).sort()).toEqual(
      ['date', 'day', 'durationText', 'endDate', 'exceptions', 'gorsel', 'baslikDili', 'madrasaSlug', 'period', 'slug', 'startDate', 'time', 'timeText', 'title', 'type', 'yerEtiketi'].sort(),
    )
    expect(v.exceptions).toEqual([{ date: '2026-10-29', status: 'moved', newDate: '2026-10-30', newTime: '19.30', note: null }])
    expect(JSON.stringify(v)).not.toMatch(/Gizli|gizli|eski-ad|lang/)
  })

  it('yer etiketi medrese adı + ilçe; placeText varsa o', () => {
    expect(dersKartiVerisi(ders()).yerEtiketi).toBe('Vakıf Merkezi · Battalgazi')
    expect(dersKartiVerisi(ders({ placeText: { text: 'Malatya geneli', lang: 'tr' } })).yerEtiketi).toBe('Malatya geneli')
  })

  it('görsel: dersin görseli, yoksa medresenin ilk fotoğrafı, yoksa null', () => {
    expect(dersKartiVerisi(ders({ image: gorsel('/ders.webp') })).gorsel).toEqual({ url: '/ders.webp', alt: 'alt', focalX: 20, focalY: 30 })
    expect(dersKartiVerisi(ders()).gorsel?.url).toBe('/medrese.webp')
    expect(dersKartiVerisi(ders({ madrasa: null })).gorsel).toBeNull()
    expect(dersKartiVerisi(ders({ madrasa: null })).madrasaSlug).toBeNull()
  })

  it('oturum hesabına girer: taşınan oturum yeni gününde', () => {
    const v = dersKartiVerisi(ders({ day: 'per', time: '19.30' }))
    const liste = siradakiOturumlar([v], new Date('2026-10-27T16:28:00+03:00'), { donem: 'haftalik' })
    expect(liste.map((o) => `${o.gun} ${o.saat}`)).toEqual(['2026-10-30 19.30'])
  })
})

describe('yardımcılar', () => {
  it('gün anahtarı ve rozet', () => {
    expect(oturumGunAnahtari('2026-10-27')).toBe('sal')
    expect(oturumGunAnahtari('2026-11-01')).toBe('paz')
    expect(rozetParcalari('2026-10-27', 'tr')).toEqual({ gun: '27', ay: 'Ekim' })
  })

  it('hafta aralığı metni', () => {
    expect(haftaAraligiMetni('2026-10-26', '2026-11-01', 'tr')).toBe('26 Ekim – 1 Kasım 2026')
    expect(haftaAraligiMetni('2026-11-02', '2026-11-08', 'tr')).toBe('2 – 8 Kasım 2026')
    expect(haftaAraligiMetni('2026-12-28', '2027-01-03', 'tr')).toBe('28 Aralık 2026 – 3 Ocak 2027')
  })

  it('ay aralığı metni', () => {
    const an = new Date('2026-10-27T16:28:00+03:00')
    expect(ayAraligiMetni(['2026-11-08', '2026-11-22'], an, 'tr')).toBe('Kasım 2026')
    expect(ayAraligiMetni(['2026-11-29', '2026-12-06'], an, 'tr')).toBe('Kasım – Aralık 2026')
    expect(ayAraligiMetni(['2026-12-20', '2027-01-03'], an, 'tr')).toBe('Aralık 2026 – Ocak 2027')
    expect(ayAraligiMetni([], an, 'tr')).toBe('Ekim 2026')
  })

  it('takvim adresi: dönemlikte tarih parametresi yok', () => {
    expect(dersTakvimAdresi({ gun: '2026-10-27', ders: { slug: 'a-b', period: 'haftalik' } })).toBe('/api/takvim/ders-a-b.ics?tarih=2026-10-27')
    expect(dersTakvimAdresi({ gun: '2026-11-22', ders: { slug: 'a-b', period: 'donemlik' } })).toBe('/api/takvim/ders-a-b.ics')
  })

  it('takvim adresi: Türkçe dışındaki dilde ?dil= eklenir', () => {
    expect(dersTakvimAdresi({ gun: '2026-10-27', ders: { slug: 'a-b', period: 'haftalik' } }, 'en')).toBe('/api/takvim/ders-a-b.ics?tarih=2026-10-27&dil=en')
    expect(dersTakvimAdresi({ gun: '2026-11-22', ders: { slug: 'a-b', period: 'donemlik' } }, 'ar')).toBe('/api/takvim/ders-a-b.ics?dil=ar')
    expect(dersTakvimAdresi({ gun: '2026-10-27', ders: { slug: 'a-b', period: 'haftalik' } }, 'tr')).toBe('/api/takvim/ders-a-b.ics?tarih=2026-10-27')
    expect(tumuTakvimYolu('tr')).toBe('/api/takvim/tumu.ics')
    expect(tumuTakvimYolu('zza')).toBe('/api/takvim/tumu.ics?dil=zza')
  })

  it('dönemlik zaman metni boş parçaları atlar', () => {
    expect(donemlikZamanMetni({ timeText: 'Hafta sonları', durationText: '12 hafta' })).toBe('Hafta sonları · 12 hafta')
    expect(donemlikZamanMetni({ timeText: null, durationText: ' 12 hafta ' })).toBe('12 hafta')
    expect(donemlikZamanMetni({ timeText: null, durationText: null })).toBeNull()
  })
})
