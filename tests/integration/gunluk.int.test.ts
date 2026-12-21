import sharp from 'sharp'
import { beforeAll, describe, expect, it } from 'vitest'
import { kullaniciAl, kullaniciIle, payloadAl, type Payload, type TestKullanicisi } from './yardimci'

// Değişiklik günlüğü (docs/12 → "Geri alma"; docs/06 → `audit-logs`).
let payload: Payload
let yonetici: TestKullanicisi
let editor: TestKullanicisi
let sayac = 0

beforeAll(async () => {
  payload = await payloadAl()
  yonetici = await kullaniciAl(payload, 'admin')
  editor = await kullaniciAl(payload, 'editor')
})

type Satir = { id: number; action: string; entity: string; entityType: string; docId?: string; docTitle?: string; locale?: string; changedFields?: string[]; userName?: string; versionId?: string }

async function satirlar(entity: string, docId?: string): Promise<Satir[]> {
  const r = await payload.find({
    collection: 'audit-logs',
    where: { and: [{ entity: { equals: entity } }, ...(docId !== undefined ? [{ docId: { equals: docId } }] : [])] } as never,
    sort: 'createdAt',
    pagination: false,
    depth: 0,
    overrideAccess: true,
  })
  return r.docs as unknown as Satir[]
}

async function duyuru(veri: Record<string, unknown> = {}) {
  sayac++
  return (await payload.create({
    collection: 'announcements',
    data: { title: `Günlük denemesi ${sayac}`, category: 'duyuru', ...veri } as never,
    draft: true,
    locale: 'tr',
    ...kullaniciIle(editor),
  })) as { id: number; slug: string }
}

