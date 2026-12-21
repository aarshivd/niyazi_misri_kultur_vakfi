import { describe, expect, it } from 'vitest'
import type { GunAnahtari } from '@/lib/ders-takvimi'
import { dersWhatsappMesaji, panelEylemleri, panelTarihi, panelTarihiTam } from '@/sections/programlar/panel-verisi'
import type { ProgramDersi } from '@/sections/programlar/program-verisi'

const SALI_AKSAM = new Date('2026-10-27T16:28:00+03:00') // tasarımın anı: Salı

const GUNLER: Record<GunAnahtari, string> = {
  pzt: 'Pazartesi',
  sal: 'Salı',
  car: 'Çarşamba',
  per: 'Perşembe',
  cum: 'Cuma',
  cmt: 'Cumartesi',
  paz: 'Pazar',
}
const gunAdi = (g: GunAnahtari) => GUNLER[g]

function ders(ek: Partial<ProgramDersi> = {}): ProgramDersi {
  return {
    slug: 'mahalle-dersi',
    slugAdlari: ['mahalle-dersi'],
    title: { text: 'Mahalle Dersi' },
    baslikDili: 'tr',
    type: 'mahalle',
    period: 'haftalik',
    day: 'sal',
    time: '20.00',
    date: null,
    startDate: null,
    endDate: null,
    exceptions: [],
    ilce: 'battalgazi',
    yerEtiketi: 'Vakıf Merkezi · Battalgazi',
    timeText: null,
    durationText: null,
    timeTextLang: null,
    durationTextLang: null,
    gorsel: null,
    madrasaSlug: 'vakif-merkezi',
    kitap: null,
    hoca: null,
    haritaVar: true,
    waNumara: '+905321112233',
    waVar: true,
    ...ek,
  }
}

const sablon = ({ lesson, when }: { lesson: string; when: string }) => `Merhaba, ${lesson} (${when}) hakkında bilgi almak istiyorum.`

describe('panelTarihi', () => {
  it('haftalık derste sıradaki oturumu "27 Ekim · Salı · 20.00" yazar', () => {
    const t = panelTarihi(ders(), SALI_AKSAM, 'tr', gunAdi)
    expect(t?.metin).toBe('27 Ekim · Salı · 20.00')
    expect(t?.not).toBeNull()
    expect(t?.oturum.gun).toBe('2026-10-27')
  })

  it('bu haftanın saati geçtiyse gelecek haftanın oturumunu verir', () => {
    const t = panelTarihi(ders(), new Date('2026-10-27T21:00:00+03:00'), 'tr', gunAdi)
    expect(t?.metin).toBe('3 Kasım · Salı · 20.00')
  })

  it('taşınan oturumda değişiklik notu tarih satırının yanında gelir', () => {
    const tasinan = ders({
      day: 'per',
      time: '19.30',
      exceptions: [
        { date: '2026-10-29', status: 'moved', newDate: '2026-10-30', newTime: '19.30', note: { text: '29 Ekim yerine', lang: 'tr' } },
      ],
    })
    const t = panelTarihi(tasinan, SALI_AKSAM, 'tr', gunAdi)
    expect(t?.metin).toBe('30 Ekim · Cuma · 19.30')
    expect(t?.not).toBe('29 Ekim yerine')
    expect(panelTarihiTam(t!)).toBe('30 Ekim · Cuma · 19.30 · 29 Ekim yerine')
  })

  it('dönemlikte başlangıç günü ve zaman metni yazılır; saat/gün adı yoktur', () => {
    const donemlik = ders({ period: 'donemlik', day: null, time: null, startDate: '2026-11-07', endDate: '2027-01-30', timeText: 'Hafta sonları', durationText: '12 hafta' })
    const t = panelTarihi(donemlik, SALI_AKSAM, 'tr', gunAdi)
    expect(t?.metin).toBe('7 Kasım · Hafta sonları · 12 hafta')
    expect(t?.not).toBeNull()
  })

  it('dönemlikte zaman metni boşsa yalnızca başlangıç günü kalır', () => {
    const donemlik = ders({ period: 'donemlik', day: null, time: null, startDate: '2026-11-07', endDate: null })
    expect(panelTarihi(donemlik, SALI_AKSAM, 'tr', gunAdi)?.metin).toBe('7 Kasım')
  })

  it('oturum yoksa null döner (satır gizlenir): bitmiş dönem, tümü iptal', () => {
    const bitmis = ders({ period: 'donemlik', day: null, time: null, startDate: '2026-01-10', endDate: '2026-03-01' })
    expect(panelTarihi(bitmis, SALI_AKSAM, 'tr', gunAdi)).toBeNull()
    const gunsuz = ders({ day: null })
    expect(panelTarihi(gunsuz, SALI_AKSAM, 'tr', gunAdi)).toBeNull()
  })

  it('saati okunamayan derste saat yazılmaz ("undefined"/"null" görünmez)', () => {
    const t = panelTarihi(ders({ time: 'akşam' }), SALI_AKSAM, 'tr', gunAdi)
    expect(t?.metin).toBe('27 Ekim · Salı')
    expect(t?.metin).not.toMatch(/null|undefined/)
  })

  it('boş değişiklik notu yok sayılır', () => {
    const t = panelTarihi(
      ders({ exceptions: [{ date: '2026-10-20', status: 'moved', newDate: '2026-10-27', newTime: null, note: { text: '  ', lang: 'tr' } }] }),
      SALI_AKSAM,
      'tr',
      gunAdi,
    )
    expect(t?.not).toBeNull()
  })
})

