import { describe, expect, it } from 'vitest'
import {
  donemlikProgramlar,
  haftaAraligi,
  haftaninOturumlari,
  oturumlar,
  saatiCoz,
  siradakiOturumlar,
  takvimNotlariGunlere,
  type DersGirdisi,
} from '@/lib/ders-takvimi'

const SALI_AKSAM = new Date('2026-10-27T16:28:00+03:00') // tasarımın anı: Salı

function ders(ek: Partial<Omit<DersGirdisi, 'title'>> & { title: string }): DersGirdisi {
  const { title, ...gerisi } = ek
  return {
    title: { text: title },
    type: 'mahalle',
    period: 'haftalik',
    day: 'sal',
    time: '20.00',
    date: null,
    startDate: null,
    endDate: null,
    exceptions: [],
    ...gerisi,
  }
}

const gunleri = (liste: { gun: string; saat: string | null; ders: DersGirdisi }[]) => liste.map((o) => `${o.gun} ${o.saat} ${o.ders.title.text}`)

describe('haftaAraligi', () => {
  it('salı için pazartesi–pazar verir', () => {
    const h = haftaAraligi(SALI_AKSAM)
    expect(h.baslangic).toBe('2026-10-26')
    expect(h.bitis).toBe('2026-11-01')
    expect(h.gunler).toHaveLength(7)
  })

  it('pazar gecesi 23.59 hâlâ aynı haftadır, pazartesi 00.00 yeni hafta', () => {
    expect(haftaAraligi(new Date('2026-11-01T23:59:00+03:00')).baslangic).toBe('2026-10-26')
    expect(haftaAraligi(new Date('2026-11-02T00:00:00+03:00')).baslangic).toBe('2026-11-02')
  })

  it('UTC gün sınırı değil İstanbul gün sınırı geçerlidir', () => {
    // 21:30 UTC pazar = 00:30 İstanbul pazartesi
    expect(haftaAraligi(new Date('2026-11-01T21:30:00Z')).baslangic).toBe('2026-11-02')
  })
})

describe('saatiCoz', () => {
  it('nokta ve iki noktayı kabul eder, geçersizi reddeder', () => {
    expect(saatiCoz('19.30')).toBe('19.30')
    expect(saatiCoz('9:05')).toBe('09.05')
    expect(saatiCoz('25.00')).toBeNull()
    expect(saatiCoz('akşam')).toBeNull()
    expect(saatiCoz(null)).toBeNull()
  })
})

