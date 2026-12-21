import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest'
import { POST as cronPost } from '@/app/api/cron/[is]/route'
import { GET as vakitlerGet } from '@/app/api/vakitler/route'
import { VAKIT_YERLERI } from '@/lib/ilceler'
import { eksikleriTamamla, vakitleriYaz } from '@/lib/vakitler/tamamla'
import { vakitBekleyenleriniSifirla } from '@/lib/vakitler/yer-vakitleri'
import type { DiyanetIstemcisi } from '@/lib/vakitler/diyanet'
import type { GunVakti } from '@/lib/vakitler/tip'
import { payloadAl, type Payload } from './yardimci'

// docs/08 → "Namaz vakitleri" ve docs/09 → "Zamanlanmış görevler": cron uç noktaları, vakit işi ve /api/vakitler (test veritabanı, dış servisler taklit).
// Sabit an 27 Ekim 2026 16:28 (ortam.ts); tohum yalnızca Malatya · Merkez'in 27–28 Ekim Diyanet kayıtlarını taşır.

// Sayfa yenileme Next istek bağlamı ister; testte yalnızca çağrılar izlenir.
const yenileTaklidi = vi.hoisted(() => vi.fn())
vi.mock('next/cache', () => ({ revalidatePath: yenileTaklidi }))

const ANAHTAR = 'test-cron-anahtari'
const SAATLER = { imsak: '05:30', gunes: '06:50', ogle: '12:20', ikindi: '15:10', aksam: '17:35', yatsi: '18:55' }

let payload: Payload

function cronIstegi(is: string, secenek: { anahtar?: string | null; govde?: string } = {}): Promise<Response> {
  const basliklar = new Headers()
  const anahtar = secenek.anahtar === undefined ? ANAHTAR : secenek.anahtar
  if (anahtar !== null) basliklar.set('Authorization', `Bearer ${anahtar}`)
  return cronPost(new Request(`http://localhost/api/cron/${is}`, { method: 'POST', headers: basliklar, body: secenek.govde }), { params: Promise.resolve({ is }) })
}

// Aladhan taklidi: istenen ayın bütün günlerini "04:54 (+03)" biçiminde döndürür.
function aladhanTaklidi(durum: 'tamam' | 'hata' = 'tamam') {
  const taklit = vi.fn(async (girdi: RequestInfo | URL) => {
    if (durum === 'hata') throw new TypeError('ağ yok')
    const eslesme = /calendar\/(\d{4})\/(\d{1,2})\?/.exec(String(girdi))
    if (!eslesme) return new Response('{}', { status: 404 })
    const yil = Number(eslesme[1])
    const ay = Number(eslesme[2])
    const gunSayisi = new Date(Date.UTC(yil, ay, 0)).getUTCDate()
    const data = Array.from({ length: gunSayisi }, (_, i) => ({
      timings: {
        Fajr: `${SAATLER.imsak} (+03)`,
        Sunrise: `${SAATLER.gunes} (+03)`,
        Dhuhr: `${SAATLER.ogle} (+03)`,
        Asr: `${SAATLER.ikindi} (+03)`,
        Maghrib: `${SAATLER.aksam} (+03)`,
        Isha: `${SAATLER.yatsi} (+03)`,
        Imsak: '00:00 (+03)',
      },
      date: { gregorian: { date: `${String(i + 1).padStart(2, '0')}-${String(ay).padStart(2, '0')}-${yil}` } },
    }))
    return new Response(JSON.stringify({ code: 200, data }), { status: 200 })
  })
  vi.stubGlobal('fetch', taklit)
  return taklit
}

async function kayitlar(yer?: string) {
  const sonuc = await payload.find({
    collection: 'prayer-times',
    where: yer ? { place: { equals: yer } } : { id: { exists: true } },
    depth: 0,
    pagination: false,
    sort: 'date',
    overrideAccess: true,
  })
  return sonuc.docs as unknown as Array<{ place: string; date: string; source: string } & typeof SAATLER>
}

