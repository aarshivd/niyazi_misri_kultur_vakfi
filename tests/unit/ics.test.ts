import ICAL from 'ical.js'
import { describe, expect, it } from 'vitest'
import { oturumTarihte, siradakiOturum } from '@/lib/ders-takvimi'
import { dersOlaylari, metinKacis, oturumOlayi, satirKatla, takvimMetni, utcBicimi, type IcsSecenek } from '@/lib/ics'
import type { PublicDers } from '@/lib/public-dto'

const SALI_AKSAM = new Date('2026-10-27T16:28:00+03:00') // tasarımın anı: Salı
const SECENEK: IcsSecenek = { dil: 'tr', siteUrl: 'https://niyazimisri.example', an: SALI_AKSAM, kitapSablonu: 'Okunan eser: {book}' }

function ders(ek: Partial<PublicDers> = {}): PublicDers {
  return {
    id: '7',
    slug: 'hekimhan-mahalle-dersi',
    previousSlugs: [],
    title: { text: 'Hekimhan Mahalle Dersi', lang: 'tr' },
    type: 'mahalle',
    period: 'haftalik',
    day: 'per',
    time: '19.30',
    date: null,
    startDate: null,
    endDate: null,
    timeText: null,
    durationText: null,
    madrasa: { slug: 'hekimhan', name: { text: 'Hekimhan Medresesi', lang: 'tr' }, district: 'hekimhan', districtName: 'Hekimhan', neighborhood: 'Merkez', photo: null },
    placeText: null,
    book: { text: 'Sözler', lang: 'tr' },
    teacher: null,
    exceptions: [{ date: '2026-10-29', status: 'moved', newDate: '2026-10-30', newTime: '19.30', note: { text: '29 Ekim yerine', lang: 'tr' } }],
    image: null,
    featuredEvent: false,
    ...ek,
  }
}

const olaylar = (d: PublicDers) => dersOlaylari(d, SECENEK)
const metin = (d: PublicDers) => takvimMetni(olaylar(d), SALI_AKSAM)

function ayristir(ics: string) {
  const takvim = new ICAL.Component(ICAL.parse(ics))
  return { takvim, olaylar: takvim.getAllSubcomponents('vevent') }
}
const zaman = (o: ICAL.Component, ad: string) => o.getFirstPropertyValue(ad) as ICAL.Time

describe('satirKatla', () => {
  it('75 oktetten kısa satıra dokunmaz', () => {
    expect(satirKatla('SUMMARY:Kısa')).toBe('SUMMARY:Kısa')
  })

  it('her fiziksel satır en çok 75 oktet; devam satırı tek boşlukla başlar; birleştirince özgün metin', () => {
    const satir = `DESCRIPTION:${'a'.repeat(200)}`
    const parcalar = satirKatla(satir).split('\r\n')
    expect(parcalar.length).toBeGreaterThan(2)
    for (const p of parcalar) expect(Buffer.byteLength(p, 'utf8')).toBeLessThanOrEqual(75)
    for (const p of parcalar.slice(1)) expect(p.startsWith(' ')).toBe(true)
    expect(parcalar.map((p, i) => (i === 0 ? p : p.slice(1))).join('')).toBe(satir)
  })

  it.each([
    ['ş', 'şğıİöüç'],
    ['Arapça', 'دروس الأحد في المدرسة'],
    ['emoji', '📅🕌'],
  ])('çok baytlı karakter bölünmez (%s)', (_ad, harfler) => {
    // Sınır her konuma denk gelsin diye ön ek uzunluğu tarılır.
    for (let on = 60; on < 80; on++) {
      const satir = `SUMMARY:${'x'.repeat(on)}${harfler.repeat(12)}`
      const parcalar = satirKatla(satir).split('\r\n')
      for (const p of parcalar) {
        expect(Buffer.byteLength(p, 'utf8')).toBeLessThanOrEqual(75)
        // Geçerli UTF-8: kodla-çöz-kodla gidiş dönüşü aynı metni verir (bölünmüş karakter U+FFFD olurdu).
        expect(Buffer.from(p, 'utf8').toString('utf8')).toBe(p)
        expect(p).not.toContain('�')
      }
      expect(parcalar.map((p, i) => (i === 0 ? p : p.slice(1))).join('')).toBe(satir)
    }
  })
})

describe('metinKacis', () => {
  it('ters eğik çizgi, noktalı virgül, virgül ve yeni satırı kaçırır', () => {
    expect(metinKacis('a\\b;c,d\ne\r\nf')).toBe('a\\\\b\\;c\\,d\\ne\\nf')
  })

  it('denetim karakterlerini atar', () => {
    expect(metinKacis('a\u0000b\u0007c')).toBe('abc')
  })
})

