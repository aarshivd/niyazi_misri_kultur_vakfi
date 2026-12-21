import { describe, expect, it } from 'vitest'
import type { GunAnahtari } from '@/lib/ders-takvimi'
import {
  AYLIK_DONEMLIK_EN_FAZLA,
  aylikDonemlikListe,
  galeriVarMi,
  haftalikSatirlar,
  hizmetSatirlari,
  iletisimVarMi,
  medreseDersleri,
  panelEylemleri,
  paylasimBasligi,
} from '@/sections/medreseler/panel-verisi'
import { AN, ders, kart } from './medreseler-fixture'

const an = new Date(AN) // Salı 27 Ekim 2026; hafta 26 Ekim – 1 Kasım

const GUNLER: Record<GunAnahtari, string> = { pzt: 'Pazartesi', sal: 'Salı', car: 'Çarşamba', per: 'Perşembe', cum: 'Cuma', cmt: 'Cumartesi', paz: 'Pazar' }
const gunAdi = (g: GunAnahtari) => GUNLER[g]
const TURLER: Record<string, string> = { mahalle: 'Mahalle Dersi', umumi: 'Umumi Ders', kuran: "Kur'an-ı Kerim" }
const metinler = { turAdi: (t: string) => TURLER[t] ?? null, gunAdi, ziyaretAdi: 'Sohbet ve ziyaret' }

describe('medreseDersleri', () => {
  it('yalnızca medresenin dersleri', () => {
    const liste = [ders({ slug: 'a', madrasaSlug: 'merkez' }), ders({ slug: 'b', madrasaSlug: 'darende' }), ders({ slug: 'c', madrasaSlug: null })]
    expect(medreseDersleri(liste, 'merkez').map((d) => d.slug)).toEqual(['a'])
  })
})

describe('haftalikSatirlar', () => {
  it('her zaman 7 satır, Pazartesi…Pazar; dersi olmayan gün boş', () => {
    const s = haftalikSatirlar([ders({ day: 'sal' })], an)
    expect(s.map((x) => x.gun)).toEqual(['pzt', 'sal', 'car', 'per', 'cum', 'cmt', 'paz'])
    expect(s.filter((x) => x.oturumlar.length > 0).map((x) => x.gun)).toEqual(['sal'])
    expect(haftalikSatirlar([], an)).toHaveLength(7)
    expect(haftalikSatirlar([], an).every((x) => x.oturumlar.length === 0)).toBe(true)
  })

  it('oturum: saat, başlık (dil işaretli) ve okunan eser', () => {
    const [, sal] = haftalikSatirlar(
      [ders({ title: { text: 'Risale-i Nur' }, baslikDili: 'tr', kitap: { text: 'Sözler', lang: 'tr' } })],
      an,
    )
    expect(sal?.oturumlar).toEqual([{ anahtar: 'ornek-ders-2026-10-27', saat: '20.00', baslik: { text: 'Risale-i Nur', lang: 'tr' }, kitap: { text: 'Sözler', lang: 'tr' } }])
  })

  it('aynı gündeki oturumlar saate göre', () => {
    const s = haftalikSatirlar([ders({ slug: 'gec', time: '21.00' }), ders({ slug: 'erken', time: '10.00' })], an)
    expect(s[1]?.oturumlar.map((o) => o.saat)).toEqual(['10.00', '21.00'])
  })

  it('bu haftanın istisnaları: iptal günü boşaltır, taşınan oturum yeni gün ve saatte görünür', () => {
    const iptal = ders({
      slug: 'per',
      day: 'per',
      time: '19.30',
      exceptions: [{ date: '2026-10-29', status: 'cancelled', newDate: null, newTime: null, note: null }],
    })
    const tasinan = ders({
      slug: 'sal',
      day: 'sal',
      time: '20.00',
      exceptions: [{ date: '2026-10-27', status: 'moved', newDate: '2026-10-30', newTime: '19.30', note: null }],
    })
    const s = haftalikSatirlar([iptal, tasinan], an)
    const g = (k: GunAnahtari) => s.find((x) => x.gun === k)?.oturumlar ?? []
    expect(g('per')).toEqual([])
    expect(g('sal')).toEqual([])
    expect(g('cum').map((o) => [o.anahtar, o.saat])).toEqual([['sal-2026-10-30', '19.30']])
  })

  it('geçmiş istisna bu haftayı etkilemez; aylık ve dönemlik dersler haftalık programda yok', () => {
    const eski = ders({ exceptions: [{ date: '2026-10-20', status: 'cancelled', newDate: null, newTime: null, note: null }] })
    expect(haftalikSatirlar([eski], an)[1]?.oturumlar).toHaveLength(1)
    const aylik = ders({ period: 'aylik', day: null, date: '2026-10-28', time: '14.00' })
    expect(haftalikSatirlar([aylik], an).every((x) => x.oturumlar.length === 0)).toBe(true)
  })
})

