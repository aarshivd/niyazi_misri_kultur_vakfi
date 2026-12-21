import { readFileSync } from 'node:fs'
import { beforeAll, describe, expect, it } from 'vitest'
import { kullaniciAl, kullaniciIle, payloadAl, type Payload, type TestKullanicisi } from './yardimci'

let payload: Payload
let yonetici: TestKullanicisi
let editor: TestKullanicisi
let cevirmen: TestKullanicisi
let sayac = 0

beforeAll(async () => {
  payload = await payloadAl()
  yonetici = await kullaniciAl(payload, 'admin')
  editor = await kullaniciAl(payload, 'editor')
  cevirmen = await kullaniciAl(payload, 'translator', ['en', 'ar'])
})

// Panelin yaptığı gibi REST (JWT) isteği.
async function restGet(yol: string, kullanici: TestKullanicisi | null): Promise<Response> {
  const { GET } = await import('@/app/(payload)/api/[...slug]/route')
  const baslik: Record<string, string> = {}
  if (kullanici) {
    const { token } = await payload.login({ collection: 'users', data: { email: kullanici.email, password: 'Deneme-12345' } })
    baslik.Authorization = `JWT ${token}`
  }
  return GET(new Request(`http://localhost:3000/api/${yol}`, { headers: baslik }), { params: Promise.resolve({ slug: yol.split('?')[0]!.split('/') }) })
}

async function duyuru(veri: Record<string, unknown> = {}, yayinla = false) {
  sayac++
  return (await payload.create({
    collection: 'announcements',
    data: { title: `Uç nokta denemesi ${sayac}`, category: 'duyuru', ...(yayinla ? { _status: 'published' } : {}), ...veri } as never,
    draft: !yayinla,
    locale: 'tr',
    ...kullaniciIle(editor),
  })) as { id: number; slug: string }
}

describe('GET /api/panel/yayin-ozeti', () => {
  it('girişsiz 401, çevirmen 403, geçersiz hedef 400, olmayan kayıt 404', async () => {
    const d = await duyuru()
    expect((await restGet(`panel/yayin-ozeti?koleksiyon=announcements&id=${d.id}`, null)).status).toBe(401)
    expect((await restGet(`panel/yayin-ozeti?koleksiyon=announcements&id=${d.id}`, cevirmen)).status).toBe(403)
    expect((await restGet('panel/yayin-ozeti', editor)).status).toBe(400)
    expect((await restGet('panel/yayin-ozeti?koleksiyon=users&id=1', editor)).status).toBe(400)
    expect((await restGet('panel/yayin-ozeti?koleksiyon=announcements', editor)).status).toBe(400)
    expect((await restGet('panel/yayin-ozeti?koleksiyon=announcements&id=../x', editor)).status).toBe(400)
    expect((await restGet('panel/yayin-ozeti?global=payload-preferences', editor)).status).toBe(400)
    expect((await restGet('panel/yayin-ozeti?koleksiyon=announcements&id=99999999', editor)).status).toBe(404)
    const yanit = await restGet(`panel/yayin-ozeti?koleksiyon=announcements&id=${d.id}`, yonetici)
    expect(yanit.status).toBe(200)
    expect(yanit.headers.get('cache-control')).toBe('no-store')
  })

  it('beş dilin bulgularını dil dil verir; başka dildeki engel o dilde görünür', async () => {
    const d = await duyuru()
    await payload.update({ collection: 'announcements', id: d.id, data: { excerpt: 'Open to everyone' }, draft: true, locale: 'en', ...kullaniciIle(cevirmen) })
    const ozet = await (await restGet(`panel/yayin-ozeti?koleksiyon=announcements&id=${d.id}`, editor)).json()
    expect(ozet.diller.map((x: { dil: string }) => x.dil)).toEqual(['tr', 'en', 'ar', 'ku', 'zza'])
    const en = ozet.diller.find((x: { dil: string }) => x.dil === 'en')
    expect(en.engel).toBe(1)
    expect(en.ad).toBe('English')
    expect(en.bulgular[0].mesaj).toMatch(/open to everyone/)
    expect(ozet.diller.find((x: { dil: string }) => x.dil === 'tr').engel).toBe(0)
    // yayınlanmamış kayıtta yayın yok; ilk yayında bütün değeri olan diller "bekleyen"
    expect(ozet.yayinda).toBe(false)
    expect(ozet.bekleyen).toEqual(expect.arrayContaining(['tr', 'en']))
  })

  it('yayındaki kayıtta yalnızca değişen dil bekleyendir; etkilenen adresler yenileme tablosuyla aynıdır', async () => {
    const d = await duyuru({}, true)
    await payload.update({ collection: 'announcements', id: d.id, data: { excerpt: 'Short English summary' }, draft: true, locale: 'en', ...kullaniciIle(cevirmen) })
    const ozet = await (await restGet(`panel/yayin-ozeti?koleksiyon=announcements&id=${d.id}`, editor)).json()
    expect(ozet.yayinda).toBe(true)
    expect(ozet.bekleyen).toEqual(['en'])
    expect(ozet.etki.tum).toBe(false)
    expect(ozet.etki.yollar).toEqual(expect.arrayContaining(['/', '/duyurular', `/duyurular/${d.slug}`]))
    expect(ozet.bununSayfasi).toContain(d.slug)
  })

  it('tekil kayıt: etki bütün sayfalar', async () => {
    const ozet = await (await restGet('panel/yayin-ozeti?global=site-settings', editor)).json()
    expect(ozet.etki).toEqual({ yollar: [], tum: true })
    expect(ozet.diller).toHaveLength(5)
  })

  it('medrese özetinde konum, koordinat anahtarı veya seed koordinatı yoktur', async () => {
    const medrese = (await payload.find({ collection: 'madrasas', limit: 1, depth: 0, overrideAccess: true })).docs[0] as { id: number }
    const yanit = await restGet(`panel/yayin-ozeti?koleksiyon=madrasas&id=${medrese.id}`, editor)
    expect(yanit.status).toBe(200)
    const metin = await yanit.text()
    expect(metin).not.toMatch(/"(location|lat|lng|coordinates)"/)
    const kayitlar = (JSON.parse(readFileSync('seed/medreseler.json', 'utf8')) as { kayitlar: { location?: { lat: number; lng: number } }[] }).kayitlar
    for (const k of kayitlar) {
      if (!k.location) continue
      for (const n of [k.location.lat, k.location.lng]) for (const o of [5, 4, 3]) expect(metin).not.toContain(n.toFixed(o))
    }
  })
})