describe('utcBicimi', () => {
  it('19.30 İstanbul = 16.30 UTC', () => {
    expect(utcBicimi(new Date('2026-10-29T19:30:00+03:00'))).toBe('20261029T163000Z')
  })
})

describe('takvim gövdesi', () => {
  const ics = metin(ders())

  it('CRLF satır sonu; LF tek başına yok; sonunda CRLF', () => {
    expect(ics.endsWith('\r\n')).toBe(true)
    expect(ics.replace(/\r\n/g, '')).not.toMatch(/[\r\n]/)
  })

  it('başlık özellikleri', () => {
    const satirlar = ics.split('\r\n')
    expect(satirlar[0]).toBe('BEGIN:VCALENDAR')
    for (const s of ['VERSION:2.0', 'CALSCALE:GREGORIAN', 'METHOD:PUBLISH', 'X-WR-CALNAME:Niyazi Mısri Kültür Vakfı · Ders Programı']) {
      expect(satirlar).toContain(s)
    }
    expect(satirlar.some((s) => s.startsWith('PRODID:'))).toBe(true)
    expect(ics).not.toContain('X-WR-TIMEZONE')
    expect(ics).not.toContain('TZID')
  })

  it('her fiziksel satır en çok 75 oktet', () => {
    const uzun = ders({ title: { text: 'Çok uzun bir ders adı '.repeat(8), lang: 'tr' }, book: { text: 'Şuâlar, Lem’alar; Mektubat\nİşârâtü’l-İ’câz'.repeat(3), lang: 'tr' } })
    for (const s of metin(uzun).split('\r\n')) expect(Buffer.byteLength(s, 'utf8')).toBeLessThanOrEqual(75)
  })

  it('ical.js ile ayrışır ve tarih damgası sabit ana eşittir', () => {
    const { takvim, olaylar: ev } = ayristir(ics)
    expect(takvim.getFirstPropertyValue('version')).toBe('2.0')
    expect(ev).toHaveLength(2)
    expect(zaman(ev[0] as ICAL.Component, 'dtstamp').toJSDate().toISOString()).toBe('2026-10-27T13:28:00.000Z')
  })
})

describe('haftalık ders (Hekimhan, seed)', () => {
  const { olaylar: ev } = ayristir(metin(ders()))
  const [tekrarli, tasinan] = ev as [ICAL.Component, ICAL.Component]

  it('tek VEVENT + RRULE:FREQ=WEEKLY;BYDAY=TH; DTSTART bu haftanın perşembesi 19.30 (= 16.30Z)', () => {
    const kural = tekrarli.getFirstPropertyValue('rrule') as ICAL.Recur
    expect(kural.freq).toBe('WEEKLY')
    expect(kural.getComponent('BYDAY')).toEqual(['TH'])
    expect(zaman(tekrarli, 'dtstart').toJSDate().toISOString()).toBe('2026-10-29T16:30:00.000Z')
    expect(zaman(tekrarli, 'dtend').toJSDate().toISOString()).toBe('2026-10-29T18:00:00.000Z')
  })

  it('taşınan asıl gün (29 Ekim) EXDATE ile dışarıda bırakılır (UTC)', () => {
    const haric = tekrarli.getAllProperties('exdate').flatMap((p) => p.getValues() as ICAL.Time[])
    expect(haric.map((t) => t.toJSDate().toISOString())).toEqual(['2026-10-29T16:30:00.000Z'])
  })

  it('taşınan oturum AYRI VEVENT: 30 Ekim 19.30, kendi UID, RRULE yok, not yalnızca açıklamada', () => {
    expect(tasinan.getFirstPropertyValue('rrule')).toBeNull()
    expect(zaman(tasinan, 'dtstart').toJSDate().toISOString()).toBe('2026-10-30T16:30:00.000Z')
    expect(tasinan.getFirstPropertyValue('uid')).toBe('7-20261030@niyazimisri.example')
    expect(tekrarli.getFirstPropertyValue('uid')).toBe('7-haftalik@niyazimisri.example')
    expect(tasinan.getFirstPropertyValue('summary')).toBe('Hekimhan Mahalle Dersi')
    expect(String(tasinan.getFirstPropertyValue('description'))).toContain('29 Ekim yerine')
    expect(String(tekrarli.getFirstPropertyValue('description'))).not.toContain('29 Ekim yerine')
  })

  it('iptal edilen gün EXDATE olur, ayrı etkinlik doğmaz', () => {
    const d = ders({ exceptions: [{ date: '2026-11-05', status: 'cancelled', newDate: null, newTime: null, note: null }] })
    const { olaylar: e } = ayristir(metin(d))
    expect(e).toHaveLength(1)
    const haric = (e[0] as ICAL.Component).getAllProperties('exdate').flatMap((p) => p.getValues() as ICAL.Time[])
    expect(haric.map((t) => t.toJSDate().toISOString())).toEqual(['2026-11-05T16:30:00.000Z'])
  })

  it('kural günü olmayan güne girilmiş istisna yok sayılır; istisnasız derste EXDATE yoktur', () => {
    const d = ders({ exceptions: [{ date: '2026-11-04', status: 'cancelled', newDate: null, newTime: null, note: null }] })
    expect(metin(d)).not.toContain('EXDATE')
  })

  it('geçmiş istisna (bu haftadan önce) yazılmaz', () => {
    const d = ders({ exceptions: [{ date: '2026-10-15', status: 'cancelled', newDate: null, newTime: null, note: null }] })
    expect(metin(d)).not.toContain('EXDATE')
  })
})

