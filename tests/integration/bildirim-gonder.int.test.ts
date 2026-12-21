import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest'
import { kullaniciAl, kullaniciIle, payloadAl, type Payload, type TestKullanicisi } from './yardimci'

// web-push taklit edilir (docs/10: dış servisleri taklit et): gönderilen metin ve adres denetlenir, ağa çıkılmaz.
const gonder = vi.hoisted(() => vi.fn())
vi.mock('web-push', () => ({ default: { sendNotification: gonder } }))
vi.mock('@/lib/yenile', () => ({ yenile: vi.fn(async () => 'rest') }))

let payload: Payload
let editor: TestKullanicisi
let sayac = 0

const BAGLAM = { disableRevalidate: true, seed: true }

beforeAll(async () => {
  process.env.VAPID_PUBLIC_KEY = 'BDeneme-acik-anahtar'
  process.env.VAPID_PRIVATE_KEY = 'deneme-ozel-anahtar'
  process.env.VAPID_SUBJECT = 'mailto:deneme@ornek.org'
  payload = await payloadAl()
  editor = await kullaniciAl(payload, 'editor')
})

afterAll(() => {
  for (const ad of ['VAPID_PUBLIC_KEY', 'VAPID_PRIVATE_KEY', 'VAPID_SUBJECT']) delete process.env[ad]
})

beforeEach(async () => {
  gonder.mockReset()
  gonder.mockResolvedValue({ statusCode: 201 })
  await payload.delete({ collection: 'push-subscriptions', where: { id: { exists: true } }, overrideAccess: true })
})

type Gonderim = { adres: string; yuk: { title: string; body: string; url: string; lang: string }; secenek: { TTL: number } }

// Yalnızca verilen duyuruya ait gönderimler (öteki test dosyalarının kuyrukta bıraktığı işler başka duyurular için çalışabilir).
function gonderimler(slug: string): Gonderim[] {
  return gonder.mock.calls
    .map(([abone, yuk, secenek]) => ({ adres: (abone as { endpoint: string }).endpoint, yuk: JSON.parse(String(yuk)), secenek }) as Gonderim)
    .filter((g) => g.yuk.url.endsWith(`/duyurular/${slug}`))
}

async function abone(ad: string, dil: string, ek: Record<string, unknown> = {}) {
  return payload.create({
    collection: 'push-subscriptions',
    data: { endpoint: `https://fcm.googleapis.com/fcm/send/${ad}`, keys: { p256dh: 'p', auth: 'a' }, locale: dil, ...ek } as never,
    overrideAccess: true,
  })
}

async function duyuruOlustur(veri: Record<string, unknown> = {}, yayinla = true) {
  sayac++
  return payload.create({
    collection: 'announcements',
    data: { title: `Bildirim denemesi duyurusu ${sayac}`, excerpt: 'Kısa özet metni.', category: 'duyuru', sendNotification: true, ...(yayinla ? { _status: 'published' } : {}), ...veri } as never,
    draft: !yayinla,
    locale: 'tr',
    ...kullaniciIle(editor),
  }) as Promise<{ id: number; slug: string }>
}

const duyuruOku = (id: number, taslak = false) =>
  payload.findByID({ collection: 'announcements', id, draft: taslak, depth: 0, locale: 'tr', overrideAccess: true }) as Promise<{
    title: string
    notificationSentAt?: string | null
    _status?: string
  }>

// Kuyruktaki işleri bitene kadar çalıştırır (bir iş başka iş kuyruğa ekleyebilir).
async function isleriCalistir() {
  for (let i = 0; i < 3; i++) await payload.jobs.run({ queue: 'default' })
}

const bildirimIsleri = async () =>
  (await payload.find({ collection: 'payload-jobs', where: { taskSlug: { equals: 'bildirimGonder' } }, pagination: false, depth: 0, overrideAccess: true })).totalDocs

