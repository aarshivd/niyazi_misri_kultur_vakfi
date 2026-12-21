import { describe, expect, it, vi } from 'vitest'
import { icYenilemeIstegi, yenile, type YenileBagimliliklari } from '@/lib/yenile'

function bagimliliklar() {
  const b = {
    revalidatePath: vi.fn(),
    icIstek: vi.fn(async () => {}),
  } satisfies YenileBagimliliklari
  return b
}

describe('yenile', () => {
  it('REST isteğinde revalidatePath beş dil için çağrılır', async () => {
    const b = bagimliliklar()
    const sonuc = await yenile({ payloadAPI: 'REST' }, { yollar: ['/', '/medreseler'], tum: false }, b)
    expect(sonuc).toBe('rest')
    expect(b.revalidatePath.mock.calls.map((c) => c[0])).toEqual([
      '/tr',
      '/tr/medreseler',
      '/en',
      '/en/medreseler',
      '/ar',
      '/ar/medreseler',
      '/ku',
      '/ku/medreseler',
      '/zza',
      '/zza/medreseler',
    ])
    expect(b.icIstek).not.toHaveBeenCalled()
  })

  it('REST isteğinde "tüm sayfalar" layout yenilemesidir', async () => {
    const b = bagimliliklar()
    await yenile({ payloadAPI: 'REST' }, { yollar: [], tum: true }, b)
    expect(b.revalidatePath).toHaveBeenCalledOnce()
    expect(b.revalidatePath).toHaveBeenCalledWith('/', 'layout')
  })

  it('Local API isteğinde iç istek yolu seçilir, revalidatePath çağrılmaz', async () => {
    const b = bagimliliklar()
    const sonuc = await yenile({ payloadAPI: 'local' }, { yollar: ['/'], tum: false }, b)
    expect(sonuc).toBe('ic-istek')
    expect(b.revalidatePath).not.toHaveBeenCalled()
    expect(b.icIstek).toHaveBeenCalledWith({ yollar: ['/tr', '/en', '/ar', '/ku', '/zza'], tum: false })
  })

  it('payloadAPI belirsizse de revalidatePath kullanılmaz', async () => {
    const b = bagimliliklar()
    await yenile({}, { yollar: ['/'], tum: false }, b)
    expect(b.revalidatePath).not.toHaveBeenCalled()
    expect(b.icIstek).toHaveBeenCalledOnce()
  })

  it('disableRevalidate ve boş etki hiçbir şey yapmaz', async () => {
    const b = bagimliliklar()
    expect(await yenile({ payloadAPI: 'REST', context: { disableRevalidate: true } }, { yollar: ['/'], tum: false }, b)).toBe('atlandi')
    expect(await yenile({ payloadAPI: 'REST' }, { yollar: [], tum: false }, b)).toBe('atlandi')
    expect(b.revalidatePath).not.toHaveBeenCalled()
    expect(b.icIstek).not.toHaveBeenCalled()
  })

  it('hata fırlatılırsa yutulur ve günlüğe yazılır', async () => {
    const b = bagimliliklar()
    b.revalidatePath.mockImplementation(() => {
      throw new Error('patladı')
    })
    const hata = vi.fn()
    const sonuc = await yenile({ payloadAPI: 'REST', payload: { logger: { info: vi.fn(), error: hata } } }, { yollar: ['/'], tum: false }, b)
    expect(sonuc).toBe('hata')
    expect(hata).toHaveBeenCalledOnce()
  })
})

describe('icYenilemeIstegi (POST /api/cron/yenile)', () => {
  const env = { CRON_SECRET: 'gizli-anahtar', INTERNAL_URL: 'http://127.0.0.1:3100/' }
  const taklit = (durum = 200) => vi.fn(async () => new Response('{}', { status: durum }))

  it('tüm sayfalar: gövdesiz, Bearer anahtarla, iç adrese', async () => {
    const fetchFn = taklit()
    await icYenilemeIstegi({ yollar: [], tum: true }, { fetchFn: fetchFn as never, env })
    const [adres, secenek] = fetchFn.mock.calls[0] as unknown as [string, RequestInit]
    expect(adres).toBe('http://127.0.0.1:3100/api/cron/yenile')
    expect(secenek.method).toBe('POST')
    expect(secenek.body).toBeUndefined()
    expect(new Headers(secenek.headers).get('Authorization')).toBe('Bearer gizli-anahtar')
  })

  it('belirli adresler: { yollar } gövdesi JSON', async () => {
    const fetchFn = taklit()
    await icYenilemeIstegi({ yollar: ['/tr', '/tr/medreseler'], tum: false }, { fetchFn: fetchFn as never, env })
    const [, secenek] = fetchFn.mock.calls[0] as unknown as [string, RequestInit]
    expect(JSON.parse(String(secenek.body))).toEqual({ yollar: ['/tr', '/tr/medreseler'] })
    expect(new Headers(secenek.headers).get('Content-Type')).toBe('application/json')
  })

  it('başarısız yanıtta fırlatır (yenile bunu yakalar ve günlüğe yazar)', async () => {
    await expect(icYenilemeIstegi({ yollar: [], tum: true }, { fetchFn: taklit(401) as never, env })).rejects.toThrow(/401/)
  })

  it('CRON_SECRET yoksa istek atılmaz, günlüğe yazılır', async () => {
    const fetchFn = taklit()
    const info = vi.fn()
    await icYenilemeIstegi({ yollar: [], tum: true }, { fetchFn: fetchFn as never, env: {}, logger: { info } })
    expect(fetchFn).not.toHaveBeenCalled()
    expect(info).toHaveBeenCalledOnce()
  })

  it('INTERNAL_URL yoksa yerel adres kullanılır', async () => {
    const fetchFn = taklit()
    await icYenilemeIstegi({ yollar: [], tum: true }, { fetchFn: fetchFn as never, env: { CRON_SECRET: 'x' } })
    expect((fetchFn.mock.calls[0] as unknown as [string])[0]).toBe('http://127.0.0.1:3000/api/cron/yenile')
  })
})