describe('dersWhatsappMesaji', () => {
  it('başlığı ve tarih metnini yerleştirir; değişiklik notu mesaja girmez', () => {
    const tasinan = ders({
      day: 'per',
      exceptions: [{ date: '2026-10-29', status: 'moved', newDate: '2026-10-30', newTime: null, note: { text: '29 Ekim yerine', lang: 'tr' } }],
    })
    const t = panelTarihi(tasinan, SALI_AKSAM, 'tr', gunAdi)
    const mesaj = dersWhatsappMesaji(sablon, tasinan, t)
    expect(mesaj).toBe('Merhaba, Mahalle Dersi (30 Ekim · Cuma · 20.00) hakkında bilgi almak istiyorum.')
    expect(mesaj).not.toContain('yerine')
  })

  it('tarih yoksa boş parantez bırakılmaz', () => {
    expect(dersWhatsappMesaji(sablon, ders(), null)).toBe('Merhaba, Mahalle Dersi hakkında bilgi almak istiyorum.')
  })

  it('tarih yokken dönemlik zaman metni kullanılır', () => {
    const d = ders({ period: 'donemlik', timeText: 'Hafta sonları', durationText: null })
    expect(dersWhatsappMesaji(sablon, d, null)).toContain('(Hafta sonları)')
  })
})

describe('panelEylemleri', () => {
  const tarih = panelTarihi(ders(), SALI_AKSAM, 'tr', gunAdi)

  it('takvim bağlantısı oturum tarihiyle; dönemlikte tarihsiz', () => {
    expect(panelEylemleri(ders(), tarih, '').takvimHref).toBe('/api/takvim/ders-mahalle-dersi.ics?tarih=2026-10-27')
    const donemlik = ders({ period: 'donemlik', day: null, time: null, startDate: '2026-11-07' })
    const dt = panelTarihi(donemlik, SALI_AKSAM, 'tr', gunAdi)
    expect(panelEylemleri(donemlik, dt, '').takvimHref).toBe('/api/takvim/ders-mahalle-dersi.ics')
  })

  it('oturum yoksa takvim eylemi gizlenir', () => {
    expect(panelEylemleri(ders(), null, '').takvimHref).toBeNull()
  })

  it('Haritada aç yalnızca konum varsa ve yalnızca sunucu yönlendirmesine gider (koordinat yok)', () => {
    const e = panelEylemleri(ders(), tarih, '')
    expect(e.haritaHref).toBe('/api/harita/vakif-merkezi')
    expect(e.haritaHref).not.toMatch(/\d+\.\d+/)
    expect(panelEylemleri(ders({ haritaVar: false }), tarih, '').haritaHref).toBeNull()
    expect(panelEylemleri(ders({ madrasaSlug: null }), tarih, '').haritaHref).toBeNull()
  })

  it('WhatsApp bağlantısı hazır mesajı kodlar', () => {
    const e = panelEylemleri(ders(), tarih, 'Merhaba, Mahalle Dersi')
    expect(e.waVar).toBe(true)
    expect(e.waHref).toBe(`https://wa.me/905321112233?text=${encodeURIComponent('Merhaba, Mahalle Dersi')}`)
  })

  it('yer tutucu numara: eylem görünür (waVar) ama bağlantısız', () => {
    const e = panelEylemleri(ders({ waNumara: '[Telefon]', waVar: true }), tarih, 'Merhaba')
    expect(e.waVar).toBe(true)
    expect(e.waHref).toBeNull()
  })

  it('numara hiç yoksa eylem gizli', () => {
    const e = panelEylemleri(ders({ waNumara: null, waVar: false }), tarih, 'Merhaba')
    expect(e.waVar).toBe(false)
    expect(e.waHref).toBeNull()
  })
})