describe('bildirim gönderimi', () => {
  it('abonenin dilinde gönderir; çevirisi tamam olmayan dilde Türkçe', async () => {
    const d = await duyuruOlustur()
    await payload.update({
      collection: 'announcements',
      id: d.id,
      locale: 'en',
      data: { title: 'English notice title', excerpt: 'English summary.', translationStatus: 'tamam' } as never,
      overrideAccess: true,
      context: BAGLAM,
    })
    await abone('tr1', 'tr')
    await abone('en1', 'en')
    await abone('ar1', 'ar')

    await isleriCalistir()

    const g = gonderimler(d.slug)
    expect(g).toHaveLength(3)
    const en = g.find((x) => x.adres.endsWith('en1'))!
    expect(en.yuk).toMatchObject({ title: 'English notice title', body: 'English summary.', url: `/en/duyurular/${d.slug}`, lang: 'en' })
    // Arapça çeviri yok: Türkçe metin, ama bağlantı abonenin dilinde.
    const ar = g.find((x) => x.adres.endsWith('ar1'))!
    expect(ar.yuk).toMatchObject({ title: expect.stringContaining('Bildirim denemesi'), url: `/ar/duyurular/${d.slug}`, lang: 'tr' })
    expect(g.every((x) => x.secenek.TTL === 86_400)).toBe(true)
    expect((await duyuruOku(d.id)).notificationSentAt).toBeTruthy()
  })

  it('404/410 abonelikleri siler; başka hata failures artırır, 5. hatada siler; başarı sayacı sıfırlar', async () => {
    const d = await duyuruOlustur()
    await abone('yok404', 'tr')
    await abone('yok410', 'tr')
    await abone('gecici', 'tr')
    await abone('sonhata', 'tr', { failures: 4 })
    await abone('iyilesen', 'tr', { failures: 3 })
    gonder.mockImplementation(async (a: { endpoint: string }) => {
      if (a.endpoint.endsWith('yok404')) throw Object.assign(new Error('x'), { statusCode: 404 })
      if (a.endpoint.endsWith('yok410')) throw Object.assign(new Error('x'), { statusCode: 410 })
      if (a.endpoint.endsWith('gecici') || a.endpoint.endsWith('sonhata')) throw Object.assign(new Error('x'), { statusCode: 500 })
      return { statusCode: 201 }
    })

    await isleriCalistir()
    expect(gonderimler(d.slug)).toHaveLength(5)

    const kalan = (await payload.find({ collection: 'push-subscriptions', pagination: false, depth: 0, overrideAccess: true })).docs as unknown as {
      endpoint: string
      failures: number
      lastSuccessAt?: string
    }[]
    const adlar = kalan.map((k) => k.endpoint.split('/').pop()).sort()
    expect(adlar).toEqual(['gecici', 'iyilesen'])
    expect(kalan.find((k) => k.endpoint.endsWith('gecici'))!.failures).toBe(1)
    const iyilesen = kalan.find((k) => k.endpoint.endsWith('iyilesen'))!
    expect(iyilesen.failures).toBe(0)
    expect(iyilesen.lastSuccessAt).toBeTruthy()
  })

  it('100’den çok aboneyi gruplar hâlinde hepsine gönderir', async () => {
    const d = await duyuruOlustur()
    for (let i = 0; i < 105; i++) await abone(`toplu${i}`, 'tr')
    await isleriCalistir()
    expect(gonderimler(d.slug)).toHaveLength(105)
  })

  it('aynı duyuru için iki iş kuyruğa girse de bir kez gönderir', async () => {
    const d = await duyuruOlustur()
    await abone('tek', 'tr')
    await payload.jobs.queue({ task: 'bildirimGonder' as never, input: { duyuruId: String(d.id) } as never })
    await isleriCalistir()
    expect(gonderimler(d.slug)).toHaveLength(1)
  })

  it('zamanlanmış yayınla yayına giren duyuru bildirimi bir kez gönderir', async () => {
    const d = await duyuruOlustur({}, false)
    await abone('zamanli', 'tr')
    await payload.jobs.queue({
      task: 'schedulePublish',
      input: { type: 'publish', doc: { relationTo: 'announcements', value: String(d.id) } },
      waitUntil: new Date(Date.now() - 60_000),
    } as never)
    await isleriCalistir()
    expect((await duyuruOku(d.id))._status).toBe('published')
    expect(gonderimler(d.slug)).toHaveLength(1)
    // Aynı duyuru yeniden yayınlansa da ikinci bildirim çıkmaz.
    await payload.update({ collection: 'announcements', id: d.id, data: { excerpt: 'Düzeltilmiş özet.', _status: 'published' } as never, ...kullaniciIle(editor) })
    await isleriCalistir()
    expect(gonderimler(d.slug)).toHaveLength(1)
  })

  it('bekleyen taslak yayına çıkmaz; taslak sonradan yayınlanınca ikinci bildirim çıkmaz', async () => {
    const d = await duyuruOlustur()
    await abone('taslakli', 'tr')
    // İş çalışmadan önce kaydın üstünde bekleyen (yayınlanmamış) bir taslak değişikliği var.
    await payload.update({ collection: 'announcements', id: d.id, data: { title: 'Yayınlanmamış yeni başlık' }, draft: true, ...kullaniciIle(editor) })

    await isleriCalistir()
    expect(gonderimler(d.slug)).toHaveLength(1)
    // Yayındaki başlık gönderildi (bekleyen taslağın başlığı değil) ve taslak yayına çıkmadı.
    expect(gonderimler(d.slug)[0]!.yuk.title).toContain('Bildirim denemesi')
    expect((await duyuruOku(d.id)).title).toContain('Bildirim denemesi')
    expect((await duyuruOku(d.id, true)).title).toBe('Yayınlanmamış yeni başlık')

    const isOnce = await bildirimIsleri()
    // Bekleyen taslak şimdi yayınlanır: bildirim işaretini koruması ve yeni iş açmaması gerekir.
    await payload.update({ collection: 'announcements', id: d.id, data: { _status: 'published' } as never, ...kullaniciIle(editor) })
    expect((await duyuruOku(d.id)).notificationSentAt).toBeTruthy()
    expect(await bildirimIsleri()).toBe(isOnce)
    await isleriCalistir()
    expect(gonderimler(d.slug)).toHaveLength(1)
  })

  it('yayından kaldırılıp yeniden yayınlanan duyuru yeniden bildirim göndermez', async () => {
    const d = await duyuruOlustur()
    await abone('geri', 'tr')
    await isleriCalistir()
    expect(gonderimler(d.slug)).toHaveLength(1)

    await payload.update({ collection: 'announcements', id: d.id, data: { _status: 'draft' } as never, ...kullaniciIle(editor) })
    await payload.update({ collection: 'announcements', id: d.id, data: { _status: 'published' } as never, ...kullaniciIle(editor) })
    await isleriCalistir()
    expect(gonderimler(d.slug)).toHaveLength(1)
    expect((await duyuruOku(d.id)).notificationSentAt).toBeTruthy()
  })

  it('VAPID eksikse gönderilmez ve duyuru "gönderildi" işaretlenmez', async () => {
    const d = await duyuruOlustur()
    await abone('vapidsiz', 'tr')
    const eski = process.env.VAPID_PRIVATE_KEY
    delete process.env.VAPID_PRIVATE_KEY
    try {
      await isleriCalistir()
    } finally {
      process.env.VAPID_PRIVATE_KEY = eski
    }
    expect(gonderimler(d.slug)).toHaveLength(0)
    expect((await duyuruOku(d.id)).notificationSentAt ?? null).toBeNull()
  })
})
