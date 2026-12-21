import ICAL from 'ical.js'
import { afterAll, beforeAll, describe, expect, it } from 'vitest'
import { GET } from '@/app/api/takvim/[dosya]/route'
import { payloadAl, type Payload } from './yardimci'

// docs/08-entegrasyonlar.md → "7. Takvim (.ics)": /api/takvim/* uç noktaları (seed verisi, sabit an SITE_NOW = 27 Ekim 2026 16.28).
// Route doğrudan çağrılır; kayıt değiştiren testler eski hâli geri yükler (test verisi kirlenmez).

const BAGLAM = { disableRevalidate: true, seed: true }

let payload: Payload
// Değişiklik yapan testler tohum derslerine DOKUNMAZ: sıra bağımlı kirlenme olur (ör. çevirmen taslağı bırakan bir test dosyasından sonra
// `_status`'suz güncelleme canlı dersi taslağa çevirir). Kendi ders kaydı oluşturulur, bitince çöpe atılır.
let deneme: { id: number | string; slug: string }

beforeAll(async () => {
  payload = await payloadAl()
  const medrese = (await payload.find({ collection: 'madrasas', where: { slug: { equals: 'hekimhan' } }, limit: 1, depth: 0, overrideAccess: true })).docs[0]
  if (!medrese) throw new Error('tohum medresesi yok: hekimhan')
  const kayit = await payload.create({
    collection: 'lessons',
    data: { title: 'ICS Deneme Dersi', type: 'mahalle', period: 'haftalik', day: 'sal', time: '19.30', madrasa: medrese.id, active: true, _status: 'published' } as never,
    overrideAccess: true,
    context: BAGLAM,
  })
  deneme = { id: kayit.id, slug: String((kayit as { slug?: string }).slug) }
})

afterAll(async () => {
  await payload.delete({ collection: 'lessons', id: deneme.id, overrideAccess: true, context: BAGLAM })
})


function cagir(dosya: string, sorgu = ''): Promise<Response> {
  return GET(new Request(`http://localhost/api/takvim/${dosya}${sorgu}`), { params: Promise.resolve({ dosya }) })
}

function ayristir(ics: string) {
  return new ICAL.Component(ICAL.parse(ics)).getAllSubcomponents('vevent')
}

describe('GET /api/takvim/tumu.ics', () => {
  it('200, text/calendar, abonelik için inline (attachment yok), önbellek ve nosniff başlıkları', async () => {
    const yanit = await cagir('tumu.ics')
    expect(yanit.status).toBe(200)
    expect(yanit.headers.get('content-type')).toBe('text/calendar; charset=utf-8')
    expect(yanit.headers.get('content-disposition')).toBeNull()
    expect(yanit.headers.get('cache-control')).toBe('public, max-age=300, s-maxage=3600')
    expect(yanit.headers.get('x-content-type-options')).toBe('nosniff')
    const govde = await yanit.text()
    expect(govde.startsWith('BEGIN:VCALENDAR\r\n')).toBe(true)
    expect(govde.endsWith('END:VCALENDAR\r\n')).toBe(true)
    expect(govde).toContain('X-WR-CALNAME:Niyazi Mısri Kültür Vakfı · Ders Programı')
    // Seed'deki 7+ ders ve Hekimhan'ın taşınan oturumu: en az bir tekrarlı ve bir tekil etkinlik.
    const olaylar = ayristir(govde)
    expect(olaylar.length).toBeGreaterThan(5)
    expect(govde).toContain('RRULE:FREQ=WEEKLY;BYDAY=')
  })

  it('geçerli ?dil= kabul edilir; bilinmeyen dil Türkçeye düşer', async () => {
    const en = await cagir('tumu.ics', '?dil=en')
    expect(en.status).toBe(200)
    expect(await en.text()).toContain('/en/programlar?ders=')
    const bilinmeyen = await cagir('tumu.ics', '?dil=xx')
    expect(bilinmeyen.status).toBe(200)
    expect(await bilinmeyen.text()).toContain('/tr/programlar?ders=')
  })
})