// Tohum kayıtlarının dışındakileri siler (Merkez 27–28 Ekim Diyanet kayıtları kalır).
async function temizle(): Promise<void> {
  await payload.delete({
    collection: 'prayer-times',
    where: { or: [{ place: { not_equals: 'merkez' } }, { source: { equals: 'aladhan' } }, { date: { greater_than: '2026-10-28' } }] },
    overrideAccess: true,
  })
}

beforeAll(async () => {
  payload = await payloadAl()
  process.env.CRON_SECRET = ANAHTAR
})

beforeEach(async () => {
  yenileTaklidi.mockClear()
  vakitBekleyenleriniSifirla()
  await temizle()
})

afterEach(() => {
  vi.unstubAllGlobals()
})

afterAll(async () => {
  delete process.env.CRON_SECRET
  await temizle()
})

describe('/api/cron/[is] · yetki', () => {
  it('anahtarsız, yanlış anahtarlı ve anahtar tanımsızken 401', async () => {
    expect((await cronIstegi('yenile', { anahtar: null })).status).toBe(401)
    expect((await cronIstegi('yenile', { anahtar: 'yanlis' })).status).toBe(401)
    expect((await cronIstegi('namaz-vakitleri', { anahtar: null })).status).toBe(401)
    delete process.env.CRON_SECRET
    try {
      // Anahtar tanımlı değilken boş "Bearer" ve gerçek anahtar dahil her istek reddedilir.
      expect((await cronIstegi('yenile', { anahtar: ANAHTAR })).status).toBe(401)
    } finally {
      process.env.CRON_SECRET = ANAHTAR
    }
    expect(yenileTaklidi).not.toHaveBeenCalled()
  })

  it('401 yanıtı önbelleğe alınmaz ve aramaya kapalıdır', async () => {
    const yanit = await cronIstegi('yenile', { anahtar: null })
    expect(yanit.headers.get('cache-control')).toBe('no-store')
    expect(yanit.headers.get('x-robots-tag')).toContain('noindex')
  })

  it('bilinmeyen iş anahtarla 404', async () => {
    expect((await cronIstegi('yok-boyle')).status).toBe(404)
  })
})

describe('/api/cron/yenile', () => {
  it('gövdesiz çağrı bütün sayfaları kök yerleşim etiketiyle yeniler', async () => {
    const yanit = await cronIstegi('yenile')
    expect(yanit.status).toBe(200)
    expect(yenileTaklidi).toHaveBeenCalledOnce()
    expect(yenileTaklidi).toHaveBeenCalledWith('/', 'layout')
  })

  it('{ yollar } yalnızca o adresleri yeniler (yinelenenler tek sayılır)', async () => {
    const yanit = await cronIstegi('yenile', { govde: JSON.stringify({ yollar: ['/tr', '/tr/medreseler', '/tr'] }) })
    expect(yanit.status).toBe(200)
    expect(await yanit.json()).toMatchObject({ ok: true, yenilenen: 2 })
    expect(yenileTaklidi.mock.calls.map((c) => c[0])).toEqual(['/tr', '/tr/medreseler'])
  })

  it('geçersiz gövde 400 döner ve hiçbir şeyi yenilemez', async () => {
    for (const govde of ['{bozuk', '[]', JSON.stringify({ yollar: [] }), JSON.stringify({ yollar: ['/admin'] }), JSON.stringify({ yollar: ['/tr/a/b/c'] }), JSON.stringify({ baska: 1 })]) {
      expect((await cronIstegi('yenile', { govde })).status, govde).toBe(400)
    }
    expect(yenileTaklidi).not.toHaveBeenCalled()
  })
})

