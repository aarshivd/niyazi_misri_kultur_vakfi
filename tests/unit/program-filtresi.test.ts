import { describe, expect, it } from 'vitest'
import { dersSuz, oturumTarihte, siradakiOturum, type SuzulenDers } from '@/lib/ders-takvimi'
import {
  ajandaGunleri,
  etkinGorunum,
  filtreParametreleri,
  filtreyiOku,
  programGorunumu,
  VARSAYILAN_FILTRE,
  type ProgramFiltresi,
} from '../../src/sections/programlar/filtre'

const SALI_AKSAM = new Date('2026-10-27T16:28:00+03:00') // tasarımın anı

function ders(ek: Partial<Omit<SuzulenDers, 'title'>> & { title: string }): SuzulenDers {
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
    ilce: 'battalgazi',
    ...gerisi,
  }
}

const HEKIMHAN = ders({
  title: 'Hekimhan Mahalle Dersi',
  day: 'per',
  time: '19.30',
  ilce: 'hekimhan',
  exceptions: [{ date: '2026-10-29', status: 'moved', newDate: '2026-10-30', newTime: '19.30', note: { text: '29 Ekim yerine', lang: 'tr' } }],
})
const UMUMI = ders({ title: 'Risale-i Nur\'da İman ve Ahlak', type: 'umumi' })
const IPTAL = ders({ title: 'İptal edilen', day: 'car', exceptions: [{ date: '2026-10-28', status: 'cancelled', newDate: null, newTime: null, note: null }] })
const MEDRESESIZ = ders({ title: 'Medresesiz ders', day: 'cum', ilce: null })
const AYLIK = ders({ title: 'Aylık ders', period: 'aylik', day: null, date: '2026-11-08', time: '14.00', type: 'umumi' })
const DONEMLIK = ders({ title: 'Kış dönemi', period: 'donemlik', day: null, time: null, startDate: '2026-11-22', type: 'kuran' })
const DERSLER = [HEKIMHAN, UMUMI, IPTAL, MEDRESESIZ, AYLIK, DONEMLIK]
const NOT = { date: '2026-10-29', title: { text: 'Cumhuriyet Bayramı' } }

describe('filtreyiOku / filtreParametreleri', () => {
  it('varsayılanlar adrese yazılmaz', () => {
    expect(filtreParametreleri(VARSAYILAN_FILTRE)).toEqual({})
    expect(filtreParametreleri(filtreyiOku(new URLSearchParams()))).toEqual({})
  })

  it('geçerli değerler okunur ve yeniden yazılır', () => {
    const f = filtreyiOku(new URLSearchParams('donem=aylik&tur=genclik&ilce=darende&gorunum=liste&gun=cum'))
    expect(f).toEqual({ donem: 'aylik', tur: 'genclik', ilce: 'darende', gorunum: 'liste', gun: 'cum' })
    expect(filtreParametreleri(f)).toEqual({ donem: 'aylik', tur: 'genclik', ilce: 'darende', gorunum: 'liste', gun: 'cum' })
  })

  it('bilinmeyen değerler varsayılana düşer', () => {
    const f = filtreyiOku(new URLSearchParams('donem=yillik&tur=hepsi&ilce=ankara&gorunum=izgara&gun=pazar'))
    expect(f).toEqual(VARSAYILAN_FILTRE)
  })
})

describe('etkinGorunum', () => {
  it('Takvim yalnızca haftalıkta; aylık ve dönemlik her zaman liste', () => {
    const f = (ek: Partial<ProgramFiltresi>): ProgramFiltresi => ({ ...VARSAYILAN_FILTRE, ...ek })
    expect(etkinGorunum(f({}))).toBe('takvim')
    expect(etkinGorunum(f({ gorunum: 'liste' }))).toBe('liste')
    expect(etkinGorunum(f({ donem: 'aylik' }))).toBe('liste')
    expect(etkinGorunum(f({ donem: 'donemlik' }))).toBe('liste')
  })
})

