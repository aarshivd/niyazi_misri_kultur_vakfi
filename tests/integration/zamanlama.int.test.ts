import { beforeAll, describe, expect, it } from 'vitest'
import { kullaniciAl, kullaniciIle, payloadAl, type Payload, type TestKullanicisi } from './yardimci'

// Zamanlanmış yayın denetimi (docs/12 → "Zamanlanmış yayın"): iş kuyruğu kancası engelli kaydı, yetkisiz kullanıcıyı ve kullanılan kaydın kaldırılmasını reddeder.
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

const GELECEK = () => new Date(Date.now() + 3_600_000)

async function duyuru(veri: Record<string, unknown> = {}) {
  sayac++
  return (await payload.create({
    collection: 'announcements',
    data: { title: `Zamanlama denemesi ${sayac}`, category: 'duyuru', ...veri } as never,
    draft: true,
    locale: 'tr',
    ...kullaniciIle(editor),
  })) as { id: number; slug: string }
}

const zamanla = (girdi: Record<string, unknown>, tarih = GELECEK()) =>
  payload.jobs.queue({ task: 'schedulePublish', input: girdi, waitUntil: tarih } as never)

const kullaniciRef = (k: TestKullanicisi) => ({ relationTo: 'users', value: k.id })

const hata = async (sozu: Promise<unknown>): Promise<string> => {
  try {
    await sozu
  } catch (e) {
    const x = e as { message?: string; data?: { errors?: { message?: string }[] } }
    return [x.message, ...(x.data?.errors?.map((y) => y.message) ?? [])].join(' | ')
  }
  return ''
}

const isSayisi = async (): Promise<number> => (await payload.count({ collection: 'payload-jobs', where: { taskSlug: { equals: 'schedulePublish' } } as never, overrideAccess: true })).totalDocs
const zamanlandiSatirlari = async (docId: number) =>
  (await payload.find({ collection: 'audit-logs', where: { and: [{ action: { equals: 'schedule' } }, { entity: { equals: 'announcements' } }, { docId: { equals: String(docId) } }] } as never, depth: 0, overrideAccess: true })).docs as unknown as { userName?: string; locale?: string }[]

describe('zamanlama oluşturulurken', () => {
  it('engelli kayıt zamanlanamaz: iş oluşmaz, günlük satırı yazılmaz, ileti engeli söyler', async () => {
    const d = await duyuru({ title: 'Bu ders herkese açık, zamanlama engeli' })
    const once = await isSayisi()
    const mesaj = await hata(zamanla({ type: 'publish', doc: { relationTo: 'announcements', value: String(d.id) }, user: kullaniciRef(editor) }))
    expect(mesaj).toMatch(/Bu kayıt şu an yayınlanamaz/)
    expect(mesaj).toMatch(/herkese açık/)
    expect(await isSayisi()).toBe(once)
    expect(await zamanlandiSatirlari(d.id)).toHaveLength(0)
  })

  it('başka dildeki engel de zamanlamayı durdurur; yalnızca temiz dil zamanlanıyorsa geçer', async () => {
    const d = await duyuru()
    await payload.update({ collection: 'announcements', id: d.id, data: { title: 'Open to everyone' }, draft: true, locale: 'en', ...kullaniciIle(cevirmen) })
    const girdi = { type: 'publish', doc: { relationTo: 'announcements', value: String(d.id) }, user: kullaniciRef(editor) }
    await expect(hata(zamanla(girdi))).resolves.toMatch(/English|open to everyone/i)
    await zamanla({ ...girdi, locale: 'tr' })
    expect(await zamanlandiSatirlari(d.id)).toHaveLength(1)
  })

  it('temiz kayıt zamanlanır; günlüğe "zamanlandı" satırı kullanıcı adıyla yazılır', async () => {
    const d = await duyuru()
    const once = await isSayisi()
    await zamanla({ type: 'publish', doc: { relationTo: 'announcements', value: String(d.id) }, user: kullaniciRef(editor) })
    expect(await isSayisi()).toBe(once + 1)
    const satirlar = await zamanlandiSatirlari(d.id)
    expect(satirlar).toHaveLength(1)
    expect(satirlar[0]?.userName).toBeTruthy()
  })

  it('çevirmen zamanlayamaz; editör yalnızca yöneticinin yazdığı tekil kaydı zamanlayamaz, yönetici zamanlar', async () => {
    const d = await duyuru()
    await expect(hata(zamanla({ type: 'publish', doc: { relationTo: 'announcements', value: String(d.id) }, user: kullaniciRef(cevirmen) }))).resolves.toMatch(/yetkiniz yok/)
    await expect(hata(zamanla({ type: 'publish', global: 'appearance', user: kullaniciRef(editor) }))).resolves.toMatch(/yetkiniz yok/)
    await expect(hata(zamanla({ type: 'publish', global: 'appearance', user: kullaniciRef(cevirmen) }))).resolves.toMatch(/yetkiniz yok/)
    const once = await isSayisi()
    await zamanla({ type: 'publish', global: 'appearance', user: kullaniciRef(yonetici) })
    expect(await isSayisi()).toBe(once + 1)
    expect(await zamanlandiSatirlari(d.id)).toHaveLength(0)
  })

  it('kullanılan kaydın yayından kaldırılması zamanlanamaz', async () => {
    const merkez = (await payload.find({ collection: 'madrasas', where: { slug: { equals: 'merkez' } }, limit: 1, depth: 0, overrideAccess: true })).docs[0] as { id: number }
    await expect(hata(zamanla({ type: 'unpublish', doc: { relationTo: 'madrasas', value: String(merkez.id) }, user: kullaniciRef(editor) }))).resolves.toMatch(/yerde kullanılıyor/)
  })

  it('bilinmeyen zamanlama türü reddedilir (sessizce yayın sayılmaz)', async () => {
    const d = await duyuru()
    await expect(hata(zamanla({ type: 'baska', doc: { relationTo: 'announcements', value: String(d.id) }, user: kullaniciRef(editor) }))).resolves.toMatch(/geçersiz/)
  })

  it('iptal ve boş girdi denetlenmez, günlük yazmaz', async () => {
    const once = await payload.count({ collection: 'audit-logs', overrideAccess: true })
    await zamanla({})
    expect((await payload.count({ collection: 'audit-logs', overrideAccess: true })).totalDocs).toBe(once.totalDocs)
  })

  it('kullanıcısız (betik) iş de engel denetiminden geçer', async () => {
    const d = await duyuru({ title: 'Bu ders herkese açık, betik zamanlaması' })
    await expect(hata(zamanla({ type: 'publish', doc: { relationTo: 'announcements', value: String(d.id) } }))).resolves.toMatch(/yayınlanamaz/)
  })
})