describe('/api/cron/namaz-vakitleri', () => {
  it('Diyanet hesabı yokken Aladhan ile 12 yerin bugün ve yarını dolar', async () => {
    const taklit = aladhanTaklidi()
    const yanit = await cronIstegi('namaz-vakitleri')
    expect(yanit.status).toBe(200)
    const ozet = (await yanit.json()) as { ok: boolean; diyanet: string[]; aladhan: string[]; eksik: string[] }
    expect(ozet.ok).toBe(true)
    expect(ozet.diyanet).toEqual([])
    expect(ozet.eksik).toEqual([])
    // Merkez'in bugün ve yarını tohumdan dolu: o yer için Aladhan'a gidilmez.
    expect(ozet.aladhan).toHaveLength(11)
    expect(ozet.aladhan).not.toContain('merkez')
    expect(taklit).toHaveBeenCalledTimes(11)

    const tum = await kayitlar()
    for (const yer of VAKIT_YERLERI) {
      for (const gun of ['2026-10-27', '2026-10-28']) {
        expect(tum.some((k) => k.place === yer && k.date === gun), `${yer} ${gun}`).toBe(true)
      }
    }
    expect(tum.find((k) => k.place === 'hekimhan' && k.date === '2026-10-27')).toMatchObject({ source: 'aladhan', imsak: '05:30', yatsi: '18:55' })
    // Geçmiş günler yazılmaz; ay sonuna kadar eksik günler yazılır.
    expect(tum.some((k) => k.place === 'hekimhan' && k.date === '2026-10-26')).toBe(false)
    expect(tum.some((k) => k.place === 'hekimhan' && k.date === '2026-10-31')).toBe(true)
  })

  it('ikinci çalışma yeni istek atmaz ve kayıtları çoğaltmaz', async () => {
    aladhanTaklidi()
    await cronIstegi('namaz-vakitleri')
    const sayi = (await kayitlar()).length
    const taklit = aladhanTaklidi()
    const yanit = await cronIstegi('namaz-vakitleri')
    expect(yanit.status).toBe(200)
    expect(taklit).not.toHaveBeenCalled()
    expect((await kayitlar()).length).toBe(sayi)
  })

  it('Aladhan kapalıyken eksik yerler için 502 döner, sayfa verisi bozulmaz', async () => {
    aladhanTaklidi('hata')
    const yanit = await cronIstegi('namaz-vakitleri')
    expect(yanit.status).toBe(502)
    const ozet = (await yanit.json()) as { ok: boolean; eksik: string[] }
    expect(ozet.ok).toBe(false)
    expect(ozet.eksik).toHaveLength(11)
    expect(ozet.eksik).not.toContain('merkez')
    expect((await kayitlar('merkez')).map((k) => k.date)).toEqual(['2026-10-27', '2026-10-28'])
  })

  it('iş yazarken sayfa yenilemesi tetiklenmez', async () => {
    aladhanTaklidi()
    await cronIstegi('namaz-vakitleri')
    expect(yenileTaklidi).not.toHaveBeenCalled()
  })
})

describe('vakitleriYaz · kaynak önceliği', () => {
  const gun = (date: string, imsak: string): GunVakti => ({ date, times: { ...SAATLER, imsak } })

  it('hesaplanmış vakit Diyanet kaydının üstüne yazmaz', async () => {
    const once = (await kayitlar('merkez')).find((k) => k.date === '2026-10-27')!
    const yazilan = await vakitleriYaz(payload, 'merkez', [gun('2026-10-27', '01:01')], 'aladhan', false)
    expect(yazilan).toBe(0)
    const sonra = (await kayitlar('merkez')).find((k) => k.date === '2026-10-27')!
    expect(sonra).toMatchObject({ source: 'diyanet', imsak: once.imsak })
  })

  it('Diyanet kaydı hesaplanmışın üstüne yazar', async () => {
    await vakitleriYaz(payload, 'kale', [gun('2026-10-27', '01:01')], 'aladhan', false)
    expect((await kayitlar('kale'))[0]).toMatchObject({ source: 'aladhan', imsak: '01:01' })
    expect(await vakitleriYaz(payload, 'kale', [gun('2026-10-27', '02:02')], 'diyanet', true)).toBe(1)
    const kayit = await kayitlar('kale')
    expect(kayit).toHaveLength(1)
    expect(kayit[0]).toMatchObject({ source: 'diyanet', imsak: '02:02' })
    // Aynı değerle yeniden yazmak güncelleme saymaz.
    expect(await vakitleriYaz(payload, 'kale', [gun('2026-10-27', '02:02')], 'diyanet', true)).toBe(0)
  })
})