describe('hizmetSatirlari', () => {
  const bos = kart({ slug: 'merkez', district: 'battalgazi' })

  it('services alanı doluysa o kullanılır (ziyaret satırı eklenmez, dersler yok sayılır)', () => {
    const dolu = kart({
      slug: 'merkez',
      district: 'battalgazi',
      services: [{ name: { text: 'Haftalık umumi ders', lang: 'tr' }, time: { text: 'Salı 20.00', lang: 'tr' } }, { name: { text: 'Gençlere yönlendirme', lang: 'en' }, time: null }],
      visitingHours: { text: 'Her gün', lang: 'tr' },
    })
    expect(hizmetSatirlari(dolu, [ders()], metinler)).toEqual([
      { ad: { text: 'Haftalık umumi ders', lang: 'tr' }, zaman: { text: 'Salı 20.00', lang: 'tr' } },
      { ad: { text: 'Gençlere yönlendirme', lang: 'en' }, zaman: null },
    ])
  })

  it('boşsa haftalık derslerden türetilir: "Mahalle Dersi · Çarşamba 19.30", gün sırasıyla', () => {
    const dersler = [ders({ slug: 'cum', day: 'cum', time: '19:30', type: 'genclik', title: { text: 'Gençlik Buluşması' } }), ders({ slug: 'car', day: 'car', time: '19.30' })]
    expect(hizmetSatirlari(bos, dersler, metinler)).toEqual([
      { ad: { text: 'Mahalle Dersi' }, zaman: { text: 'Çarşamba 19.30' } },
      // bilinmeyen tür etiketi → ders başlığı
      { ad: { text: 'Gençlik Buluşması', lang: 'tr' }, zaman: { text: 'Cuma 19.30' } },
    ])
  })

  it('aynı ad ve zaman tek satır; aylık ve dönemlik dersler hizmet sayılmaz', () => {
    const dersler = [ders({ slug: 'a' }), ders({ slug: 'b' }), ders({ slug: 'c', period: 'aylik', day: null, date: '2026-11-08' })]
    expect(hizmetSatirlari(bos, dersler, metinler)).toHaveLength(1)
  })

  it('türetilirken sona "Sohbet ve ziyaret · <saatler>" eklenir; ziyaret saati yoksa satır yok', () => {
    const ziyaretli = kart({ slug: 'merkez', district: 'battalgazi', visitingHours: { text: '[Ziyaret saatleri]', lang: 'tr' } })
    const s = hizmetSatirlari(ziyaretli, [ders()], metinler)
    expect(s.at(-1)).toEqual({ ad: { text: 'Sohbet ve ziyaret' }, zaman: { text: '[Ziyaret saatleri]', lang: 'tr' } })
    expect(hizmetSatirlari(bos, [ders()], metinler).some((x) => x.ad.text === 'Sohbet ve ziyaret')).toBe(false)
  })

  it('ders de ziyaret de yoksa boş', () => {
    expect(hizmetSatirlari(bos, [], metinler)).toEqual([])
  })
})

