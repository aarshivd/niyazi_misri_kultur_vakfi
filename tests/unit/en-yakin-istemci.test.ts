import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import {
  EnYakinHata,
  SAKLAMA_SURESI_MS,
  enYakinGetir,
  hataSakla,
  hatayiOku,
  sonucuOku,
  sonucuSakla,
  sonucuTemizle,
} from '@/lib/en-yakin-istemci'

// Ortam node: sessionStorage, navigator.geolocation ve fetch globalThis taklitleriyle kurulur.
class DepoTaklidi {
  readonly veri = new Map<string, string>()
  getItem(k: string) {
    return this.veri.get(k) ?? null
  }
  setItem(k: string, v: string) {
    this.veri.set(k, v)
  }
  removeItem(k: string) {
    this.veri.delete(k)
  }
}

let depo: DepoTaklidi
const ILK = 1_700_000_000_000
const sonuc = [
  { slug: 'merkez', km: 0 },
  { slug: 'darende', km: 83 },
]

function konumTaklidi(davranis: 'basari' | 'red') {
  const getCurrentPosition = vi.fn((basari: PositionCallback, hata?: PositionErrorCallback | null, _secenek?: PositionOptions) => {
    if (davranis === 'basari') basari({ coords: { latitude: 38.35, longitude: 38.31 } } as GeolocationPosition)
    else hata?.({ code: 1, message: 'reddedildi' } as GeolocationPositionError)
  })
  vi.stubGlobal('navigator', { geolocation: { getCurrentPosition } })
  return getCurrentPosition
}

function yanitla(durum: number, govde: unknown) {
  const fetchTaklidi = vi.fn(async () => new Response(JSON.stringify(govde), { status: durum, headers: { 'content-type': 'application/json' } }))
  vi.stubGlobal('fetch', fetchTaklidi)
  return fetchTaklidi
}

async function hataKodu(): Promise<string | undefined> {
  try {
    await enYakinGetir()
  } catch (e) {
    expect(e).toBeInstanceOf(EnYakinHata)
    return (e as EnYakinHata).kod
  }
  return undefined
}

beforeEach(() => {
  depo = new DepoTaklidi()
  vi.stubGlobal('sessionStorage', depo)
})
afterEach(() => {
  vi.unstubAllGlobals()
})

describe('sonuç saklama', () => {
  it('yazdığını 10 dakika içinde okur', () => {
    sonucuSakla(sonuc, ILK)
    expect(sonucuOku(ILK + 1000)).toEqual(sonuc)
    expect(sonucuOku(ILK + SAKLAMA_SURESI_MS)).toEqual(sonuc)
  })

  it('10 dakikayı aşınca null döner ve temizler', () => {
    sonucuSakla(sonuc, ILK)
    expect(sonucuOku(ILK + SAKLAMA_SURESI_MS + 1)).toBeNull()
    expect(depo.veri.size).toBe(0)
  })

  it('gelecekteki zaman damgası geçersizdir', () => {
    sonucuSakla(sonuc, ILK + 60_000)
    expect(sonucuOku(ILK)).toBeNull()
  })

  it.each([
    ['bozuk JSON', '{bozuk'],
    ['dizi değil', JSON.stringify({ sonuc: {}, zaman: ILK })],
    ['km kesirli', JSON.stringify({ sonuc: [{ slug: 'a', km: 1.5 }], zaman: ILK })],
    ['km negatif', JSON.stringify({ sonuc: [{ slug: 'a', km: -1 }], zaman: ILK })],
    ['fazladan alan', JSON.stringify({ sonuc: [{ slug: 'a', km: 1, lat: 38 }], zaman: ILK })],
    ['zaman yok', JSON.stringify({ sonuc })],
  ])('%s → null ve temizler', (_ad, metin) => {
    depo.setItem('niyazi:en-yakin', metin)
    expect(sonucuOku(ILK)).toBeNull()
    expect(depo.veri.size).toBe(0)
  })

  it('kayıt yoksa null', () => {
    expect(sonucuOku(ILK)).toBeNull()
  })

  it('sonucuTemizle kaydı siler', () => {
    sonucuSakla(sonuc, ILK)
    sonucuTemizle()
    expect(sonucuOku(ILK)).toBeNull()
  })

  it('koordinat saklanmaz: yalnızca slug ve km yazılır', () => {
    // Çağıran yanlışlıkla fazladan alan taşısa bile depoya girmez.
    sonucuSakla([{ slug: 'merkez', km: 2, lat: 38.4, lng: 38.3, latitude: 1, longitude: 2 } as never], ILK)
    const metin = [...depo.veri.values()].join('')
    expect(metin).not.toMatch(/lat|lng|latitude|longitude/i)
    expect(sonucuOku(ILK)).toEqual([{ slug: 'merkez', km: 2 }])
  })

  it('depolama erişilemezse sessizce geçer', () => {
    vi.stubGlobal('sessionStorage', undefined)
    expect(() => sonucuSakla(sonuc, ILK)).not.toThrow()
    expect(sonucuOku(ILK)).toBeNull()
    expect(() => sonucuTemizle()).not.toThrow()
    expect(() => hataSakla('izin', ILK)).not.toThrow()
    expect(hatayiOku(ILK)).toBeNull()
  })

  it('depolama hata fırlatırsa sessizce geçer', () => {
    vi.stubGlobal('sessionStorage', {
      getItem: () => {
        throw new Error('engelli')
      },
      setItem: () => {
        throw new Error('dolu')
      },
      removeItem: () => {
        throw new Error('engelli')
      },
    })
    expect(() => sonucuSakla(sonuc, ILK)).not.toThrow()
    expect(sonucuOku(ILK)).toBeNull()
    expect(() => sonucuTemizle()).not.toThrow()
  })
})