describe('oturumlar', () => {
  it('haftalık ders haftanın ilgili gününe bir oturum üretir', () => {
    const o = haftaninOturumlari([ders({ title: 'A', day: 'sal' }), ders({ title: 'B', day: 'paz', time: '10.00' })], SALI_AKSAM)
    expect(gunleri(o)).toEqual(['2026-10-27 20.00 A', '2026-11-01 10.00 B'])
  })

  it('aylık ders yalnızca kendi tarihinde (öğlen UTC saklı tarih dahil) görünür', () => {
    const aylik = ders({ title: 'Ay', period: 'aylik', day: null, date: '2026-11-08T12:00:00.000Z', time: '14.00' })
    expect(gunleri(oturumlar([aylik], '2026-11-02', '2026-11-08'))).toEqual(['2026-11-08 14.00 Ay'])
    expect(oturumlar([aylik], '2026-11-09', '2026-11-15')).toEqual([])
  })

  it('dönemlik program oturum üretmez', () => {
    expect(oturumlar([ders({ title: 'D', period: 'donemlik', day: null, startDate: '2026-11-22' })], '2026-10-01', '2027-12-31')).toEqual([])
  })

  it('iptal edilen oturum çıkar', () => {
    const d = ders({
      title: 'A',
      exceptions: [{ date: '2026-10-27T12:00:00.000Z', status: 'cancelled', newDate: null, newTime: null, note: null }],
    })
    expect(haftaninOturumlari([d], SALI_AKSAM)).toEqual([])
    // sonraki hafta etkilenmez
    expect(gunleri(oturumlar([d], '2026-11-02', '2026-11-08'))).toEqual(['2026-11-03 20.00 A'])
  })

  it('taşınan oturum yeni gününde görünür ve notunu taşır (Hekimhan 29 → 30 Ekim)', () => {
    const d = ders({
      title: 'Hekimhan',
      day: 'per',
      time: '19.30',
      exceptions: [
        {
          date: '2026-10-29',
          status: 'moved',
          newDate: '2026-10-30',
          newTime: '19.30',
          note: { text: '29 Ekim yerine', lang: 'tr' },
        },
      ],
    })
    const o = haftaninOturumlari([d], SALI_AKSAM)
    expect(gunleri(o)).toEqual(['2026-10-30 19.30 Hekimhan'])
    expect(o[0]?.degisiklikNotu?.text).toBe('29 Ekim yerine')
  })

  it('taşınan oturum başka haftaya geçebilir: eski haftada çıkar, yenisinde görünür', () => {
    const d = ders({
      title: 'A',
      exceptions: [{ date: '2026-10-27', status: 'moved', newDate: '2026-11-03', newTime: null, note: null }],
    })
    expect(oturumlar([d], '2026-10-26', '2026-11-01')).toEqual([])
    const sonraki = oturumlar([d], '2026-11-02', '2026-11-08')
    // 3 Kasım hem kural günü hem taşınan gün: tek oturum
    expect(gunleri(sonraki)).toEqual(['2026-11-03 20.00 A'])
  })

  it('taşınan oturum aynı güne düşen kural oturumunun yerine geçer: yeni saat ve not görünür', () => {
    const d = ders({
      title: 'A',
      exceptions: [{ date: '2026-10-27', status: 'moved', newDate: '2026-11-03', newTime: '21.15', note: { text: '27 Ekim yerine', lang: 'tr' } }],
    })
    const o = oturumlar([d], '2026-11-02', '2026-11-08')
    expect(gunleri(o)).toEqual(['2026-11-03 21.15 A'])
    expect(o[0]?.degisiklikNotu?.text).toBe('27 Ekim yerine')
  })

  it('aynı güne iki taşıma tek oturum verir (sonuncusu kazanır)', () => {
    const d = ders({
      title: 'A',
      day: 'sal',
      exceptions: [
        { date: '2026-10-27', status: 'moved', newDate: '2026-10-29', newTime: '19.00', note: null },
        { date: '2026-11-03', status: 'moved', newDate: '2026-10-29', newTime: '20.30', note: null },
      ],
    })
    expect(oturumlar([d], '2026-10-26', '2026-11-01')).toHaveLength(1)
  })

  it('dersin oturum günü olmayan güne girilmiş istisna yok sayılır', () => {
    const d = ders({
      title: 'A',
      day: 'sal',
      exceptions: [{ date: '2026-10-28', status: 'moved', newDate: '2026-10-30', newTime: null, note: null }],
    })
    expect(gunleri(haftaninOturumlari([d], SALI_AKSAM))).toEqual(['2026-10-27 20.00 A'])
  })

  it('yeni günü olmayan "taşındı" oturumu silmez', () => {
    const d = ders({ title: 'A', exceptions: [{ date: '2026-10-27', status: 'moved', newDate: null, newTime: null, note: null }] })
    expect(gunleri(haftaninOturumlari([d], SALI_AKSAM))).toEqual(['2026-10-27 20.00 A'])
  })

  it('sıralama tarih → saat → başlık (Türkçe harf sırası)', () => {
    const o = haftaninOturumlari(
      [
        ders({ title: 'Şura', day: 'sal', time: '20.00' }),
        ders({ title: 'Çay', day: 'sal', time: '20.00' }),
        ders({ title: 'Z', day: 'sal', time: '09.00' }),
        ders({ title: 'Y', day: 'pzt', time: '23.00' }),
      ],
      SALI_AKSAM,
    )
    expect(gunleri(o)).toEqual(['2026-10-26 23.00 Y', '2026-10-27 09.00 Z', '2026-10-27 20.00 Çay', '2026-10-27 20.00 Şura'])
  })

  it('saati okunamayan haftalık ders saatsiz görünür', () => {
    const o = haftaninOturumlari([ders({ title: 'A', time: null })], SALI_AKSAM)
    expect(o).toHaveLength(1)
    expect(o[0]?.saat).toBeNull()
  })
})

