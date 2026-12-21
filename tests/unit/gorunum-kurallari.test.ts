import { describe, expect, it } from 'vitest'
import { asenkronKayitKurallari, kayitKurallari } from '@/lib/denetim/kurallar'
import type { Belge, Cozucu, KuralBaglami, MedyaBilgisi } from '@/lib/denetim/tipler'

const SIMDI = '2026-10-27T13:28:00.000Z'
const PARLAK: MedyaBilgisi = { genislik: 1920, yukseklik: 1080, svg: false, paket: false, luminance: { start: 0.9, end: 0.9 } }
const KOYU: MedyaBilgisi = { genislik: 1920, yukseklik: 1080, svg: false, paket: false, luminance: { start: 0.03, end: 0.03 } }
const ORTA: MedyaBilgisi = { genislik: 1920, yukseklik: 1080, svg: false, paket: false, luminance: { start: 0.4, end: 0.4 } }

const cozucu = (medya: Record<string, MedyaBilgisi | null>): Cozucu => ({ medya: async (k) => medya[String(k)] ?? null })
const baglam = (yayindaki: Belge | null, c?: Cozucu): KuralBaglami => ({ dil: 'tr', simdi: SIMDI, yayindaki, cozucu: c })
const kodlar = (b: { seviye: string; kod: string }[]) => b.map((x) => `${x.seviye}:${x.kod}`)

const veri = (ek: Belge = {}): Belge => ({
  theme: 'zumrut',
  heroTone: 'gunbatimi',
  hero: { image: 1, position: 'tasarim', overlay: 60 },
  homeSections: [
    { section: 'risale', visible: true },
    { section: 'kayit', visible: true },
    { section: 'dersler', visible: true },
    { section: 'hizmetler', visible: true },
    { section: 'medreseler', visible: true },
    { section: 'akis', visible: true },
    { section: 'vecize', visible: true },
  ],
  pageImages: {},
  ...ek,
})

const eszamanli = (v: Belge, y: Belge | null = null) => kodlar(kayitKurallari.appearance!(v, baglam(y)))
const asenkron = async (v: Belge, y: Belge | null, medya: Record<string, MedyaBilgisi | null>) =>
  kodlar(await asenkronKayitKurallari.appearance!(v, baglam(y, cozucu(medya))))

describe('görünüm · eşzamanlı kurallar', () => {
  it('öntanımlı görünüm temiz', () => {
    expect(eszamanli(veri())).toEqual([])
  })
  it('Mavi saat seçilince bilgi; yayında zaten Mavi saat ise yeniden gösterilmez', () => {
    expect(eszamanli(veri({ heroTone: 'mavisaat' }), veri())).toContain('bilgi:ton-mavi-saat')
    expect(eszamanli(veri({ heroTone: 'mavisaat' }), veri({ heroTone: 'mavisaat' }))).not.toContain('bilgi:ton-mavi-saat')
  })
  it('konum odağa ayarlanınca bilgi; zaten yayındaysa tekrarlanmaz', () => {
    const v = veri({ hero: { image: 2, position: 'odak', overlay: 60 } })
    expect(eszamanli(v, veri())).toContain('bilgi:konum-odaga-ayarlandi')
    expect(eszamanli(v, v)).not.toContain('bilgi:konum-odaga-ayarlandi')
  })
  it('bölüm kuralları sürer: açık zeminli ilk bölüm engel', () => {
    const v = veri({ homeSections: [{ section: 'kayit', visible: true }] })
    expect(eszamanli(v)).toContain('engel:ilk-bolum-acik')
  })
})

describe('görünüm · okunurluk (asenkron)', () => {
  it('koyu görsel: bulgu yok', async () => {
    expect(await asenkron(veri(), null, { 1: KOYU })).toEqual([])
  })
  it('parlak görsel ve düşük örtü, görsel yeni: engel', async () => {
    const v = veri({ hero: { image: 1, position: 'tasarim', overlay: 40 } })
    expect(await asenkron(v, null, { 1: PARLAK })).toContain('engel:okunurluk-cok-dusuk')
  })
  it('aynı parlak görsel yayındakiyle aynıysa yalnızca uyarı (yayındaki ayar yayını durdurmaz)', async () => {
    const v = veri({ hero: { image: 1, position: 'tasarim', overlay: 40 } })
    expect(await asenkron(v, v, { 1: PARLAK })).toEqual(['uyari:okunurluk-cok-dusuk'])
  })
  it('yayındaki ayar engel değilse ileti "yayınlanamaz" demez', async () => {
    const v = veri({ hero: { image: 1, position: 'tasarim', overlay: 40 } })
    const b = await asenkronKayitKurallari.appearance!(v, baglam(v, cozucu({ 1: PARLAK })))
    expect(b.map((x) => x.seviye)).toEqual(['uyari'])
    expect(b[0]?.mesaj).not.toMatch(/yayınlanamaz/)
    const yeni = await asenkronKayitKurallari.appearance!(v, baglam(null, cozucu({ 1: PARLAK })))
    expect(yeni[0]?.mesaj).toMatch(/yayınlanamaz/)
  })
  it('örtü azalınca yayındakine göre değişmiş sayılır ve yeniden engel olur', async () => {
    const yayinda = veri({ hero: { image: 1, position: 'tasarim', overlay: 60 } })
    const v = veri({ hero: { image: 1, position: 'tasarim', overlay: 40 } })
    expect(await asenkron(v, yayinda, { 1: PARLAK })).toContain('engel:okunurluk-cok-dusuk')
  })
  it('orta parlaklıkta 4,5 altı uyarı; örtü artırılınca kalkar', async () => {
    expect(await asenkron(veri({ hero: { image: 1, position: 'tasarim', overlay: 40 } }), null, { 1: ORTA })).toEqual(['uyari:okunurluk-dusuk'])
    expect(await asenkron(veri({ hero: { image: 1, position: 'tasarim', overlay: 80 } }), null, { 1: ORTA })).toEqual([])
  })
  it('parlaklık bilgisi olmayan görsel (SVG, eski kayıt), bulunamayan medya ve çözümleyicisiz çağrı: bulgu yok', async () => {
    expect(await asenkron(veri(), null, { 1: { ...PARLAK, luminance: null } })).toEqual([])
    expect(await asenkron(veri(), null, { 1: null })).toEqual([])
    expect(kodlar(await asenkronKayitKurallari.appearance!(veri(), baglam(null)))).toEqual([])
  })
  it('görsel nesne olarak da gelebilir ({ id })', async () => {
    const v = veri({ hero: { image: { id: 1 }, position: 'tasarim', overlay: 40 } })
    expect(await asenkron(v, null, { 1: PARLAK })).toContain('engel:okunurluk-cok-dusuk')
  })
  it('sayfa başlığı görseli parlaksa yalnızca uyarı', async () => {
    const v = veri({ pageImages: { aboutHero: { image: 5, position: 'tasarim' } } })
    expect(await asenkron(v, null, { 1: KOYU, 5: PARLAK })).toEqual(['uyari:okunurluk-sayfa-basligi'])
  })
})