describe('zamanlanmış iş çalışırken', () => {
  it('zamanı gelen iş kaydı yayımlar ve günlüğe yayın satırı yazılır', async () => {
    const d = await duyuru()
    await zamanla({ type: 'publish', doc: { relationTo: 'announcements', value: String(d.id) }, user: kullaniciRef(editor) }, new Date(Date.now() - 60_000))
    await payload.jobs.run({ queue: 'default' })
    const son = (await payload.findByID({ collection: 'announcements', id: d.id, draft: false, depth: 0, overrideAccess: true })) as { _status?: string }
    expect(son._status).toBe('published')
    const eylemler = (await payload.find({ collection: 'audit-logs', where: { and: [{ entity: { equals: 'announcements' } }, { docId: { equals: String(d.id) } }] } as never, sort: 'createdAt', depth: 0, overrideAccess: true })).docs as unknown as { action: string }[]
    expect(eylemler.map((e) => e.action)).toEqual(['create', 'schedule', 'publish'])
  })

  it('zamanlandıktan sonra engel eklenirse iş hata verir, takılı kalmaz ve kayıt yayına girmez', async () => {
    const d = await duyuru()
    await zamanla({ type: 'publish', doc: { relationTo: 'announcements', value: String(d.id) }, user: kullaniciRef(editor) }, new Date(Date.now() - 60_000))
    await payload.update({ collection: 'announcements', id: d.id, data: { title: 'Bu ders herkese açık, sonradan eklenen engel' }, draft: true, locale: 'tr', ...kullaniciIle(editor) })
    await payload.jobs.run({ queue: 'default' })
    const son = (await payload.findByID({ collection: 'announcements', id: d.id, draft: true, depth: 0, overrideAccess: true })) as { _status?: string }
    expect(son._status).toBe('draft')
    const isler = await payload.find({
      collection: 'payload-jobs',
      where: { and: [{ taskSlug: { equals: 'schedulePublish' } }, { 'input.doc.value': { equals: String(d.id) } }] } as never,
      depth: 0,
      overrideAccess: true,
    })
    expect(isler.docs).toHaveLength(1)
    const is = isler.docs[0] as { hasError?: boolean; processing?: boolean; completedAt?: string | null }
    expect(is.hasError).toBe(true)
    expect(is.processing).toBeFalsy()
  })
})