describe('GET /api/panel/kullanim', () => {
  it('girişsiz 401, çevirmen 403, geçersiz hedef 400', async () => {
    const m = (await payload.find({ collection: 'madrasas', where: { slug: { equals: 'merkez' } }, limit: 1, depth: 0, overrideAccess: true })).docs[0] as { id: number }
    expect((await restGet(`panel/kullanim?koleksiyon=madrasas&id=${m.id}`, null)).status).toBe(401)
    expect((await restGet(`panel/kullanim?koleksiyon=madrasas&id=${m.id}`, cevirmen)).status).toBe(403)
    expect((await restGet('panel/kullanim?koleksiyon=users&id=1', editor)).status).toBe(400)
    expect((await restGet('panel/kullanim?koleksiyon=madrasas', editor)).status).toBe(400)
    expect((await restGet('panel/kullanim?koleksiyon=madrasas&id=99999999', editor)).status).toBe(404)
  })

  it('medresenin derslerini adlarıyla ve panel adresleriyle verir; konum yok', async () => {
    const m = (await payload.find({ collection: 'madrasas', where: { slug: { equals: 'merkez' } }, limit: 1, depth: 0, overrideAccess: true })).docs[0] as { id: number }
    const yanit = await restGet(`panel/kullanim?koleksiyon=madrasas&id=${m.id}`, editor)
    expect(yanit.status).toBe(200)
    const metin = await yanit.text()
    const govde = JSON.parse(metin) as { gorunur: boolean; kullanimlar: { tur_etiketi: string; baslik: string; adres: string }[] }
    expect(govde.gorunur).toBe(true)
    expect(govde.kullanimlar.length).toBeGreaterThan(0)
    expect(govde.kullanimlar.some((k) => k.tur_etiketi === 'Ders' && /^\/admin\/collections\/lessons\/\d+$/.test(k.adres))).toBe(true)
    expect(metin).not.toMatch(/"(location|lat|lng|coordinates)"/)
  })

  it('medya sorulabilir', async () => {
    const medya = (await payload.find({ collection: 'media', limit: 1, depth: 0, overrideAccess: true })).docs[0] as { id: number }
    const yanit = await restGet(`panel/kullanim?koleksiyon=media&id=${medya.id}`, editor)
    expect(yanit.status).toBe(200)
    expect((await yanit.json()).gorunur).toBe(true)
  })
})
