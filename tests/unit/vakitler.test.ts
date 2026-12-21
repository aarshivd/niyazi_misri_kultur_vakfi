import { describe, expect, it, vi } from 'vitest'
import { aladhanAdresi, aladhanEsle, aladhanGunu } from '@/lib/vakitler/aladhan'
import { DiyanetSinirHatasi, diyanetEsle, diyanetIstemcisi, GUNLUK_DIYANET_ISTEK } from '@/lib/vakitler/diyanet'
import { gunVakti, saatiTemizle } from '@/lib/vakitler/tip'
import { diyanetDonusu, diyanetHedefGunu, diyanetSirasi } from '@/lib/vakitler/tamamla'
import { diyanetYerleri, VAKIT_KONUMLARI } from '@/lib/vakitler/yerler'
import { VAKIT_YERLERI } from '@/lib/ilceler'
import { istanbulGunu } from '@/lib/tarih'

// Aladhan'ın gerçek yanıtından (Ekim 2026, Malatya): saatler "04:54 (+03)" biçiminde, `Imsak` ayrı bir alan.
const ALADHAN = {
  code: 200,
  data: [
    {
      timings: { Fajr: '04:54 (+03)', Sunrise: '06:15 (+03)', Dhuhr: '12:21 (+03)', Asr: '15:42 (+03)', Sunset: '18:17 (+03)', Maghrib: '18:17 (+03)', Isha: '19:33 (+03)', Imsak: '04:44 (+03)' },
      date: { gregorian: { date: '01-10-2026' } },
    },
    { timings: { Fajr: 'yok' }, date: { gregorian: { date: '02-10-2026' } } },
  ],
}

// Diyanet kılavuzunun (6.4.1) örnek satırı.
const DIYANET_SATIRI = {
  shapeMoonUrl: 'http://namazvakti.diyanet.gov.tr/images/r5.gif',
  fajr: '06:11',
  sunrise: '07:42',
  dhuhr: '12:38',
  asr: '15:01',
  maghrib: '17:23',
  isha: '18:49',
  gregorianDateShort: '29.11.2022',
  gregorianDateShortIso8601: '29.11.2022',
  gregorianDateLongIso8601: '2022-11-29T00:00:00.0000000+03:00',
}

describe('saatiTemizle', () => {
  it('ek ve tek haneli saati düzeltir', () => {
    expect(saatiTemizle('04:54 (+03)')).toBe('04:54')
    expect(saatiTemizle('6:11')).toBe('06:11')
  })

  it('saat olmayan değeri eler', () => {
    expect(saatiTemizle('25:00')).toBeNull()
    expect(saatiTemizle('06:7')).toBeNull()
    expect(saatiTemizle(null)).toBeNull()
    expect(saatiTemizle('-')).toBeNull()
  })
})

describe('gunVakti', () => {
  const saatler = { imsak: '04:54', gunes: '06:15', ogle: '12:21', ikindi: '15:42', aksam: '18:17', yatsi: '19:33' }

  it('altı saat geçerliyse günü verir', () => {
    expect(gunVakti('2026-10-01', saatler)).toEqual({ date: '2026-10-01', times: saatler })
  })

  it('bir saat bozuksa veya gün geçersizse null', () => {
    expect(gunVakti('2026-10-01', { ...saatler, yatsi: '' })).toBeNull()
    expect(gunVakti('01.10.2026', saatler)).toBeNull()
  })
})

describe('Aladhan', () => {
  it('Fajr/Sunrise/Dhuhr/Asr/Maghrib/Isha eşlenir, Imsak alanı kullanılmaz, bozuk gün atlanır', () => {
    expect(aladhanEsle(ALADHAN)).toEqual([{ date: '2026-10-01', times: { imsak: '04:54', gunes: '06:15', ogle: '12:21', ikindi: '15:42', aksam: '18:17', yatsi: '19:33' } }])
  })

  it('gün GG-AA-YYYY biçiminden çevrilir', () => {
    expect(aladhanGunu('01-10-2026')).toBe('2026-10-01')
    expect(aladhanGunu('2026-10-01')).toBeNull()
  })

  it('beklenmeyen gövdede hata fırlatır', () => {
    expect(() => aladhanEsle({ code: 400 })).toThrow()
    expect(() => aladhanEsle(null)).toThrow()
  })

  it('adres Diyanet yöntemini ve İstanbul saat dilimini içerir', () => {
    const adres = aladhanAdresi('merkez', 2026, 10)
    expect(adres).toContain('/v1/calendar/2026/10?')
    expect(adres).toContain('latitude=38.3554')
    expect(adres).toContain('longitude=38.3335')
    expect(adres).toContain('method=13')
    expect(adres).toContain('timezonestring=Europe%2FIstanbul')
  })
})