describe('aylık ders', () => {
  const aylik = ders({ id: '9', slug: 'aylik-umumi-ders', title: { text: 'Aylık Umumi Ders', lang: 'tr' }, period: 'aylik', day: null, date: '2026-11-14', time: '14.00', exceptions: [] })

  it('tek etkinlik, tekrar yok, UID tarihli', () => {
    const { olaylar: ev } = ayristir(metin(aylik))
    expect(ev).toHaveLength(1)
    const o = ev[0] as ICAL.Component
    expect(o.getFirstPropertyValue('rrule')).toBeNull()
    expect(zaman(o, 'dtstart').toJSDate().toISOString()).toBe('2026-11-14T11:00:00.000Z')
    expect(o.getFirstPropertyValue('uid')).toBe('9-20261114@niyazimisri.example')
  })

  it('iptal edilmiş aylık ders hiç yazılmaz; taşınmışsa yeni gününde yazılır', () => {
    const iptal = ders({ ...aylik, exceptions: [{ date: '2026-11-14', status: 'cancelled', newDate: null, newTime: null, note: null }] })
    expect(olaylar(iptal)).toHaveLength(0)
    const tasindi = ders({ ...aylik, exceptions: [{ date: '2026-11-14', status: 'moved', newDate: '2026-11-21', newTime: '15.00', note: null }] })
    const [o] = olaylar(tasindi)
    expect(o && o.baslangic.tur === 'an' && o.baslangic.an.toISOString()).toBe('2026-11-21T12:00:00.000Z')
  })
})

describe('dönemlik program', () => {
  const donemlik = ders({
    id: '11',
    slug: 'kuran-kursu',
    title: { text: "Kur'an-ı Kerim Kursu", lang: 'tr' },
    type: 'kuran',
    period: 'donemlik',
    day: null,
    time: null,
    startDate: '2026-11-07',
    endDate: '2027-01-31',
    timeText: { text: 'Hafta sonları', lang: 'tr' },
    durationText: { text: '12 hafta', lang: 'tr' },
    book: null,
    exceptions: [],
  })

  it('başlangıç gününde tüm gün etkinliği (DTEND ertesi gün); saat/süre açıklamada', () => {
    const ics = metin(donemlik)
    expect(ics).toContain('DTSTART;VALUE=DATE:20261107')
    expect(ics).toContain('DTEND;VALUE=DATE:20261108')
    const { olaylar: ev } = ayristir(ics)
    expect(ev).toHaveLength(1)
    const o = ev[0] as ICAL.Component
    expect(zaman(o, 'dtstart').isDate).toBe(true)
    expect(String(o.getFirstPropertyValue('description'))).toContain('Hafta sonları · 12 hafta')
  })

  it('bitmiş dönemlik program yazılmaz', () => {
    expect(olaylar(ders({ ...donemlik, endDate: '2026-10-01' }))).toHaveLength(0)
  })
})

describe('tek oturum (ders-<slug>.ics)', () => {
  it('tarihli: 30 Ekim taşınan oturum tek etkinlik, tekrarsız, UID tarihli', () => {
    const d = ders()
    const oturum = oturumTarihte(d, '2026-10-30')
    expect(oturum).not.toBeNull()
    const o = oturumOlayi(oturum!, SECENEK)
    expect(o.tekrar).toBeNull()
    expect(o.uid).toBe('7-20261030@niyazimisri.example')
    const { olaylar: ev } = ayristir(takvimMetni([o], SALI_AKSAM))
    expect(ev).toHaveLength(1)
    expect(String((ev[0] as ICAL.Component).getFirstPropertyValue('description'))).toContain('29 Ekim yerine')
  })

  it('29 Ekim (taşınan asıl gün) oturum değildir; tarihsiz istek sıradaki oturumu (30 Ekim) verir', () => {
    expect(oturumTarihte(ders(), '2026-10-29')).toBeNull()
    expect(siradakiOturum(ders(), SALI_AKSAM)?.gun).toBe('2026-10-30')
  })
})