describe('dersSuz', () => {
  it('tür ve ilçe birlikte uygulanır; medresesiz ders yalnızca Tüm ilçeler\'de', () => {
    expect(dersSuz(DERSLER, { tur: 'tumu', ilce: 'tumu' })).toHaveLength(DERSLER.length)
    expect(dersSuz(DERSLER, { tur: 'umumi', ilce: 'tumu' }).map((d) => d.title.text)).toEqual(['Risale-i Nur\'da İman ve Ahlak', 'Aylık ders'])
    expect(dersSuz(DERSLER, { tur: 'tumu', ilce: 'hekimhan' })).toEqual([HEKIMHAN])
    expect(dersSuz(DERSLER, { tur: 'tumu', ilce: 'battalgazi' })).not.toContain(MEDRESESIZ)
    expect(dersSuz(DERSLER, { tur: 'mahalle', ilce: 'hekimhan' })).toEqual([HEKIMHAN])
    expect(dersSuz(DERSLER, { tur: 'kuran', ilce: 'hekimhan' })).toEqual([])
  })
})

describe('programGorunumu · haftalık', () => {
  it('7 gün; taşınan Hekimhan dersi cuma 19.30\'da, perşembede yok, iptal edilen hiç yok', () => {
    const { hafta, liste } = programGorunumu(DERSLER, [NOT], VARSAYILAN_FILTRE, SALI_AKSAM)
    expect(hafta.map((g) => g.gun)).toEqual(['2026-10-26', '2026-10-27', '2026-10-28', '2026-10-29', '2026-10-30', '2026-10-31', '2026-11-01'])
    const cuma = hafta[4]!
    expect(cuma.oturumlar.map((o) => `${o.saat} ${o.ders.title.text}`)).toEqual(['19.30 Hekimhan Mahalle Dersi', '20.00 Medresesiz ders'])
    expect(hafta[3]!.oturumlar).toEqual([])
    expect(liste.map((o) => o.ders.title.text)).not.toContain('İptal edilen')
  })

  it('takvim notu doğru günde, notun kendisi dersleri silmez', () => {
    const { hafta } = programGorunumu(DERSLER, [NOT], VARSAYILAN_FILTRE, SALI_AKSAM)
    expect(hafta.map((g) => g.notlar.length)).toEqual([0, 0, 0, 1, 0, 0, 0])
    expect(hafta[1]!.oturumlar.length).toBeGreaterThan(0)
  })

  it('not gün alanı İstanbul gece yarısı (önceki günün 21.00 UTC\'si) olarak saklansa da doğru gündedir', () => {
    const { hafta } = programGorunumu(DERSLER, [{ date: '2026-10-28T21:00:00.000Z' }], VARSAYILAN_FILTRE, SALI_AKSAM)
    expect(hafta.map((g) => g.notlar.length)).toEqual([0, 0, 0, 1, 0, 0, 0])
  })

  it('liste sırası tarih → saat → başlık; geçmiş oturum haftalıkta listede kalır', () => {
    const { liste } = programGorunumu(DERSLER, [], VARSAYILAN_FILTRE, SALI_AKSAM)
    const anahtarlar = liste.map((o) => `${o.gun} ${o.saat}`)
    expect(anahtarlar).toEqual([...anahtarlar].sort())
    const ayniGun = programGorunumu([ders({ title: 'Zeytin' }), ders({ title: 'Çay' }), ders({ title: 'Armut' })], [], VARSAYILAN_FILTRE, SALI_AKSAM)
    expect(ayniGun.liste.map((o) => o.ders.title.text)).toEqual(['Armut', 'Çay', 'Zeytin'])
  })

  it('tür ve ilçe süzgeci takvimi de süzer', () => {
    const { hafta } = programGorunumu(DERSLER, [NOT], { ...VARSAYILAN_FILTRE, ilce: 'hekimhan' }, SALI_AKSAM)
    expect(hafta.flatMap((g) => g.oturumlar.map((o) => o.ders.title.text))).toEqual(['Hekimhan Mahalle Dersi'])
    expect(hafta[3]!.notlar).toHaveLength(1) // not süzülmez
  })
})

