import { existsSync } from 'node:fs'
import path from 'node:path'
import sharp from 'sharp'
import { beforeAll, describe, expect, it } from 'vitest'
import { kullaniciAl, kullaniciIle, payloadAl, type Payload, type TestKullanicisi } from './yardimci'

// Acil kaldır (docs/12 → "Görsel kuralları"): medya satırı silinir, kullanan kayıtlar yeniden yazılmaz; bekleyen taslaklar korunur.
let payload: Payload
let yonetici: TestKullanicisi
let editor: TestKullanicisi
let sayac = 0
const SEED = { seed: true, disableRevalidate: true }

beforeAll(async () => {
  payload = await payloadAl()
  yonetici = await kullaniciAl(payload, 'admin')
  editor = await kullaniciAl(payload, 'editor')
})

async function jwt(kullanici: TestKullanicisi): Promise<string> {
  return (await payload.login({ collection: 'users', data: { email: kullanici.email, password: 'Deneme-12345' } })).token as string
}

async function istek(yontem: 'GET' | 'POST', yol: string, kullanici: TestKullanicisi | null, govde?: unknown): Promise<Response> {
  const rota = await import('@/app/(payload)/api/[...slug]/route')
  const baslik: Record<string, string> = { ...(govde ? { 'Content-Type': 'application/json' } : {}) }
  if (kullanici) baslik.Authorization = `JWT ${await jwt(kullanici)}`
  const r = new Request(`http://localhost:3000/api/${yol}`, { method: yontem, headers: baslik, body: govde ? JSON.stringify(govde) : undefined })
  const baglam = { params: Promise.resolve({ slug: yol.split('?')[0]!.split('/') }) }
  return yontem === 'GET' ? rota.GET(r, baglam) : rota.POST(r, baglam)
}
const acilKaldir = (id: number | string, kullanici: TestKullanicisi | null) => istek('POST', 'panel/acil-kaldir', kullanici, { id })

async function gorsel(): Promise<{ id: number; filename: string }> {
  sayac++
  const veri = await sharp({ create: { width: 1300, height: 900, channels: 3, background: { r: 90 + sayac, g: 60, b: 120 } } }).jpeg().toBuffer()
  return (await payload.create({
    collection: 'media',
    data: { alt: 'Acil kaldır denemesi', rulesConfirmed: true },
    file: { data: veri, mimetype: 'image/jpeg', name: `acil-${sayac}.jpg`, size: veri.length },
    ...kullaniciIle(editor),
  })) as { id: number; filename: string }
}

async function duyuru(veri: Record<string, unknown>, yayinla: boolean) {
  sayac++
  return (await payload.create({
    collection: 'announcements',
    data: { title: `Acil kaldır duyurusu ${sayac}`, category: 'duyuru', ...(yayinla ? { _status: 'published' } : {}), ...veri } as never,
    draft: !yayinla,
    locale: 'tr',
    context: SEED,
    overrideAccess: true,
  })) as { id: number }
}

const surumSayisi = async (id: number) => (await payload.countVersions({ collection: 'announcements', where: { parent: { equals: id } }, overrideAccess: true })).totalDocs

describe('POST /api/panel/acil-kaldir · yetki', () => {
  it('girişsiz 401, editör 403, geçersiz kimlik 400, olmayan görsel 404', async () => {
    const g = await gorsel()
    expect((await acilKaldir(g.id, null)).status).toBe(401)
    expect((await acilKaldir(g.id, editor)).status).toBe(403)
    expect((await acilKaldir('../x', yonetici)).status).toBe(400)
    expect((await acilKaldir(99999999, yonetici)).status).toBe(404)
    // yetkisiz istek görseli silmedi
    expect(await payload.findByID({ collection: 'media', id: g.id, depth: 0, overrideAccess: true })).toBeTruthy()
  })

  it('paket görseli acil kaldırılamaz', async () => {
    const paket = (await payload.find({ collection: 'media', where: { packageDefault: { equals: true } }, limit: 1, depth: 0, overrideAccess: true })).docs[0] as { id: number } | undefined
    expect(paket).toBeTruthy()
    const y = await acilKaldir(paket!.id, yonetici)
    expect(y.status).toBe(400)
    expect(await payload.findByID({ collection: 'media', id: paket!.id, depth: 0, overrideAccess: true })).toBeTruthy()
  })
})

