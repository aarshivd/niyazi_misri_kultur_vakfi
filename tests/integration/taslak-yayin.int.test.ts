import { beforeAll, beforeEach, describe, expect, it, vi } from 'vitest'
import { kullaniciAl, kullaniciIle, payloadAl, type Payload, type TestKullanicisi } from './yardimci'

// Yenileme çağrıları taklit edilir: kancanın NE ZAMAN ve HANGİ adresler için çağırdığı denetlenir (gerçek yenileme `start:test` ile denenir).
vi.mock('@/lib/yenile', () => ({ yenile: vi.fn(async () => 'rest') }))
import { yenile } from '@/lib/yenile'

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

beforeEach(() => {
  vi.mocked(yenile).mockClear()
})

// Benzersiz başlıklı yeni duyuru (varsayılan: editör, taslak).
async function duyuruOlustur(veri: Record<string, unknown> = {}, secenek: { yayinla?: boolean; kullanici?: TestKullanicisi; context?: Record<string, unknown> } = {}) {
  sayac++
  const baslik = `Deneme duyurusu numara ${sayac}`
  return payload.create({
    collection: 'announcements',
    data: { title: baslik, category: 'duyuru', ...(secenek.yayinla ? { _status: 'published' } : {}), ...veri } as never,
    draft: !secenek.yayinla,
    locale: 'tr',
    ...(secenek.context ? { context: secenek.context } : {}),
    ...kullaniciIle(secenek.kullanici ?? editor),
  }) as Promise<{ id: number; slug?: string; title: string; previousSlugs?: { slug: string }[]; _status?: string }>
}

const duyuruOku = (id: number, secenek: { taslak?: boolean; dil?: string } = {}) =>
  payload.findByID({
    collection: 'announcements',
    id,
    draft: secenek.taslak ?? false,
    depth: 0,
    trash: true,
    locale: (secenek.dil ?? 'tr') as never,
    overrideAccess: true,
  }) as Promise<{ id: number; slug?: string; title?: string; previousSlugs?: { slug: string }[]; _status?: string; deletedAt?: string | null; publishedAt?: string }>

// Panelin yaptığı gibi REST ile (JWT) istek: Local API bazı seçenekleri (örn. sürüm geri yüklemede `draft`) iletmez.
async function restPost(yol: string, kullanici: TestKullanicisi, sorgu = ''): Promise<Response> {
  const { POST } = await import('@/app/(payload)/api/[...slug]/route')
  const { token } = await payload.login({ collection: 'users', data: { email: kullanici.email, password: 'Deneme-12345' } })
  return POST(new Request(`http://localhost:3000/api/${yol}${sorgu}`, { method: 'POST', headers: { Authorization: `JWT ${token}`, 'Content-Type': 'application/json' } }), {
    params: Promise.resolve({ slug: yol.split('/') }),
  })
}

// ValidationError'ın alan iletileri (Payload genel iletiye yalnızca alan etiketlerini yazar).
async function hataIletileri(sozu: Promise<unknown>): Promise<string> {
  try {
    await sozu
  } catch (hata) {
    const e = hata as { data?: { errors?: { message?: string }[] }; message?: string }
    return [e.message, ...(e.data?.errors?.map((x) => x.message) ?? [])].join(' | ')
  }
  return ''
}

