import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { VAKIT_YERI_ANAHTARI } from '@/components/kabuk/vakit-deposu'
import { vakitYanitiniCevir } from '@/lib/vakit-yaniti'

const GUN = { imsak: '05:19', gunes: '06:41', ogle: '12:16', ikindi: '15:12', aksam: '17:40', yatsi: '18:57' }
const YANIT = { yer: 'darende', kaynak: 'aladhan', bugun: { tarih: '2026-10-27', ...GUN }, yarin: { tarih: '2026-10-28', ...GUN, imsak: '05:20' } }

describe('vakitYanitiniCevir', () => {
  it('bugün ve yarın günlerini yer ve kaynakla verir', () => {
    expect(vakitYanitiniCevir(YANIT, 'darende')).toEqual([
      { place: 'darende', date: '2026-10-27', source: 'aladhan', times: GUN },
      { place: 'darende', date: '2026-10-28', source: 'aladhan', times: { ...GUN, imsak: '05:20' } },
    ])
  })

  it('başka yerin yanıtı, bilinmeyen kaynak ve bozuk saat reddedilir', () => {
    expect(vakitYanitiniCevir(YANIT, 'kale')).toBeNull()
    expect(vakitYanitiniCevir({ ...YANIT, kaynak: 'x' }, 'darende')).toBeNull()
    expect(vakitYanitiniCevir({ ...YANIT, yarin: { tarih: '2026-10-28', ...GUN, yatsi: '99:99' } }, 'darende')).toBeNull()
    expect(vakitYanitiniCevir({ ...YANIT, bugun: { ...GUN } }, 'darende')).toBeNull()
    expect(vakitYanitiniCevir(null, 'darende')).toBeNull()
  })
})

// Tarayıcı depoları taklit edilir (Vitest düğüm ortamında çalışır).
function depoTaklidi(baslangic: Record<string, string> = {}, bozuk = false) {
  const veri = new Map(Object.entries(baslangic))
  const dinleyiciler: Array<(olay: { key: string | null }) => void> = []
  const localStorage = {
    getItem: (k: string) => {
      if (bozuk) throw new Error('erişim yok')
      return veri.get(k) ?? null
    },
    setItem: (k: string, v: string) => {
      if (bozuk) throw new Error('erişim yok')
      veri.set(k, v)
    },
  }
  vi.stubGlobal('window', { localStorage, addEventListener: (_: string, f: (olay: { key: string | null }) => void) => dinleyiciler.push(f) })
  return { veri, olayYolla: (key: string) => dinleyiciler.forEach((f) => f({ key })) }
}

describe('vakit deposu', () => {
  type Depo = typeof import('@/components/kabuk/vakit-deposu')
  const yuklenenler: Depo[] = []

  beforeEach(() => {
    vi.resetModules()
  })
  afterEach(() => {
    for (const depo of yuklenenler.splice(0)) depo.depoyuSifirla()
    vi.unstubAllGlobals()
  })

  // Modül düzeyinde "başlatıldı" bayrağı ve durum olduğundan her test modülü taze yükler.
  async function taze(): Promise<Depo> {
    const depo = await import('@/components/kabuk/vakit-deposu')
    yuklenenler.push(depo)
    return depo
  }

  it('kayıtlı yer bağlanınca alınır; geçersiz kayıt Merkez\'e düşer', async () => {
    depoTaklidi({ [VAKIT_YERI_ANAHTARI]: 'hekimhan' })
    const depo = await taze()
    expect(depo.depoAnlik().yer).toBe('merkez')
    depo.depoyuBaslat()
    expect(depo.depoAnlik().yer).toBe('hekimhan')

    vi.resetModules()
    depoTaklidi({ [VAKIT_YERI_ANAHTARI]: 'istanbul' })
    const ikinci = await taze()
    ikinci.depoyuBaslat()
    expect(ikinci.depoAnlik().yer).toBe('merkez')
  })

  it('erişilemeyen depoda (özel pencere) çökmez; seçim bellekte kalır', async () => {
    depoTaklidi({}, true)
    const depo = await taze()
    depo.depoyuBaslat()
    expect(depo.depoAnlik().yer).toBe('merkez')
    depo.yerSec('kale')
    expect(depo.depoAnlik().yer).toBe('kale')
  })

  it('yer seçimi kaydedilir, geçersiz yer yok sayılır, abonelere haber verilir', async () => {
    const taklit = depoTaklidi()
    const depo = await taze()
    const dinleyici = vi.fn()
    const iptal = depo.depoAbone(dinleyici)
    depo.yerSec('darende')
    expect(taklit.veri.get(VAKIT_YERI_ANAHTARI)).toBe('darende')
    expect(dinleyici).toHaveBeenCalledTimes(1)
    depo.yerSec('yok-boyle')
    depo.yerSec('darende')
    expect(dinleyici).toHaveBeenCalledTimes(1)
    iptal()
    depo.yerSec('kale')
    expect(dinleyici).toHaveBeenCalledTimes(1)
  })

  it('başka sekmedeki seçim izlenir', async () => {
    const taklit = depoTaklidi()
    const depo = await taze()
    depo.depoyuBaslat()
    taklit.veri.set(VAKIT_YERI_ANAHTARI, 'arguvan')
    taklit.olayYolla(VAKIT_YERI_ANAHTARI)
    expect(depo.depoAnlik().yer).toBe('arguvan')
  })

  it('yerYukle: yanıtı kaydeder, aynı yer için eşzamanlı tek istek atar', async () => {
    depoTaklidi()
    const fetchFn = vi.fn(async (_girdi: RequestInfo | URL) => new Response(JSON.stringify(YANIT), { status: 200 }))
    vi.stubGlobal('fetch', fetchFn)
    const depo = await taze()
    depo.yerYukle('darende')
    depo.yerYukle('darende')
    expect(depo.depoAnlik().yerler.get('darende')?.durum).toBe('yukleniyor')
    await vi.waitFor(() => expect(depo.depoAnlik().yerler.get('darende')?.durum).toBe('hazir'))
    expect(fetchFn).toHaveBeenCalledTimes(1)
    expect(String(fetchFn.mock.calls[0]![0])).toBe('/api/vakitler?yer=darende')
    expect(depo.depoAnlik().yerler.get('darende')?.gunler).toHaveLength(2)
  })

  it('yerYukle: 503 ve bozuk yanıt "hata" olur, önceki günler korunur', async () => {
    depoTaklidi()
    vi.stubGlobal('fetch', vi.fn(async () => new Response('{}', { status: 503 })))
    const depo = await taze()
    depo.yerYukle('kale')
    await vi.waitFor(() => expect(depo.depoAnlik().yerler.get('kale')?.durum).toBe('hata'))
    expect(depo.depoAnlik().yerler.get('kale')?.gunler).toEqual([])

    vi.stubGlobal('fetch', vi.fn(async () => new Response(JSON.stringify({ yer: 'kale' }), { status: 200 })))
    depo.yerYukle('kale')
    await vi.waitFor(() => expect(depo.depoAnlik().yerler.get('kale')?.durum).toBe('hata'))
  })

  it('ağ hatası "hata" olur', async () => {
    depoTaklidi()
    vi.stubGlobal('fetch', vi.fn(async () => Promise.reject(new TypeError('ağ yok'))))
    const depo = await taze()
    depo.yerYukle('kale')
    await vi.waitFor(() => expect(depo.depoAnlik().yerler.get('kale')?.durum).toBe('hata'))
  })
})