describe('programGorunumu · aylık ve dönemlik', () => {
  it('aylık: yalnızca aylık dersler, bugünden 60 gün içinde', () => {
    const { hafta, liste } = programGorunumu(DERSLER, [], { ...VARSAYILAN_FILTRE, donem: 'aylik' }, SALI_AKSAM)
    expect(hafta).toEqual([])
    expect(liste.map((o) => o.ders.title.text)).toEqual(['Aylık ders'])
  })

  it('dönemlik: bitmemiş programlar başlangıç tarihiyle', () => {
    const { liste } = programGorunumu(DERSLER, [], { ...VARSAYILAN_FILTRE, donem: 'donemlik' }, SALI_AKSAM)
    expect(liste.map((o) => `${o.gun} ${o.ders.title.text}`)).toEqual(['2026-11-22 Kış dönemi'])
  })
})

describe('ajandaGunleri', () => {
  const { hafta } = programGorunumu(DERSLER, [NOT], VARSAYILAN_FILTRE, SALI_AKSAM)

  it('Tümü yalnızca dersi olan günleri listeler (notlu ama dersiz perşembe yok)', () => {
    const { gunler, bos } = ajandaGunleri(hafta, 'tumu')
    expect(bos).toBe(false)
    expect(gunler.map((g) => g.anahtar)).not.toContain('per')
    expect(gunler.every((g) => g.oturumlar.length > 0)).toBe(true)
  })

  it('tek gün seçilince dersi olmasa da o gün, notu ve boş durum işareti gelir', () => {
    const { gunler, bos } = ajandaGunleri(hafta, 'per')
    expect(gunler).toHaveLength(1)
    expect(gunler[0]!.notlar).toHaveLength(1)
    expect(bos).toBe(true)
  })

  it('hiç ders yoksa Tümü boş durum verir', () => {
    expect(ajandaGunleri(programGorunumu([], [], VARSAYILAN_FILTRE, SALI_AKSAM).hafta, 'tumu')).toMatchObject({ gunler: [], bos: true })
  })
})

describe('siradakiOturum / oturumTarihte', () => {
  it('haftalık ders: sıradaki oturum bugünkü saatten sonraki ilk oturum', () => {
    const o = siradakiOturum(UMUMI, SALI_AKSAM)
    expect(o?.gun).toBe('2026-10-27') // sal 20.00 henüz geçmedi
    expect(siradakiOturum(UMUMI, new Date('2026-10-27T21:00:00+03:00'))?.gun).toBe('2026-11-03')
  })

  it('taşınan ders yeni gününde ve notuyla gelir', () => {
    const o = siradakiOturum(HEKIMHAN, SALI_AKSAM)
    expect(o).toMatchObject({ gun: '2026-10-30', saat: '19.30' })
    expect(o?.degisiklikNotu?.text).toBe('29 Ekim yerine')
  })

  it('aylık: sıradaki tarih; geçmişse yok', () => {
    expect(siradakiOturum(AYLIK, SALI_AKSAM)?.gun).toBe('2026-11-08')
    expect(siradakiOturum(AYLIK, new Date('2026-11-09T09:00:00+03:00'))).toBeNull()
  })

  it('dönemlik: bitmemişse başlangıç günü', () => {
    expect(siradakiOturum(DONEMLIK, SALI_AKSAM)?.gun).toBe('2026-11-22')
  })

  it('oturumTarihte: gerçek oturum günü dolu, başka gün ve iptal edilen gün null', () => {
    expect(oturumTarihte(UMUMI, '2026-10-27')?.saat).toBe('20.00')
    expect(oturumTarihte(UMUMI, '2026-10-28')).toBeNull()
    expect(oturumTarihte(IPTAL, '2026-10-28')).toBeNull()
    expect(oturumTarihte(HEKIMHAN, '2026-10-30')?.degisiklikNotu?.text).toBe('29 Ekim yerine')
    expect(oturumTarihte(HEKIMHAN, '2026-10-29')).toBeNull()
  })
})