describe('kısa ad', () => {
  it('başlıktan Türkçe dönüşümlü üretilir; yayına kadar başlıkla birlikte güncellenir', async () => {
    const d = await duyuruOlustur({ title: "Kur'an-ı Kerim Kış Dönemi Denemesi" })
    expect(d.slug).toBe('kuran-i-kerim-kis-donemi-denemesi')
    await payload.update({ collection: 'announcements', id: d.id, data: { title: 'Başlık Değişti Denemesi' }, draft: true, ...kullaniciIle(editor) })
    expect((await duyuruOku(d.id, { taslak: true })).slug).toBe('baslik-degisti-denemesi')
  })

  it('verilen kısa ad ezilmez', async () => {
    const d = await duyuruOlustur({ title: 'Elle Verilen Ad', slug: 'benim-adim' })
    expect(d.slug).toBe('benim-adim')
    await payload.update({ collection: 'announcements', id: d.id, data: { title: 'Başka Başlık' }, draft: true, ...kullaniciIle(editor) })
    expect((await duyuruOku(d.id, { taslak: true })).slug).toBe('benim-adim')
  })

  it('yayınlandıktan sonra başlık değişse de kısa ad değişmez', async () => {
    const d = await duyuruOlustur({}, { yayinla: true })
    const ilkAd = d.slug
    await payload.update({ collection: 'announcements', id: d.id, data: { title: 'Yayındayken Başlık Değişti', _status: 'published' }, ...kullaniciIle(editor) })
    expect((await duyuruOku(d.id)).slug).toBe(ilkAd)
  })

  it('yayınlanırken yayındaki ad değiştiyse eski ad previousSlugs\'a eklenir; taslak ara adlar eklenmez', async () => {
    const d = await duyuruOlustur({}, { yayinla: true })
    const ilkAd = d.slug as string
    // taslakta (otomatik kayıt) ara ad: previousSlugs değişmez
    await payload.update({ collection: 'announcements', id: d.id, data: { slug: `${ilkAd}-ara` }, draft: true, ...kullaniciIle(editor) })
    expect((await duyuruOku(d.id, { taslak: true })).previousSlugs ?? []).toEqual([])
    // yayın: yayındaki ad eklenir
    await payload.update({ collection: 'announcements', id: d.id, data: { slug: `${ilkAd}-son`, _status: 'published' }, ...kullaniciIle(editor) })
    const yayinda = await duyuruOku(d.id)
    expect(yayinda.slug).toBe(`${ilkAd}-son`)
    expect(yayinda.previousSlugs?.map((s) => s.slug)).toEqual([ilkAd])
  })

  it('başka kaydın kısa adı, çöp kutusundaki kayıt ve başka kaydın eski adresi çakışma sayılır', async () => {
    const a = await duyuruOlustur({ slug: 'cakisma-deneme-a' }, { yayinla: true })
    await expect(hataIletileri(duyuruOlustur({ slug: 'cakisma-deneme-a' }))).resolves.toMatch(/kullanılıyor/)

    // çöpe atılan kaydın adı kullanılamaz
    await payload.update({ collection: 'announcements', id: a.id, data: { deletedAt: new Date().toISOString() }, ...kullaniciIle(editor) })
    await expect(hataIletileri(duyuruOlustur({ slug: 'cakisma-deneme-a' }))).resolves.toMatch(/çöp kutusundaki/)

    // başka kaydın eski adresi kullanılamaz
    const b = await duyuruOlustur({ slug: 'cakisma-deneme-b' }, { yayinla: true })
    await payload.update({ collection: 'announcements', id: b.id, data: { slug: 'cakisma-deneme-b2', _status: 'published' }, ...kullaniciIle(editor) })
    await expect(hataIletileri(duyuruOlustur({ slug: 'cakisma-deneme-b' }))).resolves.toMatch(/eski adresi/)
  })

  it('geçersiz biçim reddedilir', async () => {
    await expect(hataIletileri(duyuruOlustur({ slug: 'Büyük Harf' }))).resolves.toMatch(/küçük harf, rakam ve tek tire/)
  })

  it('Sayfalar için ayrılmış kısa adlar kullanılamaz', async () => {
    const hata = await hataIletileri(
      payload.create({
        collection: 'pages',
        data: { title: 'Medreseler', slug: 'medreseler', layout: [{ blockType: 'pageHero', title: 'Medreseler' }] } as never,
        draft: true,
        ...kullaniciIle(editor),
      }),
    )
    expect(hata).toMatch(/ayrılmıştır/)
  })
})