describe('içerik koleksiyonları', () => {
  it('oluşturma, taslak kaydetme, yayınlama, yayından kaldırma, çöpe atma, geri yükleme ve kalıcı silme sırayla; otomatik kayıt yok', async () => {
    const d = await duyuru()
    const id = String(d.id)
    // otomatik kayıt: satır yok
    await payload.update({ collection: 'announcements', id: d.id, data: { excerpt: 'Otomatik kaydedilen özet' }, draft: true, autosave: true, locale: 'tr', ...kullaniciIle(editor) })
    expect((await satirlar('announcements', id)).map((s) => s.action)).toEqual(['create'])

    // "Taslak kaydet" (autosave değil)
    await payload.update({ collection: 'announcements', id: d.id, data: { excerpt: 'Elle kaydedilen özet' }, draft: true, locale: 'tr', ...kullaniciIle(editor) })
    // yayınla
    await payload.update({ collection: 'announcements', id: d.id, data: { _status: 'published' } as never, locale: 'tr', ...kullaniciIle(editor) })
    // yayındayken başlığı değiştirip yeniden yayınla
    await payload.update({ collection: 'announcements', id: d.id, data: { title: 'Günlük denemesi yeni başlık', _status: 'published' } as never, locale: 'tr', ...kullaniciIle(editor) })
    // yayından kaldır
    await payload.update({ collection: 'announcements', id: d.id, data: { _status: 'draft' } as never, locale: 'tr', ...kullaniciIle(editor) })
    // çöpe at, geri yükle
    await payload.update({ collection: 'announcements', id: d.id, data: { deletedAt: new Date().toISOString() } as never, locale: 'tr', ...kullaniciIle(editor) })
    await payload.update({ collection: 'announcements', id: d.id, data: { deletedAt: null } as never, trash: true, locale: 'tr', ...kullaniciIle(editor) })
    // çöpe at, kalıcı sil
    await payload.update({ collection: 'announcements', id: d.id, data: { deletedAt: new Date().toISOString() } as never, locale: 'tr', ...kullaniciIle(editor) })
    await payload.delete({ collection: 'announcements', id: d.id, trash: true, ...kullaniciIle(yonetici) })

    const liste = await satirlar('announcements', id)
    expect(liste.map((s) => s.action)).toEqual(['create', 'update', 'publish', 'publish', 'unpublish', 'trash', 'restore', 'trash', 'delete'])
    expect(liste.every((s) => s.entityType === 'collection')).toBe(true)
  })

  it('kullanıcı, dil, başlık ve sürüm kimliği yazılır; değişen alanlar yalnızca adlarıyla, yayındaki sürüme göre', async () => {
    const d = await duyuru()
    await payload.update({ collection: 'announcements', id: d.id, data: { excerpt: 'Yayındaki özet', _status: 'published' } as never, locale: 'tr', ...kullaniciIle(editor) })
    await payload.update({ collection: 'announcements', id: d.id, data: { title: 'Günlük denemesi değişti', _status: 'published' } as never, locale: 'tr', ...kullaniciIle(editor) })
    const [olustur, ilkYayin, ikinciYayin] = await satirlar('announcements', String(d.id))
    expect(olustur).toMatchObject({ action: 'create', locale: 'tr' })
    expect(olustur?.userName).toBeTruthy()
    expect(olustur?.changedFields ?? []).toEqual([])
    // Hiç yayınlanmamış kayıtta taban önceki taslaktır: ilk yayında özet (taslakta yoktu) ve yayın tarihi (yayında otomatik yazılır) değişir, başlık değişmez.
    expect(ilkYayin?.changedFields).toEqual(expect.arrayContaining(['excerpt', 'publishedAt']))
    expect(ilkYayin?.changedFields).not.toContain('title')
    // ikinci yayında yalnızca başlık değişti
    expect(ikinciYayin?.changedFields).toEqual(['title'])
    expect(ikinciYayin?.docTitle).toBe('Günlük denemesi değişti')
    // sürüm kimliği gerçek bir sürüme gider
    const surum = await payload.findVersionByID({ collection: 'announcements', id: ikinciYayin!.versionId!, depth: 0, overrideAccess: true })
    expect((surum as { version: { title?: string } }).version.title).toBe('Günlük denemesi değişti')
    // değer kopyalanmaz: değişen alanlar dizisi yalnızca ad içerir
    expect(JSON.stringify(ikinciYayin?.changedFields)).not.toContain('Günlük denemesi değişti')
  })

  it('başka dildeki taslak o dilin kaydı olarak yazılır', async () => {
    const d = await duyuru()
    await payload.update({ collection: 'announcements', id: d.id, data: { title: 'English title' }, draft: true, locale: 'en', ...kullaniciIle(editor) })
    const liste = await satirlar('announcements', String(d.id))
    expect(liste.at(-1)).toMatchObject({ action: 'update', locale: 'en', changedFields: ['title'] })
  })

  it('sürüm geri yükleme ayrı eylem olarak yazılır', async () => {
    const d = await duyuru()
    await payload.update({ collection: 'announcements', id: d.id, data: { title: 'Geri alma birinci', _status: 'published' } as never, locale: 'tr', ...kullaniciIle(editor) })
    const birinci = (await payload.findVersions({ collection: 'announcements', where: { parent: { equals: d.id } }, sort: 'createdAt', depth: 0, overrideAccess: true })).docs.find(
      (s) => (s as { version: { _status?: string } }).version._status === 'published',
    ) as unknown as { id: string }
    await payload.update({ collection: 'announcements', id: d.id, data: { title: 'Geri alma ikinci', _status: 'published' } as never, locale: 'tr', ...kullaniciIle(editor) })
    const { POST } = await import('@/app/(payload)/api/[...slug]/route')
    const { token } = await payload.login({ collection: 'users', data: { email: editor.email, password: 'Deneme-12345' } })
    const yanit = await POST(new Request(`http://localhost:3000/api/announcements/versions/${birinci.id}?draft=true`, { method: 'POST', headers: { Authorization: `JWT ${token}` } }), {
      params: Promise.resolve({ slug: ['announcements', 'versions', birinci.id] }),
    })
    expect(yanit.status).toBe(200)
    const liste = await satirlar('announcements', String(d.id))
    expect(liste.at(-1)?.action).toBe('restoreVersion')
  })

  it('seed, iş ve devre dışı bağlamlar günlük yazmaz', async () => {
    const once = (await payload.count({ collection: 'audit-logs', overrideAccess: true })).totalDocs
    await payload.create({ collection: 'announcements', data: { title: 'Günlüksüz seed duyurusu', category: 'duyuru', _status: 'published' } as never, locale: 'tr', context: { seed: true, disableRevalidate: true }, overrideAccess: true })
    await payload.create({ collection: 'announcements', data: { title: 'Günlüksüz iş duyurusu', category: 'duyuru', _status: 'published' } as never, locale: 'tr', context: { fromJob: true, disableRevalidate: true }, overrideAccess: true })
    expect((await payload.count({ collection: 'audit-logs', overrideAccess: true })).totalDocs).toBe(once)
  })
})