describe('eksikleriTamamla · Diyanet', () => {
  function sahteDiyanet(gunler: GunVakti[], kalanHak = 4) {
    const aylik = vi.fn(async (_kimlik: number) => gunler)
    const istemci: DiyanetIstemcisi = { aylik, kalanIstek: () => kalanHak }
    return { aylik, istemci }
  }
  const resmi = (date: string, imsak: string): GunVakti => ({ date, times: { ...SAATLER, imsak } })
  const yerler = VAKIT_YERLERI.map((yer, i) => ({ yer, diyanetId: yer === 'darende' || yer === 'kale' ? 100 + i : null }))

  it('kimliği bilinen yerler için resmî vakitler hesaplanmışın önüne geçer', async () => {
    aladhanTaklidi()
    // 27 Ekim: hedef gelecek ayın ilk günüdür, yanıt onu da içerir.
    const { aylik, istemci } = sahteDiyanet([resmi('2026-10-26', '04:00'), resmi('2026-10-27', '05:01'), resmi('2026-10-28', '05:02'), resmi('2026-10-29', '05:03'), resmi('2026-11-01', '05:06')])
    const ozet = await eksikleriTamamla(payload, { diyanet: istemci, yerler })
    expect([...ozet.diyanet].sort()).toEqual(['darende', 'kale'])
    expect(aylik.mock.calls.map((c) => c[0]).sort()).toEqual([yerler.find((y) => y.yer === 'darende')!.diyanetId, yerler.find((y) => y.yer === 'kale')!.diyanetId].sort())
    expect(ozet.uyarilar).toEqual([])
    const darende = await kayitlar('darende')
    expect(darende.map((k) => k.date)).toEqual(['2026-10-27', '2026-10-28', '2026-10-29', '2026-11-01'])
    expect(darende.every((k) => k.source === 'diyanet')).toBe(true)
    expect(darende[0]!.imsak).toBe('05:01')
    // Diğer yerler Aladhan'dan tamamlandı.
    expect((await kayitlar('hekimhan'))[0]!.source).toBe('aladhan')
    expect(ozet.eksik).toEqual([])
  })

  it('resmî kaydı zaten olan yer için yeniden istek atılmaz', async () => {
    aladhanTaklidi()
    const { aylik, istemci } = sahteDiyanet([resmi('2026-10-27', '05:01'), resmi('2026-10-28', '05:02'), resmi('2026-11-01', '05:06')])
    await eksikleriTamamla(payload, { diyanet: istemci, yerler })
    expect(aylik).toHaveBeenCalledTimes(2)
    aylik.mockClear()
    await eksikleriTamamla(payload, { diyanet: istemci, yerler })
    expect(aylik).not.toHaveBeenCalled()
  })

  it('Diyanet hata verirse Aladhan yedeği devreye girer', async () => {
    aladhanTaklidi()
    const aylik = vi.fn(async () => {
      throw new Error('Diyanet 503 döndürdü')
    })
    const ozet = await eksikleriTamamla(payload, { diyanet: { aylik, kalanIstek: () => 4 }, yerler })
    expect(ozet.diyanet).toEqual([])
    expect(ozet.uyarilar.some((u) => u.startsWith('darende'))).toBe(true)
    expect((await kayitlar('darende'))[0]).toMatchObject({ source: 'aladhan', date: '2026-10-27' })
    expect(ozet.eksik).toEqual([])
  })

  it('günlük hak bitince istek atılmaz', async () => {
    aladhanTaklidi()
    const { aylik, istemci } = sahteDiyanet([resmi('2026-10-27', '05:01')], 0)
    await eksikleriTamamla(payload, { diyanet: istemci, yerler })
    expect(aylik).not.toHaveBeenCalled()
  })

  it('ayın 20\'sinden sonra gelecek ayın ilk günü aranır; yanıt kapsamıyorsa uyarı verir', async () => {
    aladhanTaklidi()
    const { istemci } = sahteDiyanet([resmi('2026-10-27', '05:01'), resmi('2026-10-28', '05:02')])
    const ozet = await eksikleriTamamla(payload, { diyanet: istemci, yerler, an: new Date('2026-10-27T16:28:00+03:00') })
    expect(ozet.uyarilar.some((u) => u.includes('2026-11-01'))).toBe(true)
  })
})