describe('donemlikProgramlar', () => {
  const gelecek = ders({ title: 'Kış', period: 'donemlik', day: null, startDate: '2026-11-22', endDate: '2027-01-31' })
  const bitmis = ders({ title: 'Eski', period: 'donemlik', day: null, startDate: '2026-02-01', endDate: '2026-06-30' })
  const bitissiz = ders({ title: 'Açık', period: 'donemlik', day: null, startDate: '2026-09-01' })

  it('bitmiş programı eler, başlangıç tarihine göre sıralar', () => {
    expect(donemlikProgramlar([gelecek, bitmis, bitissiz], SALI_AKSAM).map((o) => o.ders.title.text)).toEqual(['Açık', 'Kış'])
  })

  it('bitiş günü içinde hâlâ sürüyor sayılır', () => {
    const son = ders({ title: 'Son', period: 'donemlik', day: null, startDate: '2026-09-01', endDate: '2026-10-27' })
    expect(donemlikProgramlar([son], SALI_AKSAM)).toHaveLength(1)
    expect(donemlikProgramlar([son], new Date('2026-10-28T00:00:00+03:00'))).toHaveLength(0)
  })
})

describe('siradakiOturumlar', () => {
  const dersler = [
    ders({ title: 'Geçmiş', day: 'pzt', time: '19.30' }),
    ders({ title: 'Bugün erken', day: 'sal', time: '09.00' }),
    ders({ title: 'Bugün akşam', day: 'sal', time: '20.00' }),
    ders({ title: 'Çarşamba', day: 'car', time: '19.30', type: 'genclik' }),
    ders({ title: 'Cumartesi', day: 'cmt', time: '10.00', type: 'kuran' }),
    ders({ title: 'Ay 1', period: 'aylik', day: null, date: '2026-11-08', time: '14.00', type: 'umumi' }),
    ders({ title: 'Ay uzak', period: 'aylik', day: null, date: '2027-03-08', time: '14.00', type: 'umumi' }),
    ders({ title: 'Dönem', period: 'donemlik', day: null, startDate: '2026-11-22', type: 'kuran' }),
  ]

  it('haftalıkta geçmiş saatleri eler, ilk üçü verir', () => {
    const o = siradakiOturumlar(dersler, SALI_AKSAM, { donem: 'haftalik', adet: 3 })
    expect(o.map((x) => x.ders.title.text)).toEqual(['Bugün akşam', 'Çarşamba', 'Cumartesi'])
  })

  it('tür çipi sonucu daraltır', () => {
    const o = siradakiOturumlar(dersler, SALI_AKSAM, { donem: 'haftalik', tur: 'genclik' })
    expect(o.map((x) => x.ders.title.text)).toEqual(['Çarşamba'])
  })

  it('aylıkta yalnızca 60 gün içindeki aylık dersler gelir', () => {
    const o = siradakiOturumlar(dersler, SALI_AKSAM, { donem: 'aylik' })
    expect(o.map((x) => x.ders.title.text)).toEqual(['Ay 1'])
  })

  it('dönemlikte dönemlik programlar gelir ve tür süzülür', () => {
    expect(siradakiOturumlar(dersler, SALI_AKSAM, { donem: 'donemlik' }).map((x) => x.ders.title.text)).toEqual(['Dönem'])
    expect(siradakiOturumlar(dersler, SALI_AKSAM, { donem: 'donemlik', tur: 'umumi' })).toEqual([])
  })

  it('oturumun saati geçince ders sıradakilerden çıkar', () => {
    const o = siradakiOturumlar(dersler, new Date('2026-10-27T20:01:00+03:00'), { donem: 'haftalik', tur: 'mahalle' })
    expect(o.map((x) => x.ders.title.text)).not.toContain('Bugün akşam')
  })

  it('pazar gecesi haftalıkta ders kalmaz (hafta bitti)', () => {
    expect(siradakiOturumlar(dersler, new Date('2026-11-01T23:30:00+03:00'), { donem: 'haftalik' })).toEqual([])
  })

  describe('dönem verilmezse (Sayfalar ders listesi bloğu)', () => {
    it('60 günün yaklaşan oturumlarını tarih sırasıyla verir, adet uygulanır', () => {
      const o = siradakiOturumlar(dersler, SALI_AKSAM, { adet: 4 })
      expect(o.map((x) => x.ders.title.text)).toEqual(['Bugün akşam', 'Çarşamba', 'Cumartesi', 'Geçmiş'])
    })

    it('hafta sonunda boş kalmaz: ertesi haftanın oturumları gelir', () => {
      const o = siradakiOturumlar(dersler, new Date('2026-11-01T23:30:00+03:00'), { adet: 1 })
      expect(o.map((x) => x.ders.title.text)).toEqual(['Geçmiş'])
    })

    it('aylık dersler pencere içinde gelir, uzaktakiler gelmez; dönemlik programlar sonda', () => {
      const o = siradakiOturumlar(dersler, SALI_AKSAM, {})
      const adlar = o.map((x) => x.ders.title.text)
      expect(adlar).toContain('Ay 1')
      expect(adlar).not.toContain('Ay uzak')
      expect(adlar.at(-1)).toBe('Dönem')
      expect(adlar.filter((a) => a === 'Dönem')).toHaveLength(1)
    })

    it('tür süzgeci uygulanır', () => {
      const o = siradakiOturumlar(dersler, SALI_AKSAM, { tur: 'kuran', adet: 3 })
      expect(o.every((x) => x.ders.type === 'kuran')).toBe(true)
    })
  })
})

