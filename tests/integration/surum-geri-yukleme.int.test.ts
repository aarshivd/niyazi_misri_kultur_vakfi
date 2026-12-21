import { beforeAll, describe, expect, it } from 'vitest'
import { kullaniciAl, kullaniciIle, payloadAl, type Payload, type TestKullanicisi } from './yardimci'

// Sürüm geri yükleme (docs/12 → "Sürümler"): taslak sürümün ve tekil kaydın düz "Geri yükle"si kaydı yayından kaldırmaz; ana satır ezilmez, sonuç yeni bir taslaktır.
let payload: Payload
let yonetici: TestKullanicisi
let editor: TestKullanicisi
let cevirmen: TestKullanicisi

beforeAll(async () => {
  payload = await payloadAl()
  yonetici = await kullaniciAl(payload, 'admin')
  editor = await kullaniciAl(payload, 'editor')
  cevirmen = await kullaniciAl(payload, 'translator', ['en', 'ar'])
})

async function restPost(yol: string, kullanici: TestKullanicisi, sorgu = ''): Promise<Response> {
  const { POST } = await import('@/app/(payload)/api/[...slug]/route')
  const { token } = await payload.login({ collection: 'users', data: { email: kullanici.email, password: 'Deneme-12345' } })
  return POST(new Request(`http://localhost:3000/api/${yol}${sorgu}`, { method: 'POST', headers: { Authorization: `JWT ${token}`, 'Content-Type': 'application/json' } }), {
    params: Promise.resolve({ slug: yol.split('/') }),
  })
}

const yayindaki = (id: number) => payload.findByID({ collection: 'announcements', id, draft: false, depth: 0, locale: 'tr', overrideAccess: true }) as unknown as Promise<{ title: string; _status: string }>
const taslagi = (id: number) => payload.findByID({ collection: 'announcements', id, draft: true, depth: 0, locale: 'tr', overrideAccess: true }) as unknown as Promise<{ title: string; _status: string }>
const surumler = async (id: number) =>
  (await payload.findVersions({ collection: 'announcements', where: { parent: { equals: id } }, sort: 'createdAt', depth: 0, locale: 'tr', overrideAccess: true })).docs as unknown as { id: string; version: { _status?: string; title?: string } }[]

describe('koleksiyon', () => {
  it('taslak sürümün düz geri yüklemesi taslak olarak geri yükler: kayıt yayından kalkmaz, yayındaki hâl değişmez', async () => {
    const d = (await payload.create({ collection: 'announcements', data: { title: 'Geri yükleme yayında', category: 'duyuru', _status: 'published' } as never, locale: 'tr', ...kullaniciIle(editor) })) as { id: number }
    await payload.update({ collection: 'announcements', id: d.id, data: { title: 'Geri yükleme eski taslak', _status: 'draft' } as never, draft: true, locale: 'tr', ...kullaniciIle(editor) })
    const eskiTaslak = (await surumler(d.id)).find((s) => s.version._status === 'draft' && s.version.title === 'Geri yükleme eski taslak')
    expect(eskiTaslak).toBeDefined()
    await payload.update({ collection: 'announcements', id: d.id, data: { title: 'Geri yükleme yeni taslak', _status: 'draft' } as never, draft: true, locale: 'tr', ...kullaniciIle(editor) })

    // Düz istek (draft=false): taslak sürüm olduğu için taslak olarak geri yüklenir.
    const y = await restPost(`announcements/versions/${eskiTaslak!.id}`, editor, '?draft=false')
    expect(y.status).toBe(200)
    expect(((await y.json()) as { message: string }).message).toMatch(/taslak olarak geri yüklendi/)
    expect((await yayindaki(d.id))._status).toBe('published')
    expect((await yayindaki(d.id)).title).toBe('Geri yükleme yayında')
    expect((await taslagi(d.id)).title).toBe('Geri yükleme eski taslak')
  })

  it('yayımlanmış sürümün düz geri yüklemesi reddedilir (400); çevirmen yükleyemez (403)', async () => {
    const d = (await payload.create({ collection: 'announcements', data: { title: 'Geri yükleme yayın bir', category: 'duyuru', _status: 'published' } as never, locale: 'tr', ...kullaniciIle(editor) })) as { id: number }
    await payload.update({ collection: 'announcements', id: d.id, data: { title: 'Geri yükleme yayın iki', _status: 'published' } as never, locale: 'tr', ...kullaniciIle(editor) })
    const yayinSurumu = (await surumler(d.id)).find((s) => s.version._status === 'published' && s.version.title === 'Geri yükleme yayın bir')
    expect(yayinSurumu).toBeDefined()
    expect((await restPost(`announcements/versions/${yayinSurumu!.id}`, editor, '?draft=false')).status).toBe(400)
    expect((await restPost(`announcements/versions/${yayinSurumu!.id}`, cevirmen, '?draft=true')).status).toBe(403)
    expect((await restPost(`announcements/versions/${yayinSurumu!.id}`, editor, '?draft=true')).status).toBe(200)
    expect((await yayindaki(d.id)).title).toBe('Geri yükleme yayın iki')
    expect((await taslagi(d.id)).title).toBe('Geri yükleme yayın bir')
  })
})