describe('diyanetEsle', () => {
  it('kılavuz örneğini günlere çevirir; tarih uzun ISO alanından alınır', () => {
    const gunler = diyanetEsle({ data: [DIYANET_SATIRI], success: true, message: null })
    expect(gunler).toEqual([{ date: '2022-11-29', times: { imsak: '06:11', gunes: '07:42', ogle: '12:38', ikindi: '15:01', aksam: '17:23', yatsi: '18:49' } }])
  })

  it('tarihi bozuk veya saati eksik satır atlanır', () => {
    const gunler = diyanetEsle({ data: [{ ...DIYANET_SATIRI, gregorianDateLongIso8601: '29.11.2022' }, { ...DIYANET_SATIRI, isha: null }, DIYANET_SATIRI], success: true })
    expect(gunler).toHaveLength(1)
  })

  it('success false veya dizi olmayan gövdede hata fırlatır', () => {
    expect(() => diyanetEsle({ data: [], success: false, message: 'hata' })).toThrow()
    expect(() => diyanetEsle({ data: {}, success: true })).toThrow()
  })
})

describe('diyanetHedefGunu', () => {
  it('ayın 20\'sinden önce bugün', () => {
    expect(diyanetHedefGunu('2026-10-19')).toBe('2026-10-19')
    expect(diyanetHedefGunu('2026-10-01')).toBe('2026-10-01')
  })

  it('ayın 20\'sinden sonra gelecek ayın ilk günü; yıl sonunda yeni yıl', () => {
    expect(diyanetHedefGunu('2026-10-20')).toBe('2026-11-01')
    expect(diyanetHedefGunu('2026-10-31')).toBe('2026-11-01')
    expect(diyanetHedefGunu('2026-12-25')).toBe('2027-01-01')
  })
})

describe('diyanetSirasi', () => {
  const yerler = (kimlikli: readonly string[]) => diyanetYerleri().map((y) => ({ yer: y.yer, diyanetId: kimlikli.includes(y.yer) ? 1 : null }))

  it('en çok dört yer, her gün aynı sıra', () => {
    const hepsi = yerler(VAKIT_YERLERI)
    expect(diyanetSirasi(hepsi, new Set())).toEqual(VAKIT_YERLERI.slice(0, 4))
  })

  it('resmî kaydı olan yer atlanır, ertesi gün sıradaki dört yer gelir (20, 21, 22)', () => {
    const hepsi = yerler(VAKIT_YERLERI)
    const ilk = diyanetSirasi(hepsi, new Set())
    const ikinci = diyanetSirasi(hepsi, new Set(ilk))
    const ucuncu = diyanetSirasi(hepsi, new Set([...ilk, ...ikinci]))
    expect([...ilk, ...ikinci, ...ucuncu]).toEqual(VAKIT_YERLERI)
    expect(diyanetSirasi(hepsi, new Set(VAKIT_YERLERI))).toEqual([])
  })

  it('kimliği bilinmeyen yer atlanır (Diyanet kimlikleri girilene kadar liste boş)', () => {
    expect(diyanetSirasi(yerler(['darende', 'kale']), new Set())).toEqual(['darende', 'kale'])
    expect(diyanetSirasi(yerler([]), new Set())).toEqual([])
  })

  it('sıra başlangıçtan itibaren döner', () => {
    const hepsi = yerler(VAKIT_YERLERI)
    expect(diyanetSirasi(hepsi, new Set(), 4, 4)).toEqual(VAKIT_YERLERI.slice(4, 8))
    expect(diyanetSirasi(hepsi, new Set(), 4, 10)).toEqual([...VAKIT_YERLERI.slice(10), ...VAKIT_YERLERI.slice(0, 2)])
  })

  it('kalan hak sınırdır', () => {
    expect(diyanetSirasi(yerler(VAKIT_YERLERI), new Set(), 2)).toHaveLength(2)
    expect(diyanetSirasi(yerler(VAKIT_YERLERI), new Set(), 0)).toEqual([])
  })
})

describe('diyanetDonusu', () => {
  it('her gün limit kadar ilerler, üç günde bir tur döner; hiçbir yer aç kalmaz', () => {
    const baslangiclar = ['2026-10-20', '2026-10-21', '2026-10-22'].map((g) => diyanetDonusu(g, 12))
    expect(new Set(baslangiclar).size).toBe(3)
    const tum = new Set(baslangiclar.flatMap((b) => diyanetSirasi(diyanetYerleri().map((y) => ({ yer: y.yer, diyanetId: 1 })), new Set(), 4, b)))
    expect([...tum].sort()).toEqual([...VAKIT_YERLERI].sort())
    expect(diyanetDonusu('2026-10-23', 12)).toBe(diyanetDonusu('2026-10-20', 12))
  })

  it('yer yoksa 0', () => {
    expect(diyanetDonusu('2026-10-20', 0)).toBe(0)
  })
})

describe('yer listesi', () => {
  it('12 yer; koordinatlar Malatya sınırları içinde', () => {
    expect(VAKIT_YERLERI).toHaveLength(12)
    for (const yer of VAKIT_YERLERI) {
      const { lat, lng } = VAKIT_KONUMLARI[yer]
      expect(lat).toBeGreaterThan(37.5)
      expect(lat).toBeLessThan(39.5)
      expect(lng).toBeGreaterThan(37)
      expect(lng).toBeLessThan(39.5)
    }
  })
})