describe('GET /api/vakitler', () => {
  const istek = (sorgu: string) => vakitlerGet(new Request(`http://localhost/api/vakitler${sorgu}`))

  it('Merkez: docs/08 biçiminde yanıt ve gün sonunu aşmayan önbellek', async () => {
    const yanit = await istek('?yer=merkez')
    expect(yanit.status).toBe(200)
    const govde = await yanit.json()
    expect(govde).toEqual({
      yer: 'merkez',
      kaynak: 'diyanet',
      bugun: { tarih: '2026-10-27', imsak: '05:19', gunes: '06:41', ogle: '12:16', ikindi: '15:12', aksam: '17:40', yatsi: '18:57' },
      yarin: { tarih: '2026-10-28', imsak: '05:20', gunes: '06:42', ogle: '12:16', ikindi: '15:11', aksam: '17:39', yatsi: '18:56' },
    })
    // 16:28 → gece yarısına 7 saat 32 dakika kalır; sınır bir saattir.
    expect(yanit.headers.get('cache-control')).toBe('public, s-maxage=3600')
  })

  it('gece yarısına yakın önbellek süresi kalan süreyle sınırlanır', async () => {
    vi.stubEnv('SITE_NOW', '2026-10-27T23:50:00+03:00')
    try {
      // Bugün (27) ve yarın (28) kayıtlı: yanıt gelir; süre en çok 10 dakika.
      const yanit = await istek('?yer=merkez')
      expect(yanit.status).toBe(200)
      expect(yanit.headers.get('cache-control')).toBe('public, s-maxage=600')
    } finally {
      vi.unstubAllEnvs()
    }
  })

  it('yer verilmezse Merkez; geçersiz yer 400, önbelleğe alınmaz', async () => {
    expect(((await (await istek('')).json()) as { yer: string }).yer).toBe('merkez')
    const kotu = await istek('?yer=istanbul')
    expect(kotu.status).toBe(400)
    expect(kotu.headers.get('cache-control')).toBe('no-store')
    expect((await istek('?yer=battalgazi')).status).toBe(400)
  })

  it('yanıtta koordinat ve kayıt kimliği yoktur', async () => {
    const metin = await (await istek('?yer=merkez')).text()
    expect(metin).not.toMatch(/"(lat|lng|id|location|coordinates|diyanetId)"/)
  })

  it('kaydı olmayan yer Aladhan\'dan hesaplanıp kaydedilir ve hesaplanmış olarak işaretlenir', async () => {
    const taklit = aladhanTaklidi()
    const yanit = await istek('?yer=darende')
    expect(yanit.status).toBe(200)
    expect(await yanit.json()).toMatchObject({ yer: 'darende', kaynak: 'aladhan', bugun: { tarih: '2026-10-27', imsak: '05:30' }, yarin: { tarih: '2026-10-28' } })
    expect(taklit).toHaveBeenCalledTimes(1)
    // Sonraki istek veritabanından gelir.
    await istek('?yer=darende')
    expect(taklit).toHaveBeenCalledTimes(1)
  })

  it('aynı yer için eşzamanlı istekler tek Aladhan isteği atar', async () => {
    const taklit = aladhanTaklidi()
    const yanitlar = await Promise.all([istek('?yer=kale'), istek('?yer=kale'), istek('?yer=kale')])
    expect(yanitlar.map((y) => y.status)).toEqual([200, 200, 200])
    expect(taklit).toHaveBeenCalledTimes(1)
  })

  it('dış servis kapalıyken 503; başarısızlıktan sonra yeniden denenmez', async () => {
    const taklit = aladhanTaklidi('hata')
    const yanit = await istek('?yer=arapgir')
    expect(yanit.status).toBe(503)
    expect(yanit.headers.get('cache-control')).toBe('no-store')
    const cagri = taklit.mock.calls.length
    expect(cagri).toBeGreaterThan(0)
    expect((await istek('?yer=arapgir')).status).toBe(503)
    expect(taklit.mock.calls.length).toBe(cagri)
    // Başka yer etkilenmez.
    expect((await istek('?yer=merkez')).status).toBe(200)
  })
})