describe('GET /api/takvim/ders-<slug>.ics', () => {
  it('?tarih=2026-10-30: Hekimhan taşınan oturum, 200, attachment, tek etkinlik 19.30 (16.30Z)', async () => {
    const yanit = await cagir('ders-hekimhan-mahalle-dersi.ics', '?tarih=2026-10-30')
    expect(yanit.status).toBe(200)
    expect(yanit.headers.get('content-type')).toBe('text/calendar; charset=utf-8')
    expect(yanit.headers.get('content-disposition')).toBe('attachment; filename="ders-hekimhan-mahalle-dersi.ics"')
    const govde = await yanit.text()
    const olaylar = ayristir(govde)
    expect(olaylar).toHaveLength(1)
    const o = olaylar[0] as ICAL.Component
    expect((o.getFirstPropertyValue('dtstart') as ICAL.Time).toJSDate().toISOString()).toBe('2026-10-30T16:30:00.000Z')
    expect(o.getFirstPropertyValue('rrule')).toBeNull()
    expect(String(o.getFirstPropertyValue('uid'))).toMatch(/^[^@]+-20261030@/)
    expect(String(o.getFirstPropertyValue('description'))).toContain('29 Ekim yerine')
    expect(String(o.getFirstPropertyValue('location'))).toContain('Hekimhan')
  })

  it('tarihsiz istek sıradaki oturumu verir (Hekimhan: 30 Ekim)', async () => {
    const yanit = await cagir('ders-hekimhan-mahalle-dersi.ics')
    expect(yanit.status).toBe(200)
    expect(await yanit.text()).toContain('DTSTART:20261030T163000Z')
  })

  it('geçersiz tarih, gerçek olmayan tarih ve oturum olmayan gün (taşınan asıl gün dahil) 404', async () => {
    for (const sorgu of ['?tarih=bugun', '?tarih=2026-13-01', '?tarih=2026-02-30', '?tarih=', '?tarih=2026-11-03', '?tarih=2026-10-29', '?tarih=9999-12-31', '?tarih=0001-01-01']) {
      const yanit = await cagir('ders-hekimhan-mahalle-dersi.ics', sorgu)
      expect(yanit.status, sorgu).toBe(404)
    }
  })

  it('bilinmeyen ders, geçersiz dosya adı ve bilinmeyen medrese 404', async () => {
    for (const dosya of ['ders-yok-boyle-bir-ders.ics', 'ders-.ics', 'ders-Buyuk-Harf.ics', 'ders-a_b.ics', 'tumu.txt', 'baska.ics', 'medrese-yok-boyle-biri.ics']) {
      expect((await cagir(dosya)).status, dosya).toBe(404)
    }
  })

  it('pasif ders 404 olur ve geri alınınca yeniden 200', async () => {
    const adres = `ders-${deneme.slug}.ics`
    expect((await cagir(adres)).status).toBe(200)
    try {
      await payload.update({ collection: 'lessons', id: deneme.id, data: { active: false, _status: 'published' } as never, overrideAccess: true, context: BAGLAM })
      expect((await cagir(adres)).status).toBe(404)
      expect(await (await cagir('tumu.ics')).text()).not.toContain(`/tr/programlar?ders=${deneme.slug}`)
    } finally {
      await payload.update({ collection: 'lessons', id: deneme.id, data: { active: true, _status: 'published' } as never, overrideAccess: true, context: BAGLAM })
    }
    expect((await cagir(adres)).status).toBe(200)
  })

  describe('eski kısa ad', () => {
    beforeAll(async () => {
      await payload.update({
        collection: 'lessons',
        id: deneme.id,
        data: { previousSlugs: [{ slug: 'ics-eski-ad' }], _status: 'published' } as never,
        overrideAccess: true,
        context: BAGLAM,
      })
    })

    it('308 ile güncel adrese; tarih ve dil korunur', async () => {
      const yanit = await cagir('ders-ics-eski-ad.ics', '?tarih=2026-10-30&dil=en&baska=1')
      expect(yanit.status).toBe(308)
      expect(yanit.headers.get('location')).toBe(`/api/takvim/ders-${deneme.slug}.ics?tarih=2026-10-30&dil=en`)
    })

    it('sorgusuz istek sorgusuz yönlenir', async () => {
      const yanit = await cagir('ders-ics-eski-ad.ics')
      expect(yanit.status).toBe(308)
      expect(yanit.headers.get('location')).toBe(`/api/takvim/ders-${deneme.slug}.ics`)
    })
  })
})

describe('GET /api/takvim/medrese-<slug>.ics', () => {
  it('medresenin aktif dersleri, attachment; başka medresenin dersi yok', async () => {
    const yanit = await cagir('medrese-hekimhan.ics')
    expect(yanit.status).toBe(200)
    expect(yanit.headers.get('content-disposition')).toBe('attachment; filename="medrese-hekimhan.ics"')
    const govde = await yanit.text()
    expect(govde).toContain('?ders=hekimhan-mahalle-dersi')
    expect(govde).not.toContain('?ders=akcadag-koy-dersi')
    expect(ayristir(govde).length).toBeGreaterThanOrEqual(1)
  })
})

describe('gizlilik', () => {
  it('hiçbir uç noktada koordinat, GEO veya açık adres yok', async () => {
    const medreseler = await payload.find({ collection: 'madrasas', limit: 50, depth: 0, overrideAccess: true })
    const koordinatlar = medreseler.docs.flatMap((m) => {
      const k = (m as { location?: { lat?: number | null; lng?: number | null } }).location
      return typeof k?.lat === 'number' && typeof k.lng === 'number' ? [String(k.lat), String(k.lng)] : []
    })
    expect(koordinatlar.length).toBeGreaterThan(0)
    const dosyalar = ['tumu.ics', 'medrese-hekimhan.ics', 'ders-hekimhan-mahalle-dersi.ics?tarih=2026-10-30']
    for (const d of dosyalar) {
      const [ad, sorgu] = d.split('?')
      const govde = await (await cagir(ad as string, sorgu ? `?${sorgu}` : '')).text()
      expect(govde, d).not.toMatch(/^GEO/m)
      for (const k of koordinatlar) expect(govde, `${d}: ${k}`).not.toContain(k)
    }
  })
})