describe('yayın denetimi', () => {
  it('sınırı aşan başlık yayında reddedilir, taslak olarak kaydedilir; açıklama sınırı yazar', async () => {
    const uzun = 'a'.repeat(91)
    const d = await duyuruOlustur({ title: uzun })
    expect(d.title).toBe(uzun)
    await expect(hataIletileri(payload.update({ collection: 'announcements', id: d.id, data: { _status: 'published' }, ...kullaniciIle(editor) }))).resolves.toMatch(/en fazla 90 karakter/)
    // Alan yapılandırması sınırı ve açıklamayı taşır
    const alan = payload.collections['announcements'].config.flattenedFields.find((f) => f.name === 'title') as unknown as { maxLength: number; admin: { description: string } }
    expect(alan.maxLength).toBe(90)
    expect(alan.admin.description).toContain('Önerilen 70, en fazla 90')
  })

  it('başka dildeki sınır aşımı Türkçe yayını durdurur ve hata dili adıyla verilir', async () => {
    const d = await duyuruOlustur({}, { yayinla: false })
    // İngilizce taslak (çevirmen): sınırı aşan başlık taslak olarak kaydedilir
    await payload.update({ collection: 'announcements', id: d.id, data: { title: 'b'.repeat(95) }, draft: true, locale: 'en', ...kullaniciIle(cevirmen) })
    const hata = await hataIletileri(payload.update({ collection: 'announcements', id: d.id, data: { _status: 'published' }, locale: 'tr', ...kullaniciIle(editor) }))
    expect(hata).toMatch(/English/)
    expect(hata).toMatch(/en fazla 90 karakter/)
    expect((await duyuruOku(d.id)).slug ?? '').not.toBe('yayinda') // yayınlanmadı
    expect((await duyuruOku(d.id, { taslak: true }))._status).toBe('draft')
  })

  it('"yalnızca bu dilde yayınla" yalnızca o dili denetler', async () => {
    const d = await duyuruOlustur()
    await payload.update({ collection: 'announcements', id: d.id, data: { title: 'c'.repeat(95) }, draft: true, locale: 'en', ...kullaniciIle(cevirmen) })
    await payload.update({
      collection: 'announcements',
      id: d.id,
      data: { _status: 'published' },
      locale: 'tr',
      publishSpecificLocale: 'tr',
      ...kullaniciIle(editor),
    } as never)
    // Türkçe yayınlandı; İngilizcedeki aşım yayına girmedi
    expect((await duyuruOku(d.id))._status).toBe('published')
  })

  it('seed bağlamında engeller atlanır, sınır dışı değer raporlanır', async () => {
    const rapor: string[] = []
    const d = await duyuruOlustur({ title: 'd'.repeat(95) }, { yayinla: true, kullanici: yonetici, context: { seed: true, disableRevalidate: true, seedRapor: rapor } })
    expect((await duyuruOku(d.id))._status).toBe('published')
    expect(rapor.some((s) => s.includes('en fazla 90 karakter'))).toBe(true)
  })

  it('yayında boş yayın tarihi bugün (İstanbul günü) olur', async () => {
    const d = await duyuruOlustur({}, { yayinla: true })
    expect((await duyuruOku(d.id)).publishedAt?.slice(0, 10)).toBe('2026-10-27')
  })

  it('yayında olmayan medrese seçimi yayını engeller', async () => {
    const taslakMedrese = await payload.create({
      collection: 'madrasas',
      data: { name: 'Taslak Medrese Denemesi', district: 'battalgazi', neighborhood: 'X', photos: [] } as never,
      draft: true,
      ...kullaniciIle(editor),
    })
    const d = await duyuruOlustur({ madrasa: taslakMedrese.id })
    const hata = await hataIletileri(payload.update({ collection: 'announcements', id: d.id, data: { _status: 'published' }, ...kullaniciIle(editor) }))
    expect(hata).toMatch(/yayında değil/)
  })

  it('zengin metindeki kırık iç bağlantı yayında engeldir; geçerli adres ve dış adres geçer', async () => {
    const baglanti = (url: string) => ({
      root: {
        type: 'root', format: '', indent: 0, version: 1, direction: null,
        children: [{
          type: 'paragraph', format: '', indent: 0, version: 1, direction: null,
          children: [{ type: 'link', version: 3, format: '', indent: 0, direction: null, fields: { linkType: 'custom', url, newTab: false }, children: [{ type: 'text', text: 'bağlantı', version: 1, detail: 0, format: 0, mode: 'normal', style: '' }] }],
        }],
      },
    })
    const kotu = await duyuruOlustur({ content: baglanti('/olmayan-sayfa-adi') })
    await expect(hataIletileri(payload.update({ collection: 'announcements', id: kotu.id, data: { _status: 'published' }, ...kullaniciIle(editor) }))).resolves.toMatch(/bağlantısı geçersiz/)
    const iyi = await duyuruOlustur({ content: baglanti('/kayit-ve-iletisim?program=kuran#kayit') })
    await expect(payload.update({ collection: 'announcements', id: iyi.id, data: { _status: 'published' }, ...kullaniciIle(editor) })).resolves.toBeDefined()
    const dis = await duyuruOlustur({ content: baglanti('https://ornek.org/sayfa') })
    await expect(payload.update({ collection: 'announcements', id: dis.id, data: { _status: 'published' }, ...kullaniciIle(editor) })).resolves.toBeDefined()
  })

  it('koşullu zorunlu alan: haftalık derste gün ve saat yayında zorunlu, taslakta değil', async () => {
    const taslak = await payload.create({
      collection: 'lessons',
      data: { title: 'Koşullu Ders Denemesi', type: 'mahalle', period: 'haftalik' } as never,
      draft: true,
      ...kullaniciIle(editor),
    })
    const hata = await hataIletileri(payload.update({ collection: 'lessons', id: taslak.id, data: { _status: 'published' }, ...kullaniciIle(editor) }))
    expect(hata).toMatch(/Gün|gün|Saat|saat/)
    await expect(
      payload.update({ collection: 'lessons', id: taslak.id, data: { day: 'sal', time: '19.30', _status: 'published' }, ...kullaniciIle(editor) }),
    ).resolves.toBeDefined()
  })
})