describe('konum, açıklama ve kimlik', () => {
  it('LOCATION "Medrese adı · İlçe" (medrese adı ilçeyi içeriyorsa yalnızca ad); GEO yok', () => {
    const ics = metin(ders({ madrasa: { slug: 'x', name: { text: 'Fatih Medresesi', lang: 'tr' }, district: 'hekimhan', districtName: 'Hekimhan', neighborhood: 'Fatih', photo: null } }))
    expect(ics).toContain('LOCATION:Fatih Medresesi · Hekimhan')
    expect(ics).not.toMatch(/^GEO/m)
    expect(metin(ders())).toContain('LOCATION:Hekimhan Medresesi')
  })

  it('placeText varsa o kullanılır; yer yoksa LOCATION satırı yok', () => {
    expect(metin(ders({ placeText: { text: 'Malatya geneli', lang: 'tr' } }))).toContain('LOCATION:Malatya geneli')
    expect(metin(ders({ madrasa: null }))).not.toContain('LOCATION')
  })

  it('açıklama: okunan eser + panel bağlantısı; URL aynı bağlantıdır', () => {
    const { olaylar: ev } = ayristir(metin(ders()))
    const o = ev[0] as ICAL.Component
    expect(String(o.getFirstPropertyValue('description'))).toBe('Okunan eser: Sözler\nhttps://niyazimisri.example/tr/programlar?ders=hekimhan-mahalle-dersi')
    expect(o.getFirstPropertyValue('url')).toBe('https://niyazimisri.example/tr/programlar?ders=hekimhan-mahalle-dersi')
  })

  it('eser yoksa açıklamada yalnızca bağlantı; dile göre bağlantı öneki', () => {
    const e = dersOlaylari(ders({ book: null }), { ...SECENEK, dil: 'ar' })[0]
    expect(e?.aciklama).toBe('https://niyazimisri.example/ar/programlar?ders=hekimhan-mahalle-dersi')
  })

  it('UID kararlıdır: aynı girdi aynı kimlikler; başka an aynı UID', () => {
    const a = olaylar(ders()).map((o) => o.uid)
    const b = dersOlaylari(ders(), { ...SECENEK, an: new Date('2026-10-28T10:00:00+03:00') }).map((o) => o.uid)
    expect(b).toEqual(a)
    expect(a).toEqual(['7-haftalik@niyazimisri.example', '7-20261030@niyazimisri.example'])
  })

  it('çıktıda koordinat ve adres özelliği yoktur', () => {
    const ics = metin(ders())
    expect(ics).not.toMatch(/^GEO/m)
    expect(ics.toLowerCase()).not.toMatch(/\b(lat|lng|latitude|longitude)\b/)
  })
})

describe('inceleme düzeltmeleri', () => {
  it('00.00–02.59 arası haftalık ders: BYDAY, DTSTART\'ın UTC günüyle aynıdır (İstanbul 01.30 = önceki gün 22.30Z)', () => {
    const { olaylar: o } = ayristir(metin(ders({ day: 'pzt', time: '01.30', exceptions: [] })))
    const baslangic = zaman(o[0] as ICAL.Component, 'dtstart').toJSDate()
    expect(baslangic.toISOString()).toBe('2026-10-25T22:30:00.000Z') // pazar (UTC)
    const kural = (o[0] as ICAL.Component).getFirstPropertyValue('rrule') as ICAL.Recur
    expect(kural.getComponent('BYDAY')).toEqual(['SU'])
  })

  it('akşam dersinde BYDAY değişmez (perşembe 19.30 → TH)', () => {
    const { olaylar: o } = ayristir(metin(ders({ exceptions: [] })))
    expect(((o[0] as ICAL.Component).getFirstPropertyValue('rrule') as ICAL.Recur).getComponent('BYDAY')).toEqual(['TH'])
  })

  it('eser adındaki "$&" ve "$\'" kalıpları olduğu gibi yazılır', () => {
    const { olaylar: o } = ayristir(metin(ders({ book: { text: "A$&B$'C", lang: 'tr' }, exceptions: [] })))
    expect(String((o[0] as ICAL.Component).getFirstPropertyValue('description'))).toContain("Okunan eser: A$&B$'C")
  })

  it('aynı yeni güne taşınan iki istisna tek ayrı VEVENT verir (UID çiftlenmez)', () => {
    const d = ders({
      exceptions: [
        { date: '2026-10-29', status: 'moved', newDate: '2026-10-30', newTime: '19.30', note: null },
        { date: '2026-11-05', status: 'moved', newDate: '2026-10-30', newTime: '20.00', note: null },
      ],
    })
    const uidler = ayristir(metin(d)).olaylar.map((e) => String(e.getFirstPropertyValue('uid')))
    expect(new Set(uidler).size).toBe(uidler.length)
  })
})
