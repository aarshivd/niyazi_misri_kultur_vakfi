import { beforeAll, describe, expect, it } from 'vitest'
import * as q from '@/lib/queries'
import { payloadAl, type Payload } from './yardimci'

// docs/04-sayfalar/02-vakfimiz.md: Yönetim Kurulu (`order` sırası) ve Vakfımız sayfası verisi (seed'den).

let payload: Payload

beforeAll(async () => {
  payload = await payloadAl()
})

const TR = { dil: 'tr' } as const
const YASAK_ANAHTARLAR = ['location', 'lat', 'lng', 'coordinates', 'latitude', 'longitude']
// Seed rolleri `order` sırasıyla (seed/yonetim-kurulu.json).
const SEED_ROLLERI = ['Yönetim Kurulu Başkanı', 'Başkan Yardımcısı', 'Genel Sekreter', 'Sayman', 'Üye']
// docs/04-sayfalar/02-vakfimiz.md → "Neler yapıyoruz?" tablosu.
const HIZMET_ADRESLERI = [
  '/programlar',
  '/kayit-ve-iletisim?program=kuran#kayit',
  '/medreseler',
  '/kayit-ve-iletisim?program=universite#kayit',
  '/duyurular?kategori=etkinlik',
  '/programlar?donem=donemlik',
]

function anahtarlar(deger: unknown, bulunan = new Set<string>()): Set<string> {
  if (Array.isArray(deger)) deger.forEach((d) => anahtarlar(d, bulunan))
  else if (deger && typeof deger === 'object') {
    for (const [a, d] of Object.entries(deger)) {
      bulunan.add(a)
      anahtarlar(d, bulunan)
    }
  }
  return bulunan
}

async function siraAl(order: number): Promise<{ id: number | string }> {
  const sonuc = await payload.find({ collection: 'board-members', where: { order: { equals: order } }, depth: 0, limit: 1, overrideAccess: true })
  const uye = sonuc.docs[0]
  if (!uye) throw new Error(`order=${order} olan üye yok`)
  return { id: uye.id }
}

async function siraYaz(id: number | string, order: number) {
  await payload.update({
    collection: 'board-members',
    id,
    data: { order, _status: 'published' },
    overrideAccess: true,
    context: { disableRevalidate: true, seed: true },
  })
}

describe('Yönetim Kurulu sorgusu', () => {
  it('seed\'den gelen 5 üye order sırasında döner', async () => {
    const uyeler = await q.yonetimKurulu(TR)
    expect(uyeler).toHaveLength(5)
    expect(uyeler.map((u) => u.order)).toEqual([1, 2, 3, 4, 5])
    expect(uyeler.map((u) => u.role?.text)).toEqual(SEED_ROLLERI)
  })

  it('sıra alanı değişince sıra değişir; test sonunda eski haline döner', async () => {
    const ilk = await siraAl(1)
    try {
      await siraYaz(ilk.id, 6)
      const sonra = await q.yonetimKurulu(TR)
      expect(sonra.map((u) => u.role?.text)).toEqual([...SEED_ROLLERI.slice(1), SEED_ROLLERI[0]])
      expect(sonra.map((u) => u.order)).toEqual([2, 3, 4, 5, 6])
    } finally {
      await siraYaz(ilk.id, 1)
    }
    const geri = await q.yonetimKurulu(TR)
    expect(geri.map((u) => u.role?.text)).toEqual(SEED_ROLLERI)
    expect(geri.map((u) => u.order)).toEqual([1, 2, 3, 4, 5])
  })

  it('fotoğrafsız üyede photo null döner (seed üyelerinin hiçbirinde fotoğraf yok)', async () => {
    const uyeler = await q.yonetimKurulu(TR)
    expect(uyeler.every((u) => u.photo === null)).toBe(true)
  })

  it('çıktıda yalnızca izin listesindeki alanlar vardır', async () => {
    const uyeler = await q.yonetimKurulu(TR)
    for (const u of uyeler) expect(Object.keys(u).sort()).toEqual(['name', 'order', 'photo', 'role'])
  })
})

describe('Vakfımız sayfası sorgusu', () => {
  it('tarihçe, 5 kilometre taşı, 4 ilke ve 6 hizmet dolu gelir', async () => {
    const s = await q.vakfimizSayfasi(TR)
    expect(Array.isArray(s.history?.text)).toBe(true)
    expect(s.history?.text.length).toBeGreaterThan(0)
    expect(s.history?.lang).toBe('tr')
    expect(s.milestones).toHaveLength(5)
    expect(s.principles).toHaveLength(4)
    expect(s.services).toHaveLength(6)
    expect(s.ceviriNotu).toBe(false)
  })

  it('tarihçe gövdesi yer tutucu dışında düz paragraflardan oluşur (ham Lexical ağacı değil)', async () => {
    const s = await q.vakfimizSayfasi(TR)
    for (const blok of s.history?.text ?? []) {
      expect(['paragraf', 'baslik', 'liste']).toContain(blok.tur)
      expect(blok).not.toHaveProperty('type')
      expect(blok).not.toHaveProperty('version')
    }
  })

  it('hizmet adresleri docs/04-sayfalar/02-vakfimiz.md tablosundakiyle aynıdır', async () => {
    const s = await q.vakfimizSayfasi(TR)
    expect(s.services.map((h) => h.href)).toEqual(HIZMET_ADRESLERI)
  })

  it('ilkelerin simgeleri geçerlidir ve ilk beş hizmet ana sayfa için işaretlidir', async () => {
    const s = await q.vakfimizSayfasi(TR)
    expect(s.principles.map((p) => p.icon)).toEqual(['book', 'lamp', 'mosque', 'users'])
    expect(s.services.filter((h) => h.showOnHome)).toHaveLength(5)
    expect(s.services.slice(0, 5).every((h) => h.showOnHome)).toBe(true)
  })

  it('Türkçe olmayan dilde çevirisi tamam olmayan sayfa çeviri notu alır ve Türkçeye düşer', async () => {
    const s = await q.vakfimizSayfasi({ dil: 'en' })
    expect(s.ceviriNotu).toBe(true)
    expect(s.principles).toHaveLength(4)
    expect(s.principles[0]?.title.lang).toBe('tr')
  })

  it('çıktı JSON\'unda location / lat / lng anahtarı yoktur (5 dil)', async () => {
    for (const dil of ['tr', 'en', 'ar', 'ku', 'zza'] as const) {
      const cikti = { sayfa: await q.vakfimizSayfasi({ dil }), kurul: await q.yonetimKurulu({ dil }) }
      const bulunan = anahtarlar(cikti)
      for (const a of YASAK_ANAHTARLAR) expect(bulunan.has(a), `${dil}: ${a}`).toBe(false)
      const json = JSON.stringify(cikti)
      for (const a of ['location', 'lat', 'lng']) expect(json.includes(`"${a}"`), `${dil}: "${a}"`).toBe(false)
    }
  })
})