describe('çevirmen', () => {
  it('kendi dilinde taslak yazar; başka dilde, yayında ve çöpe atmada reddedilir', async () => {
    const d = await duyuruOlustur({}, { yayinla: true })
    // izinli dil: taslak
    await expect(payload.update({ collection: 'announcements', id: d.id, data: { title: 'English title' }, draft: true, locale: 'en', ...kullaniciIle(cevirmen) })).resolves.toBeDefined()
    // izin verilmeyen dil
    await expect(payload.update({ collection: 'announcements', id: d.id, data: { title: 'Kurdî sernav' }, draft: true, locale: 'ku', ...kullaniciIle(cevirmen) })).rejects.toThrow()
    // Türkçe (kaynak dil) kapalı
    await expect(payload.update({ collection: 'announcements', id: d.id, data: { title: 'Değişiklik' }, draft: true, locale: 'tr', ...kullaniciIle(cevirmen) })).rejects.toThrow()
    // yayın
    await expect(payload.update({ collection: 'announcements', id: d.id, data: { _status: 'published' }, locale: 'en', ...kullaniciIle(cevirmen) })).rejects.toThrow()
    // çöpe atma
    await expect(payload.update({ collection: 'announcements', id: d.id, data: { deletedAt: new Date().toISOString() }, locale: 'en', ...kullaniciIle(cevirmen) })).rejects.toThrow()
    expect((await duyuruOku(d.id)).deletedAt ?? null).toBeNull()
  })

  it('çevirmen yerelleştirilmemiş alanı (kategori) değiştiremez', async () => {
    const d = await duyuruOlustur({ category: 'duyuru' })
    await payload.update({ collection: 'announcements', id: d.id, data: { category: 'haber', title: 'English' }, draft: true, locale: 'en', ...kullaniciIle(cevirmen) })
    expect(((await duyuruOku(d.id, { taslak: true })) as { category?: string }).category).toBe('duyuru')
  })

  it('çevirmen çöpten geri yükleyemez', async () => {
    const d = await duyuruOlustur()
    await payload.update({ collection: 'announcements', id: d.id, data: { deletedAt: new Date().toISOString() }, ...kullaniciIle(editor) })
    await expect(payload.update({ collection: 'announcements', id: d.id, data: { deletedAt: null }, trash: true, locale: 'en', ...kullaniciIle(cevirmen) })).rejects.toThrow()
    // editör geri yükleyebilir
    await payload.update({ collection: 'announcements', id: d.id, data: { deletedAt: null }, trash: true, ...kullaniciIle(editor) })
    expect((await duyuruOku(d.id)).deletedAt ?? null).toBeNull()
  })

  it('çeviri dizi satırının metnini yazar, satır ekleyip silemez ve satırın diğer alanları korunur', async () => {
    const ders = (await payload.find({ collection: 'lessons', where: { slug: { equals: 'hekimhan-mahalle-dersi' } }, depth: 0, limit: 1, overrideAccess: true })).docs[0] as
      | { id: number }
      | undefined
    // Taşıma istisnası olan ders: seed'de Hekimhan'da 29 Ekim taşıması vardır.
    const hedef =
      ders ??
      ((await payload.find({ collection: 'lessons', where: { 'exceptions.status': { equals: 'moved' } }, depth: 0, limit: 1, overrideAccess: true })).docs[0] as { id: number })
    const onceki = (await payload.findByID({ collection: 'lessons', id: hedef.id, depth: 0, draft: true, overrideAccess: true, locale: 'tr' })) as {
      exceptions?: { id: string; date: string; status: string; newDate?: string; newTime?: string }[]
    }
    const satirlar = onceki.exceptions ?? []
    expect(satirlar.length).toBeGreaterThan(0)
    // yalnızca yerel alan (not) gönderilir; kimlikler korunur
    await payload.update({
      collection: 'lessons',
      id: hedef.id,
      data: { exceptions: satirlar.map((s) => ({ id: s.id, note: 'Moved to Friday' })) } as never,
      draft: true,
      locale: 'en',
      ...kullaniciIle(cevirmen),
    })
    const sonra = (await payload.findByID({ collection: 'lessons', id: hedef.id, depth: 0, draft: true, overrideAccess: true, locale: 'tr' })) as { exceptions?: typeof satirlar }
    expect(sonra.exceptions?.map((s) => [s.date, s.status, s.newDate, s.newTime])).toEqual(satirlar.map((s) => [s.date, s.status, s.newDate, s.newTime]))
    const en = (await payload.findByID({ collection: 'lessons', id: hedef.id, depth: 0, draft: true, overrideAccess: true, locale: 'en', fallbackLocale: false })) as {
      exceptions?: { note?: string }[]
    }
    expect(en.exceptions?.[0]?.note).toBe('Moved to Friday')
    // satır silme/ekleme reddedilir
    await expect(
      payload.update({ collection: 'lessons', id: hedef.id, data: { exceptions: [] } as never, draft: true, locale: 'en', ...kullaniciIle(cevirmen) }),
    ).rejects.toThrow()
  })
})