describe('takvimNotlariGunlere', () => {
  it('notları gün anahtarına göre toplar', () => {
    const harita = takvimNotlariGunlere([
      { date: '2026-10-29T12:00:00.000Z', title: { text: 'Cumhuriyet Bayramı' } },
      { date: '2026-10-29', title: { text: 'İkinci' } },
    ])
    expect(harita.get('2026-10-29')?.map((n) => n.title.text)).toEqual(['Cumhuriyet Bayramı', 'İkinci'])
    expect(harita.get('2026-10-30')).toBeUndefined()
  })
})

describe('gün alanı değerleri', () => {
  it('İstanbul gece yarısı olarak saklanan gün (önceki günün 21.00 UTC) kendi günüdür (seed biçimi)', () => {
    const d = ders({
      title: 'Hekimhan',
      day: 'per',
      time: '19.30',
      exceptions: [{ date: '2026-10-28T21:00:00.000Z', status: 'moved', newDate: '2026-10-29T21:00:00.000Z', newTime: '19.30', note: null }],
    })
    // 29 Ekim (perşembe) çıkar, 30 Ekim cuma görünür
    expect(gunleri(haftaninOturumlari([d], SALI_AKSAM))).toEqual(['2026-10-30 19.30 Hekimhan'])
  })

  it('öğlen UTC ve düz gün aynı günü verir', async () => {
    const { gunKismi } = await import('@/lib/tarih')
    expect(gunKismi('2026-10-29')).toBe('2026-10-29')
    expect(gunKismi('2026-10-29T12:00:00.000Z')).toBe('2026-10-29')
    expect(gunKismi('2026-10-28T21:00:00.000Z')).toBe('2026-10-29')
  })
})