describe('aylikDonemlikListe', () => {
  const aylik = ders({ slug: 'aylik', title: { text: 'Aylık Umumi Ders' }, period: 'aylik', day: null, date: '2026-11-08', time: '14.00', type: 'umumi' })
  const donemlik = ders({ slug: 'donem', title: { text: 'Kış Dönemi' }, period: 'donemlik', day: null, time: null, startDate: '2026-11-07', timeText: 'Hafta sonları', durationText: '12 hafta' })

  it('aylık oturum "Pazar · 14.00", dönemlik "Cumartesi · Hafta sonları" (tasarım); tarihe göre', () => {
    const l = aylikDonemlikListe([aylik, donemlik], an, gunAdi)
    expect(l.map((o) => [o.gun, o.baslik.text])).toEqual([
      ['2026-11-07', 'Kış Dönemi'],
      ['2026-11-08', 'Aylık Umumi Ders'],
    ])
    expect(l[0]?.parcalar.map((p) => p.text)).toEqual(['Cumartesi', 'Hafta sonları'])
    expect(l[1]?.parcalar.map((p) => p.text)).toEqual(['Pazar', '14.00'])
  })

  it('haftalık ders, bitmiş dönemlik ve 60 günden uzak aylık listede yok; hiç yoksa boş', () => {
    const bitmis = ders({ slug: 'bitmis', period: 'donemlik', day: null, startDate: '2026-01-10', endDate: '2026-03-01' })
    const uzak = ders({ slug: 'uzak', period: 'aylik', day: null, date: '2027-03-07' })
    expect(aylikDonemlikListe([ders(), bitmis, uzak], an, gunAdi)).toEqual([])
    expect(aylikDonemlikListe([], an, gunAdi)).toEqual([])
  })

  it('geçmiş saatli aylık oturum elenir; dönemlikte zaman metni yoksa gün adı', () => {
    const gecmis = ders({ slug: 'g', period: 'aylik', day: null, date: '2026-10-27', time: '10.00' })
    const metinsiz = ders({ slug: 'm', period: 'donemlik', day: null, startDate: '2026-11-07' })
    const l = aylikDonemlikListe([gecmis, metinsiz], an, gunAdi)
    expect(l).toHaveLength(1)
    expect(l[0]?.parcalar).toEqual([{ text: 'Cumartesi' }])
  })

  it('en fazla sabit sayıda satır', () => {
    const cok = Array.from({ length: 12 }, (_, i) => ders({ slug: `d${i}`, period: 'donemlik', day: null, startDate: `2026-11-${String(10 + i).padStart(2, '0')}` }))
    expect(aylikDonemlikListe(cok, an, gunAdi)).toHaveLength(AYLIK_DONEMLIK_EN_FAZLA)
  })
})

describe('panelEylemleri', () => {
  it('harita yalnızca konum varsa ve yalnızca sunucu yönlendirmesine gider', () => {
    expect(panelEylemleri(kart({ slug: 'merkez', district: 'battalgazi', hasLocation: true })).haritaHref).toBe('/api/harita/merkez')
    expect(panelEylemleri(kart({ slug: 'merkez', district: 'battalgazi' })).haritaHref).toBeNull()
  })

  it('numara yoksa Ara ve WhatsApp gizli (genel hatta düşmez); yer tutucu görünür ama bağlantısız', () => {
    const yok = panelEylemleri(kart({ slug: 'a', district: 'kale' }))
    expect([yok.telVar, yok.waVar]).toEqual([false, false])
    const yerTutucu = panelEylemleri(kart({ slug: 'a', district: 'kale', phone: '[Telefon]', whatsapp: '[Telefon]' }))
    expect([yerTutucu.telVar, yerTutucu.telHref, yerTutucu.waVar, yerTutucu.waHref]).toEqual([true, null, true, null])
    const dolu = panelEylemleri(kart({ slug: 'a', district: 'kale', phone: '+905329998877', whatsapp: '+905329998877' }))
    expect(dolu.telHref).toBe('tel:+905329998877')
    expect(dolu.waHref).toContain('https://wa.me/905329998877')
  })
})

describe('küçük kurallar', () => {
  it('paylaşım başlığı "<ad> · <vakıf>"', () => {
    expect(paylasimBasligi('Darende Medresesi', 'Vakıf')).toBe('Darende Medresesi · Vakıf')
  })

  it('galeri en az 2 fotoğrafta', () => {
    expect([0, 1, 2, 5].map(galeriVarMi)).toEqual([false, false, true, true])
  })

  it('iletişim bölümü: hiçbir satır yoksa çizilmez', () => {
    expect(iletisimVarMi({ ad: '', telefon: null, ziyaret: null })).toBe(false)
    expect(iletisimVarMi({ ad: '', telefon: '[Telefon]', ziyaret: null })).toBe(true)
    expect(iletisimVarMi({ ad: '', telefon: null, ziyaret: { text: 'x', lang: 'tr' } })).toBe(true)
  })
})