describe('editör', () => {
  it('çöpe atar ve geri yükler ama kalıcı silemez; yönetici kalıcı siler', async () => {
    const d = await duyuruOlustur()
    await payload.update({ collection: 'announcements', id: d.id, data: { deletedAt: new Date().toISOString() }, ...kullaniciIle(editor) })
    expect((await duyuruOku(d.id)).deletedAt).toBeTruthy()
    await expect(payload.delete({ collection: 'announcements', id: d.id, trash: true, ...kullaniciIle(editor) })).rejects.toThrow()
    await payload.delete({ collection: 'announcements', id: d.id, trash: true, ...kullaniciIle(yonetici) })
    await expect(duyuruOku(d.id)).rejects.toThrow()
  })
})

describe('sürüm geri yükleme', () => {
  it('yayımlanmış sürüm taslaksız geri yüklenemez; taslak olarak geri yüklenir; çevirmen yükleyemez', async () => {
    const d = await duyuruOlustur({ title: 'Sürüm denemesi bir' }, { yayinla: true })
    await payload.update({ collection: 'announcements', id: d.id, data: { title: 'Sürüm denemesi iki', _status: 'published' }, ...kullaniciIle(editor) })
    const surumler = await payload.findVersions({ collection: 'announcements', where: { parent: { equals: d.id } }, sort: 'createdAt', depth: 0, overrideAccess: true })
    const yayimlanmis = surumler.docs.find((s) => (s as { version: { _status?: string } }).version._status === 'published')
    expect(yayimlanmis).toBeDefined()
    const surumId = (yayimlanmis as unknown as { id: string }).id

    await expect(hataIletileri(payload.restoreVersion({ collection: 'announcements', id: surumId, ...kullaniciIle(editor) }))).resolves.toMatch(/Taslak olarak geri yükle/)
    // Local API `draft` seçeneğini iletmez; "Taslak olarak geri yükle" panelde REST ile `?draft=true` yapar.
    expect((await restPost(`announcements/versions/${surumId}`, cevirmen, '?draft=true')).status).toBe(403)
    expect((await restPost(`announcements/versions/${surumId}`, editor)).status).toBe(400)
    expect((await restPost(`announcements/versions/${surumId}`, editor, '?draft=true')).status).toBe(200)
    // taslak olarak geri geldi; yayındaki sürüm değişmedi
    expect((await duyuruOku(d.id)).title).toBe('Sürüm denemesi iki')
  })

  it('taslak geri yükleme yayın denetimini çalıştırmaz: ilgisiz bir dildeki taşma geri almayı engellemez, eski adres listesi kirlenmez', async () => {
    const d = await duyuruOlustur({ title: 'Geri alma denemesi bir' }, { yayinla: true })
    const ilkAd = d.slug as string
    await payload.update({ collection: 'announcements', id: d.id, data: { slug: `${ilkAd}-yeni`, _status: 'published' }, ...kullaniciIle(editor) })
    // Çevirmenin İngilizce taslağı sınırı aşıyor (yayında olsaydı engel olurdu).
    await payload.update({ collection: 'announcements', id: d.id, data: { title: 'd'.repeat(95) }, draft: true, locale: 'en', ...kullaniciIle(cevirmen) })
    const surumler = await payload.findVersions({ collection: 'announcements', where: { parent: { equals: d.id } }, sort: 'createdAt', depth: 0, overrideAccess: true })
    const ilkYayin = surumler.docs.find((s) => {
      const v = (s as { version: { _status?: string; slug?: string } }).version
      return v._status === 'published' && v.slug === ilkAd
    })
    expect(ilkYayin).toBeDefined()
    const surumId = (ilkYayin as unknown as { id: string }).id

    const yanit = await restPost(`announcements/versions/${surumId}`, editor, '?draft=true')
    expect(yanit.status).toBe(200)
    // Yayındaki sürüm değişmedi; geri yüklenen taslağın eski adres listesi yayındaki adı taşımıyor.
    expect((await duyuruOku(d.id)).slug).toBe(`${ilkAd}-yeni`)
    const son = await duyuruOku(d.id, { taslak: true })
    expect(son._status).toBe('draft')
    expect(son.previousSlugs?.map((s) => s.slug) ?? []).not.toContain(`${ilkAd}-yeni`)
  })
})