describe('acil kaldır · akış', () => {
  it('kullanım listesi bekleyen taslağı da gösterir (yalnızca yöneticiye)', async () => {
    const g = await gorsel()
    const yayinda = await duyuru({ coverImage: g.id }, true)
    const yalnizTaslak = await duyuru({ coverImage: g.id }, false)
    const y = await istek('GET', `panel/kullanim?koleksiyon=media&id=${g.id}&tum=1`, yonetici)
    const govde = (await y.json()) as { kullanimlar: { baslik: string; durum?: string }[] }
    expect(govde.kullanimlar.map((k) => k.durum).sort()).toEqual(['taslak', 'yayinda'])
    // editör tum=1 isteyince yayındaki kullanımları görür, taslakları değil
    const e = (await (await istek('GET', `panel/kullanim?koleksiyon=media&id=${g.id}&tum=1`, editor)).json()) as { kullanimlar: { durum?: string }[] }
    expect(e.kullanimlar).toHaveLength(1)
    expect(e.kullanimlar[0]?.durum).toBeUndefined()
    await payload.delete({ collection: 'announcements', id: yalnizTaslak.id, trash: true, context: SEED, overrideAccess: true })
    await payload.delete({ collection: 'announcements', id: yayinda.id, trash: true, context: SEED, overrideAccess: true })
    await acilKaldir(g.id, yonetici)
  })

  it('görseli siler, kullanan kayıtlardan çıkarır; bekleyen taslağın durumu ve sürüm sayısı değişmez', async () => {
    const g = await gorsel()
    const yol = path.join(payload.collections.media!.config.upload.staticDir ?? '', g.filename)
    const a = await duyuru({ coverImage: g.id }, true)
    // Bekleyen Türkçe + İngilizce taslak (yayına girmemiş).
    await payload.update({ collection: 'announcements', id: a.id, data: { title: 'Bekleyen taslak başlığı' }, draft: true, locale: 'tr', ...kullaniciIle(editor) })
    await payload.update({ collection: 'announcements', id: a.id, data: { title: 'Pending draft title' }, draft: true, locale: 'en', ...kullaniciIle(editor) })
    const b = await duyuru({ coverImage: g.id }, false)
    const once = await surumSayisi(a.id)
    const yayindaki = (await payload.findByID({ collection: 'announcements', id: a.id, draft: false, depth: 0, locale: 'tr', overrideAccess: true })) as { title: string }

    const y = await acilKaldir(g.id, yonetici)
    expect(y.status).toBe(200)
    const sonuc = (await y.json()) as { kullanan: number; kalanDosyalar: string[]; cloudflare: string; durumYenilenemeyen: string[] }
    expect(sonuc.kullanan).toBe(2)
    expect(sonuc.kalanDosyalar).toEqual([])
    expect(sonuc.durumYenilenemeyen).toEqual([])
    expect(sonuc.cloudflare).toBe('yapilandirilmadi')

    // Medya satırı ve dosya gitti.
    await expect(payload.findByID({ collection: 'media', id: g.id, depth: 0, trash: true, overrideAccess: true })).rejects.toThrow()
    expect(existsSync(yol)).toBe(false)

    // Yayındaki sürüm görselsiz ve değişmemiş; bekleyen taslak korunmuş, yayına girmemiş.
    const yayinSonrasi = (await payload.findByID({ collection: 'announcements', id: a.id, draft: false, depth: 0, locale: 'tr', overrideAccess: true })) as { title: string; coverImage?: unknown; _status: string }
    expect(yayinSonrasi.coverImage ?? null).toBeNull()
    expect(yayinSonrasi.title).toBe(yayindaki.title)
    expect(yayinSonrasi._status).toBe('published')
    const taslak = (await payload.findByID({ collection: 'announcements', id: a.id, draft: true, depth: 0, locale: 'all', fallbackLocale: false, overrideAccess: true })) as unknown as { title: Record<string, string>; coverImage?: unknown }
    expect(taslak.title.tr).toBe('Bekleyen taslak başlığı')
    expect(taslak.title.en).toBe('Pending draft title')
    expect(taslak.coverImage ?? null).toBeNull()
    expect(await surumSayisi(a.id)).toBe(once)

    // Hiç yayınlanmamış taslak da görselsiz ve hâlâ taslak.
    const bSonrasi = (await payload.findByID({ collection: 'announcements', id: b.id, draft: true, depth: 0, overrideAccess: true })) as { coverImage?: unknown; _status: string }
    expect(bSonrasi.coverImage ?? null).toBeNull()
    expect(bSonrasi._status).toBe('draft')

    // Günlük satırı.
    const satirlar = await payload.find({ collection: 'audit-logs', where: { and: [{ action: { equals: 'emergencyRemove' } }, { docId: { equals: String(g.id) } }] } as never, depth: 0, overrideAccess: true })
    expect(satirlar.totalDocs).toBe(1)
    expect((satirlar.docs[0] as { userName?: string }).userName).toBeTruthy()
  })

  it('görsel hiçbir yerde kullanılmıyorsa da kaldırılır', async () => {
    const g = await gorsel()
    const y = await acilKaldir(g.id, yonetici)
    expect(y.status).toBe(200)
    expect(((await y.json()) as { kullanan: number }).kullanan).toBe(0)
    await expect(payload.findByID({ collection: 'media', id: g.id, depth: 0, trash: true, overrideAccess: true })).rejects.toThrow()
  })

  it('zorunlu ve çoklu görsel alanı: medrese fotoğraflarından çıkar, yayında kalır, kayıt bozulmaz', async () => {
    const g1 = await gorsel()
    const g2 = await gorsel()
    const g3 = await gorsel()
    sayac++
    const olustur = (adi: string, fotograflar: number[]) =>
      payload.create({
        collection: 'madrasas',
        data: { name: adi, district: 'battalgazi', neighborhood: 'Deneme', photos: fotograflar, _status: 'published' } as never,
        locale: 'tr',
        context: SEED,
        overrideAccess: true,
      }) as Promise<{ id: number }>
    const iki = await olustur(`Acil iki fotoğraflı ${sayac}`, [g1.id, g2.id])
    const tek = await olustur(`Acil tek fotoğraflı ${sayac}`, [g3.id])
    const oku = (id: number) => payload.findByID({ collection: 'madrasas', id, draft: false, depth: 0, locale: 'tr', overrideAccess: true }) as unknown as Promise<{ photos?: unknown[]; _status: string; reviewStatus?: string }>

    expect((await acilKaldir(g1.id, yonetici)).status).toBe(200)
    const a = await oku(iki.id)
    expect(a.photos).toHaveLength(1)
    expect(a._status).toBe('published')

    // Tek fotoğrafı kalmayan zorunlu alan: kayıt yayında kalır (yeniden yazım yok), alan boşalır, durum artık temiz değildir.
    expect((await acilKaldir(g3.id, yonetici)).status).toBe(200)
    const b = await oku(tek.id)
    expect(b.photos ?? []).toHaveLength(0)
    expect(b._status).toBe('published')
    // `eksik-gorsel` bulgusunu görev 19'un Site durumu üretir; burada yalnızca durum alanının yazılabilir kaldığı doğrulanır.
    expect(['temiz', 'uyari', 'engel']).toContain(b.reviewStatus)

    await acilKaldir(g2.id, yonetici)
    // Fikstürleri kaldır: sonraki test dosyaları yayındaki medrese sayısını sayar.
    for (const m of [iki, tek]) await payload.delete({ collection: 'madrasas', id: m.id, trash: true, context: SEED, overrideAccess: true })
  })

  it('veritabanı: medyaya giden her yabancı anahtar SET NULL veya CASCADE (gerçek şema)', async () => {
    const pool = (payload.db as unknown as { pool: { query: (q: string) => Promise<{ rows: { tablo: string; tur: string }[] }> } }).pool
    const r = await pool.query(`SELECT conrelid::regclass::text AS tablo, confdeltype AS tur FROM pg_constraint WHERE contype = 'f' AND confrelid = 'media'::regclass`)
    expect(r.rows.length).toBeGreaterThan(10)
    for (const satir of r.rows) expect(['n', 'c'], satir.tablo).toContain(satir.tur)
  })
})