describe('diyanetIstemcisi', () => {
  const AYAR = { email: 'hesap@ornek.test', password: 'gizli-parola' }
  const json = (govde: unknown, status = 200) => new Response(JSON.stringify(govde), { status, headers: { 'Content-Type': 'application/json' } })
  const AYLIK = { data: [DIYANET_SATIRI], success: true, message: null }

  function kur(yanitla: (adres: string, secenek?: RequestInit) => Response, baslangic = '2026-10-27T12:00:00+03:00') {
    let an = new Date(baslangic)
    const istekler: Array<{ adres: string; secenek?: RequestInit }> = []
    const fetchFn = vi.fn(async (girdi: RequestInfo | URL, secenek?: RequestInit) => {
      const adres = String(girdi)
      istekler.push({ adres, secenek })
      return yanitla(adres, secenek)
    }) as unknown as typeof fetch
    const istemci = diyanetIstemcisi(AYAR, { fetchFn, simdi: () => an, gun: istanbulGunu, taban: 'https://diyanet.test' })
    return { istemci, istekler, ilerlet: (ms: number) => (an = new Date(an.getTime() + ms)) }
  }

  const standart = (adres: string) => (adres.endsWith('/Auth/Login') ? json({ data: { accessToken: 'belirtec-1', refreshToken: 'y' }, success: true }) : json(AYLIK))

  it('girişte e-posta ve parola gönderilir, vakit isteği Bearer belirteç taşır', async () => {
    const { istemci, istekler } = kur(standart)
    const gunler = await istemci.aylik(42)
    expect(gunler).toHaveLength(1)
    expect(istekler[0]!.adres).toBe('https://diyanet.test/Auth/Login')
    expect(JSON.parse(String(istekler[0]!.secenek?.body))).toEqual({ email: AYAR.email, password: AYAR.password })
    expect(istekler[1]!.adres).toBe('https://diyanet.test/api/PrayerTime/Monthly/42')
    expect(new Headers(istekler[1]!.secenek?.headers).get('Authorization')).toBe('Bearer belirtec-1')
  })

  it('belirteç süresi dolana kadar yeniden giriş yapılmaz', async () => {
    const { istemci, istekler, ilerlet } = kur(standart)
    await istemci.aylik(1)
    await istemci.aylik(2)
    expect(istekler.filter((i) => i.adres.endsWith('/Auth/Login'))).toHaveLength(1)
    ilerlet(41 * 60 * 1000)
    await istemci.aylik(3)
    expect(istekler.filter((i) => i.adres.endsWith('/Auth/Login'))).toHaveLength(2)
  })

  it('401 gelirse bir kez yeniden giriş yapılıp istek tekrarlanır', async () => {
    let vakitIstegi = 0
    const { istemci, istekler } = kur((adres) => {
      if (adres.endsWith('/Auth/Login')) return json({ data: { accessToken: `belirtec-${istekler.length}` }, success: true })
      vakitIstegi += 1
      return vakitIstegi === 1 ? json({}, 401) : json(AYLIK)
    })
    await expect(istemci.aylik(7)).resolves.toHaveLength(1)
    expect(istekler.map((i) => i.adres.split('diyanet.test')[1])).toEqual(['/Auth/Login', '/api/PrayerTime/Monthly/7', '/Auth/Login', '/api/PrayerTime/Monthly/7'])
  })

  it('günlük istek sınırında durur; ertesi gün yeniden açılır', async () => {
    const { istemci, istekler, ilerlet } = kur(standart)
    for (let i = 0; i < GUNLUK_DIYANET_ISTEK; i += 1) await istemci.aylik(i + 1)
    expect(istemci.kalanIstek()).toBe(0)
    const oncekiSayi = istekler.length
    await expect(istemci.aylik(99)).rejects.toBeInstanceOf(DiyanetSinirHatasi)
    expect(istekler).toHaveLength(oncekiSayi)
    ilerlet(24 * 60 * 60 * 1000)
    expect(istemci.kalanIstek()).toBe(GUNLUK_DIYANET_ISTEK)
    await expect(istemci.aylik(99)).resolves.toHaveLength(1)
  })

  it('giriş veya vakit isteği başarısızsa hata fırlatır', async () => {
    await expect(kur(() => json({}, 500)).istemci.aylik(1)).rejects.toThrow(/giriş/i)
    const { istemci } = kur((adres) => (adres.endsWith('/Auth/Login') ? json({ data: { accessToken: 'b' }, success: true }) : json({}, 503)))
    await expect(istemci.aylik(1)).rejects.toThrow(/503/)
  })

  it('belirteç dönmeyen giriş hata sayılır', async () => {
    await expect(kur(() => json({ data: {}, success: false })).istemci.aylik(1)).rejects.toThrow(/belirteç/)
  })
})