describe('yenileme (yayındaki hâl değişince)', () => {
  const etkiYollari = () => vi.mocked(yenile).mock.calls.map((c) => (c[1] as { yollar: string[] }).yollar)

  it('taslak ve otomatik kayıt yenilemez; yayınlama yeniler', async () => {
    const d = await duyuruOlustur() // taslak oluşturma
    await payload.update({ collection: 'announcements', id: d.id, data: { title: 'Taslak değişti' }, draft: true, ...kullaniciIle(editor) })
    expect(yenile).not.toHaveBeenCalled()

    await payload.update({ collection: 'announcements', id: d.id, data: { _status: 'published' }, ...kullaniciIle(editor) })
    expect(yenile).toHaveBeenCalledTimes(1)
    const yollar = etkiYollari()[0] as string[]
    expect(yollar).toEqual(expect.arrayContaining(['/', '/duyurular', `/duyurular/${(await duyuruOku(d.id)).slug}`]))
  })

  it('yayındaki kaydın taslak değişikliği (otomatik kayıt) yenilemez; yayından kaldırma ve çöpe atma yeniler', async () => {
    const d = await duyuruOlustur({}, { yayinla: true })
    vi.mocked(yenile).mockClear()
    await payload.update({ collection: 'announcements', id: d.id, data: { title: 'Yayındaki kaydın taslağı' }, draft: true, ...kullaniciIle(editor) })
    expect(yenile).not.toHaveBeenCalled()

    // yayından kaldırma: draft bayraksız `_status: 'draft'`
    await payload.update({ collection: 'announcements', id: d.id, data: { _status: 'draft' }, ...kullaniciIle(editor) })
    expect(yenile).toHaveBeenCalledTimes(1)

    // yeniden yayınla, sonra çöpe at
    await payload.update({ collection: 'announcements', id: d.id, data: { _status: 'published' }, ...kullaniciIle(editor) })
    vi.mocked(yenile).mockClear()
    await payload.update({ collection: 'announcements', id: d.id, data: { deletedAt: new Date().toISOString() }, ...kullaniciIle(editor) })
    expect(yenile).toHaveBeenCalledTimes(1)
  })

  it('toplu yayın (draft=true ile _status: published gönderen panel isteği) yeniler ve bildirimi kuyruğa alır', async () => {
    const d = await duyuruOlustur({ sendNotification: true })
    vi.mocked(yenile).mockClear()
    // Panelin "Seçilenleri yayınla" işlemi: `?draft=true` + `{ _status: 'published' }`.
    await payload.update({
      collection: 'announcements',
      where: { id: { equals: d.id } },
      data: { _status: 'published' },
      draft: true,
      ...kullaniciIle(editor),
    } as never)
    expect((await duyuruOku(d.id))._status).toBe('published')
    expect(yenile).toHaveBeenCalledTimes(1)
    const isler = await payload.find({ collection: 'payload-jobs', where: { taskSlug: { equals: 'bildirimGonder' } }, pagination: false, depth: 0, overrideAccess: true })
    expect(JSON.stringify(isler.docs)).toContain(`"duyuruId":"${d.id}"`)
  })

  it('yayında olmayan kaydın çöpe atılması yenilemez', async () => {
    const d = await duyuruOlustur()
    vi.mocked(yenile).mockClear()
    await payload.update({ collection: 'announcements', id: d.id, data: { deletedAt: new Date().toISOString() }, ...kullaniciIle(editor) })
    expect(yenile).not.toHaveBeenCalled()
  })

  it('disableRevalidate bağlamı yenilemeyi atlar', async () => {
    await duyuruOlustur({}, { yayinla: true, context: { disableRevalidate: true } })
    expect(yenile).not.toHaveBeenCalled()
  })

  it('kayıt programı değişince bağlı duyuru sayfası da yenilenir', async () => {
    const program = (await payload.find({ collection: 'registration-programs', where: { key: { equals: 'kuran' } }, depth: 0, limit: 1, overrideAccess: true })).docs[0] as { id: number }
    const duyuru = await duyuruOlustur({ program: program.id }, { yayinla: true })
    vi.mocked(yenile).mockClear()
    await payload.update({ collection: 'registration-programs', id: program.id, data: { registrationNote: 'Yenileme denemesi notu', _status: 'published' }, ...kullaniciIle(editor) })
    expect(yenile).toHaveBeenCalledTimes(1)
    expect(etkiYollari()[0]).toEqual(expect.arrayContaining(['/', '/kayit-ve-iletisim', `/duyurular/${(await duyuruOku(duyuru.id)).slug}`]))
  })

  it('tekil kayıt yayınlanınca bütün sayfalar yenilenir, taslak yenilemez', async () => {
    await payload.updateGlobal({ slug: 'site-settings', data: { educationTerm: '2026–2027' }, draft: true, ...kullaniciIle(editor) })
    expect(yenile).not.toHaveBeenCalled()
    await payload.updateGlobal({ slug: 'site-settings', data: { educationTerm: '2026–2027', _status: 'published' }, ...kullaniciIle(editor) })
    expect(yenile).toHaveBeenCalledTimes(1)
    expect(vi.mocked(yenile).mock.calls[0]?.[1]).toEqual({ yollar: [], tum: true })
  })
})