describe('tekil kayıtlar ve medya', () => {
  it('tekil kayıt yayını entityType global olarak yazılır', async () => {
    await payload.updateGlobal({ slug: 'site-settings', data: { educationTerm: '2026–2027', _status: 'published' } as never, locale: 'tr', ...kullaniciIle(editor) })
    const son = (await satirlar('site-settings')).at(-1)
    expect(son).toMatchObject({ action: 'publish', entityType: 'global' })
    expect(son?.userName).toBeTruthy()
    expect(son?.versionId).toBeTruthy()
  })

  it('görsel yükleme, alt metin değişikliği ve çöpe atma yazılır', async () => {
    const veri = await sharp({ create: { width: 900, height: 600, channels: 3, background: { r: 1, g: 2, b: 3 } } }).jpeg().toBuffer()
    sayac++
    const m = (await payload.create({
      collection: 'media',
      data: { alt: 'İlk alt metin', rulesConfirmed: true },
      file: { data: veri, mimetype: 'image/jpeg', name: `gunluk-medya-${sayac}.jpg`, size: veri.length },
      ...kullaniciIle(editor),
    })) as { id: number }
    await payload.update({ collection: 'media', id: m.id, data: { alt: 'Yeni alt metin' }, ...kullaniciIle(editor) })
    await payload.update({ collection: 'media', id: m.id, data: { deletedAt: new Date().toISOString() } as never, ...kullaniciIle(editor) })
    const liste = await satirlar('media', String(m.id))
    expect(liste.map((s) => s.action)).toEqual(['create', 'update', 'trash'])
    expect(liste[1]?.changedFields).toEqual(['alt'])
  })
})

describe('erişim', () => {
  it('yönetici ve editör okur; kimse REST ile yazamaz veya silemez', async () => {
    const { POST, GET, DELETE } = await import('@/app/(payload)/api/[...slug]/route')
    const jeton = async (k: TestKullanicisi) => (await payload.login({ collection: 'users', data: { email: k.email, password: 'Deneme-12345' } })).token
    for (const k of [editor, yonetici]) {
      const t = await jeton(k)
      expect((await GET(new Request('http://localhost:3000/api/audit-logs?limit=1', { headers: { Authorization: `JWT ${t}` } }), { params: Promise.resolve({ slug: ['audit-logs'] }) })).status).toBe(200)
      expect(
        (await POST(new Request('http://localhost:3000/api/audit-logs', { method: 'POST', headers: { Authorization: `JWT ${t}`, 'Content-Type': 'application/json' }, body: JSON.stringify({ action: 'create', entity: 'x' }) }), { params: Promise.resolve({ slug: ['audit-logs'] }) })).status,
      ).toBe(403)
      const tum = await payload.find({ collection: 'audit-logs', limit: 1, depth: 0, overrideAccess: true })
      const id = String((tum.docs[0] as { id: number }).id)
      expect((await DELETE(new Request(`http://localhost:3000/api/audit-logs/${id}`, { method: 'DELETE', headers: { Authorization: `JWT ${t}` } }), { params: Promise.resolve({ slug: ['audit-logs', id] }) })).status).toBe(403)
    }
    // ziyaretçi okuyamaz
    expect((await GET(new Request('http://localhost:3000/api/audit-logs'), { params: Promise.resolve({ slug: ['audit-logs'] }) })).status).toBe(403)
  })
})