describe('hata saklama', () => {
  it('okur ve siler (tek seferlik)', () => {
    hataSakla('izin', ILK)
    expect(hatayiOku(ILK + 1000)).toBe('izin')
    expect(hatayiOku(ILK + 1000)).toBeNull()
  })

  it('kısa ömürlüdür: eskiyen bilgi gösterilmez ama silinir', () => {
    hataSakla('hata', ILK)
    expect(hatayiOku(ILK + 10 * 60 * 1000)).toBeNull()
    expect(depo.veri.size).toBe(0)
  })

  it('bozuk kayıt null döner', () => {
    depo.setItem('niyazi:en-yakin-hata', JSON.stringify({ kod: 'baska', zaman: ILK }))
    expect(hatayiOku(ILK)).toBeNull()
    expect(depo.veri.size).toBe(0)
  })

  it('sonuç kaydına dokunmaz', () => {
    sonucuSakla(sonuc, ILK)
    hataSakla('izin', ILK)
    hatayiOku(ILK)
    expect(sonucuOku(ILK)).toEqual(sonuc)
  })
})

describe('enYakinGetir', () => {
  it('konumu düşük doğrulukla ve 10 sn zaman aşımıyla ister', async () => {
    const konum = konumTaklidi('basari')
    yanitla(200, sonuc)
    await enYakinGetir()
    expect(konum).toHaveBeenCalledTimes(1)
    expect(konum.mock.calls[0]?.[2]).toEqual({ enableHighAccuracy: false, timeout: 10_000 })
  })

  it('POST gövdesi yalnızca { lat, lng } içerir', async () => {
    konumTaklidi('basari')
    const f = yanitla(200, sonuc)
    expect(await enYakinGetir()).toEqual(sonuc)
    const [adres, secenek] = f.mock.calls[0] as unknown as [string, RequestInit]
    expect(adres).toBe('/api/en-yakin')
    expect(secenek.method).toBe('POST')
    expect(JSON.parse(secenek.body as string)).toEqual({ lat: 38.35, lng: 38.31 })
  })

  it('izin reddedilirse "izin" kodu ve fetch çağrılmaz', async () => {
    konumTaklidi('red')
    const f = yanitla(200, sonuc)
    expect(await hataKodu()).toBe('izin')
    expect(f).not.toHaveBeenCalled()
  })

  it('konum desteği yoksa "izin"', async () => {
    vi.stubGlobal('navigator', {})
    expect(await hataKodu()).toBe('izin')
  })

  it.each([400, 429, 500, 503])('%i yanıtı → "hata"', async (durum) => {
    konumTaklidi('basari')
    yanitla(durum, { hata: 'x' })
    expect(await hataKodu()).toBe('hata')
  })

  it('ağ hatası → "hata"', async () => {
    konumTaklidi('basari')
    vi.stubGlobal('fetch', vi.fn(async () => Promise.reject(new TypeError('ağ yok'))))
    expect(await hataKodu()).toBe('hata')
  })

  it('JSON olmayan yanıt → "hata"', async () => {
    konumTaklidi('basari')
    vi.stubGlobal('fetch', vi.fn(async () => new Response('<html>', { status: 200 })))
    expect(await hataKodu()).toBe('hata')
  })

  it.each([
    ['dizi değil', { slug: 'a', km: 1 }],
    ['km metin', [{ slug: 'a', km: '3' }]],
    ['km kesirli', [{ slug: 'a', km: 2.5 }]],
    ['slug yok', [{ km: 3 }]],
    ['fazladan alan (koordinat)', [{ slug: 'a', km: 3, lat: 38.4, lng: 38.3 }]],
  ])('bozuk yanıt şekli (%s) → "hata"', async (_ad, govde) => {
    konumTaklidi('basari')
    yanitla(200, govde)
    expect(await hataKodu()).toBe('hata')
  })

  it('boş liste geçerli bir sonuçtur', async () => {
    konumTaklidi('basari')
    yanitla(200, [])
    expect(await enYakinGetir()).toEqual([])
  })

  it('hiçbir adımda depolamaya yazmaz', async () => {
    konumTaklidi('basari')
    yanitla(200, sonuc)
    await enYakinGetir()
    expect(depo.veri.size).toBe(0)
  })
})