describe('bildirim kuyruğu', () => {
  const bildirimIsleri = async () =>
    (await payload.find({ collection: 'payload-jobs', where: { taskSlug: { equals: 'bildirimGonder' } }, pagination: false, depth: 0, overrideAccess: true })).totalDocs

  it('işaretli duyuru yayınlanınca iş kuyruğa girer; taslak, seed ve işaretsiz duyuru girmez', async () => {
    const once = await bildirimIsleri()
    await duyuruOlustur({ sendNotification: true }) // taslak
    await duyuruOlustur({ sendNotification: false }, { yayinla: true })
    await duyuruOlustur({ sendNotification: true }, { yayinla: true, context: { seed: true, disableRevalidate: true } })
    await duyuruOlustur({ sendNotification: true }, { yayinla: true, context: { fromJob: true } })
    expect(await bildirimIsleri()).toBe(once)

    await duyuruOlustur({ sendNotification: true }, { yayinla: true })
    expect(await bildirimIsleri()).toBe(once + 1)
  })
})

describe('zamanlanmış yayın', () => {
  it('schedulePublish işi çalışınca taslak kaydı yayımlar ve yenileme tetiklenir', async () => {
    const d = await duyuruOlustur()
    expect((await duyuruOku(d.id))._status).toBe('draft')
    await payload.jobs.queue({
      task: 'schedulePublish',
      input: { type: 'publish', doc: { relationTo: 'announcements', value: String(d.id) } },
      waitUntil: new Date(Date.now() - 60_000),
    } as never)
    await payload.jobs.run({ queue: 'default' })
    expect((await duyuruOku(d.id))._status).toBe('published')
    expect(yenile).toHaveBeenCalled()
  })
})