describe('geçersiz istekler', () => {
  it('çöpteki kaydın sürümü geri yüklenemez; olmayan ve geçersiz sürüm kimliği reddedilir', async () => {
    const d = (await payload.create({ collection: 'announcements', data: { title: 'Geri yükleme çöpte', category: 'duyuru', _status: 'published' } as never, locale: 'tr', ...kullaniciIle(editor) })) as { id: number }
    await payload.update({ collection: 'announcements', id: d.id, data: { title: 'Geri yükleme çöpte iki', _status: 'published' } as never, locale: 'tr', ...kullaniciIle(editor) })
    const surum = (await surumler(d.id)).find((s) => s.version._status === 'published')!
    await payload.update({ collection: 'announcements', id: d.id, data: { deletedAt: new Date().toISOString() } as never, ...kullaniciIle(editor) })
    expect((await restPost(`announcements/versions/${surum.id}`, editor, '?draft=true')).status).toBe(400)
    expect((await restPost('announcements/versions/99999999', editor, '?draft=true')).status).toBe(404)
    expect((await restPost('announcements/versions/..%2Fx', editor, '?draft=true')).status).toBe(400)
  })
})

describe('tekil kayıt', () => {
  async function yaz(metin: string, yayinla: boolean) {
    await payload.updateGlobal({
      slug: 'site-settings',
      data: { topStrip: { active: true, text: metin, linkText: 'Oku', link: '/duyurular' }, _status: yayinla ? 'published' : 'draft' } as never,
      draft: !yayinla,
      locale: 'tr',
      context: { seed: true, disableRevalidate: true },
      overrideAccess: true,
    })
  }
  const oku = (draft: boolean) => payload.findGlobal({ slug: 'site-settings', draft, depth: 0, locale: 'tr', overrideAccess: true }) as unknown as Promise<{ _status?: string; topStrip?: { text?: string } }>

  it('düz geri yükleme ana satırı ezmez: yayındaki hâl ve yayın durumu aynı kalır, sürüm yeni taslak olur', async () => {
    await yaz('Şerit bir', true)
    const surum = (await payload.findGlobalVersions({ slug: 'site-settings', sort: '-createdAt', limit: 1, depth: 0, locale: 'tr', overrideAccess: true })).docs[0] as unknown as { id: string }
    await yaz('Şerit iki', true)
    const sayi = (await payload.countGlobalVersions({ global: 'site-settings', overrideAccess: true })).totalDocs

    const y = await restPost(`globals/site-settings/versions/${surum.id}`, yonetici)
    expect(y.status).toBe(200)
    expect(((await y.json()) as { message: string }).message).toMatch(/taslak olarak geri yüklendi/)
    const yayinda = await oku(false)
    expect(yayinda._status).toBe('published')
    expect(yayinda.topStrip?.text).toBe('Şerit iki')
    expect((await oku(true)).topStrip?.text).toBe('Şerit bir')
    expect((await payload.countGlobalVersions({ global: 'site-settings', overrideAccess: true })).totalDocs).toBe(sayi + 1)
  })

  it('çok dilli içerik de geri gelir: sürümdeki İngilizce metin taslakta korunur', async () => {
    await payload.updateGlobal({ slug: 'site-settings', data: { topStrip: { active: true, text: 'Strip English one', linkText: 'Read', link: '/duyurular' }, _status: 'published' } as never, draft: false, locale: 'en', context: { seed: true, disableRevalidate: true }, overrideAccess: true })
    const surum = (await payload.findGlobalVersions({ slug: 'site-settings', sort: '-createdAt', limit: 1, depth: 0, overrideAccess: true })).docs[0] as unknown as { id: string }
    await payload.updateGlobal({ slug: 'site-settings', data: { topStrip: { active: true, text: 'Strip English two', linkText: 'Read', link: '/duyurular' }, _status: 'published' } as never, locale: 'en', context: { seed: true, disableRevalidate: true }, overrideAccess: true })
    expect((await restPost(`globals/site-settings/versions/${surum.id}`, yonetici)).status).toBe(200)
    const taslak = (await payload.findGlobal({ slug: 'site-settings', draft: true, depth: 0, locale: 'en', fallbackLocale: false, overrideAccess: true })) as unknown as { topStrip?: { text?: string } }
    expect(taslak.topStrip?.text).toBe('Strip English one')
    const yayinda = (await payload.findGlobal({ slug: 'site-settings', draft: false, depth: 0, locale: 'en', fallbackLocale: false, overrideAccess: true })) as unknown as { topStrip?: { text?: string }; _status?: string }
    expect(yayinda.topStrip?.text).toBe('Strip English two')
    expect(yayinda._status).toBe('published')
  })

  it('çevirmen geri yükleyemez; yalnızca yöneticinin yazdığı tekil kaydı editör geri yükleyemez', async () => {
    const surum = (await payload.findGlobalVersions({ slug: 'appearance', sort: '-createdAt', limit: 1, depth: 0, overrideAccess: true })).docs[0] as unknown as { id: string } | undefined
    expect(surum).toBeDefined()
    expect((await restPost(`globals/appearance/versions/${surum!.id}`, cevirmen)).status).toBe(403)
    expect((await restPost(`globals/appearance/versions/${surum!.id}`, editor)).status).toBe(403)
    expect((await restPost(`globals/site-settings/versions/99999999`, yonetici)).status).toBe(404)
  })
})
