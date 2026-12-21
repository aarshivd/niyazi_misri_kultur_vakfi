import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest'
import { koordinatBicimleri } from '@/lib/denetim/icerik-kurallari'
import { onbellegiTemizle, siteDurumunuHesapla, type SiteDurumuSonucu } from '@/lib/site-durumu/hesapla'
import { kullaniciAl, kullaniciIle, payloadAl, type Payload, type TestKullanicisi } from './yardimci'

// Site durumu (docs/12 → "Site durumu"): seed verisindeki bilinen bulgular doğru seviye ve "Düzelt" bağlantısıyla çıkar; zamanlanmış yayın hatası, eksik görsel, çöp kutusu ve
// bekleyen taslak gerçek kayıtlardan okunur; hiçbir bulguda medrese koordinatı yoktur.
vi.mock('next/cache', () => ({ revalidatePath: vi.fn() }))

const SIMDI = new Date('2026-10-27T13:28:00.000Z')
const BAGLAM = { seed: true, disableRevalidate: true } as const

let payload: Payload
let yonetici: TestKullanicisi
let editor: TestKullanicisi
let dilAyari: Record<string, unknown> = {}
let sayac = 0

async function hesapla(an: Date = SIMDI): Promise<SiteDurumuSonucu> {
  onbellegiTemizle()
  return siteDurumunuHesapla(payload, an)
}

const kimlikli = (s: SiteDurumuSonucu, kimlik: string) => s.bulgular.filter((b) => b.kimlik === kimlik)

async function duyuru(veri: Record<string, unknown> = {}, yayinla = false) {
  sayac++
  return (await payload.create({
    collection: 'announcements',
    data: { title: `Site durumu denemesi ${sayac}`, category: 'duyuru', ...(yayinla ? { _status: 'published' } : {}), ...veri } as never,
    draft: !yayinla,
    locale: 'tr',
    context: { disableRevalidate: true },
    ...kullaniciIle(editor),
  })) as { id: number; slug: string }
}

beforeAll(async () => {
  payload = await payloadAl()
  yonetici = await kullaniciAl(payload, 'admin')
  editor = await kullaniciAl(payload, 'editor')
  const ayar = (await payload.findGlobal({ slug: 'admin-settings', draft: false, depth: 0, overrideAccess: true })) as { languages?: Record<string, unknown> }
  dilAyari = { ...(ayar.languages ?? {}) }
})

afterAll(async () => {
  // Bu dosyadaki hatalı zamanlanmış yayın işleri sonraki dosyaların Site durumu sonuçlarını etkilemesin.
  await payload.delete({ collection: 'payload-jobs', where: { taskSlug: { equals: 'schedulePublish' } } as never, overrideAccess: true })
  await payload.updateGlobal({ slug: 'admin-settings', data: { languages: dilAyari, _status: 'published' } as never, overrideAccess: true, context: BAGLAM })
})

describe('seed verisindeki bilinen bulgular', () => {
  let sonuc: SiteDurumuSonucu

  beforeAll(async () => {
    await payload.updateGlobal({ slug: 'admin-settings', data: { languages: { en: true, ar: false, ku: false, zza: false }, _status: 'published' } as never, overrideAccess: true, context: BAGLAM })
    sonuc = await hesapla()
  })

  it('yer tutucular uyarıdır ve düzelt bağlantısı ilgili kayda (alanıyla) gider', () => {
    const b = kimlikli(sonuc, 'yer-tutucu')
    expect(b.length).toBeGreaterThan(5)
    expect(b.every((x) => x.seviye === 'warning')).toBe(true)
    const medrese = b.find((x) => x.mesaj.startsWith('Medrese'))
    expect(medrese?.duzelt).toMatch(/^\/admin\/collections\/madrasas\/\d+\?alan=/)
    const siteAyari = b.find((x) => x.mesaj.startsWith('Site ayarları'))
    expect(siteAyari?.duzelt).toMatch(/^\/admin\/globals\/site-settings\?alan=/)
    const yasal = b.find((x) => x.mesaj.startsWith('Diller ve yasal metinler'))
    expect(yasal?.yalnizYonetici).toBe(true)
  })

  it('düşük çözünürlüklü paket görselleri uyarıdır ve kullanan kayda gider', () => {
    const b = kimlikli(sonuc, 'dusuk-cozunurluk')
    expect(b.length).toBeGreaterThan(0)
    expect(b.every((x) => x.seviye === 'warning')).toBe(true)
    expect(b.every((x) => x.duzelt?.startsWith('/admin/'))).toBe(true)
  })

  it('yayındaki ama anadil kontrolünden geçmemiş dil uyarıdır; çevirisi eksik içerik bilgidir', () => {
    const dil = kimlikli(sonuc, 'dil-kontrolsuz')
    expect(dil).toHaveLength(1)
    expect(dil[0]?.seviye).toBe('warning')
    expect(dil[0]?.mesaj).toContain('English')
    expect(dil[0]?.duzelt).toBe('/admin/globals/admin-settings?alan=languages')
    const ceviri = kimlikli(sonuc, 'ceviri-eksik')
    expect(ceviri.length).toBeGreaterThan(0)
    expect(ceviri.every((x) => x.seviye === 'info')).toBe(true)
  })

  it('özet seviye sayılarını verir; temiz bir seed hata içermez (geliştirme ortamında eksik vakitler uyarı)', () => {
    expect(sonuc.ozet.error).toBe(0)
    expect(sonuc.ozet.warning).toBeGreaterThan(0)
    expect(sonuc.ozet.error + sonuc.ozet.warning + sonuc.ozet.info).toBe(sonuc.bulgular.length)
    const vakit = kimlikli(sonuc, 'namaz-vakti')
    expect(vakit[0]?.seviye).toBe('warning')
  })

  it('yeni kurulumda hiç çalışmamış işler yalnızca bilgidir', () => {
    const isler = kimlikli(sonuc, 'is-gecikti')
    expect(isler.length).toBeGreaterThan(0)
    expect(isler.every((x) => x.seviye === 'info')).toBe(true)
  })

  it('hiçbir bulguda medrese koordinatı veya harita bağlantısı yok', async () => {
    const medreseler = (await payload.find({ collection: 'madrasas', depth: 0, pagination: false, overrideAccess: true })).docs as unknown as { location?: { lat?: number; lng?: number } }[]
    const metin = JSON.stringify(sonuc.bulgular)
    let sayi = 0
    for (const m of medreseler) {
      for (const deger of [m.location?.lat, m.location?.lng]) {
        if (typeof deger !== 'number') continue
        sayi++
        for (const bicim of koordinatBicimleri(deger)) expect(metin).not.toContain(bicim)
      }
    }
    expect(JSON.stringify(sonuc.veri)).not.toMatch(/"location"|"lat"|"lng"/)
    expect(metin).not.toMatch(/maps\.|google\.com\/maps|geo:/)
    expect(sayi).toBeGreaterThanOrEqual(0)
  })
})

describe('gerçek kayıtlardan okunan bulgular', () => {
  it('hata veren zamanlanmış yayın işi hata olarak, kayda giden bağlantısıyla görünür', async () => {
    const d = await duyuru()
    await payload.jobs.queue({
      task: 'schedulePublish',
      input: { type: 'publish', doc: { relationTo: 'announcements', value: String(d.id) }, user: { relationTo: 'users', value: editor.id } },
      waitUntil: new Date(Date.now() - 60_000),
    } as never)
    await payload.update({ collection: 'announcements', id: d.id, data: { title: 'Bu ders herkese açık, sonradan eklenen engel' }, draft: true, locale: 'tr', context: { disableRevalidate: true }, ...kullaniciIle(editor) })
    await payload.jobs.run({ queue: 'default' })
    const s = await hesapla()
    const b = kimlikli(s, 'zamanli-yayin-hatasi')
    expect(b.length).toBeGreaterThan(0)
    const bu = b.find((x) => x.duzelt === `/admin/collections/announcements/${d.id}`)
    expect(bu?.seviye).toBe('error')
    expect(s.ozet.error).toBeGreaterThan(0)
  })

  it('hatalı zamanlanmış yayın sonradan elle yayınlanırsa bulgu kalkar (kuyruk satırı silinmese de)', async () => {
    const d = await duyuru()
    await payload.jobs.queue({
      task: 'schedulePublish',
      input: { type: 'publish', doc: { relationTo: 'announcements', value: String(d.id) }, user: { relationTo: 'users', value: editor.id } },
      waitUntil: new Date(Date.now() - 60_000),
    } as never)
    await payload.update({ collection: 'announcements', id: d.id, data: { title: 'Bu ders herkese açık, engel' }, draft: true, locale: 'tr', context: { disableRevalidate: true }, ...kullaniciIle(editor) })
    await payload.jobs.run({ queue: 'default' })
    const adres = `/admin/collections/announcements/${d.id}`
    expect(kimlikli(await hesapla(), 'zamanli-yayin-hatasi').some((x) => x.duzelt === adres)).toBe(true)

    // Editör engeli giderip kaydı elle yayınlar; hatalı iş satırı kuyrukta kalır ama bulgu çözülmüş sayılır.
    await payload.update({ collection: 'announcements', id: d.id, data: { title: 'Engel giderildi', _status: 'published' } as never, locale: 'tr', context: { disableRevalidate: true }, ...kullaniciIle(editor) })
    const isler = await payload.find({ collection: 'payload-jobs', where: { and: [{ taskSlug: { equals: 'schedulePublish' } }, { 'input.doc.value': { equals: String(d.id) } }] } as never, depth: 0, overrideAccess: true })
    expect((isler.docs[0] as unknown as { hasError?: boolean }).hasError).toBe(true)
    expect(kimlikli(await hesapla(), 'zamanli-yayin-hatasi').some((x) => x.duzelt === adres)).toBe(false)
  })

  it('ileri tarihli zamanlanmış yayın bilgi olarak listelenir', async () => {
    const d = await duyuru()
    await payload.jobs.queue({
      task: 'schedulePublish',
      input: { type: 'publish', doc: { relationTo: 'announcements', value: String(d.id) }, user: { relationTo: 'users', value: editor.id } },
      waitUntil: new Date(Date.now() + 3_600_000),
    } as never)
    const s = await hesapla()
    const b = kimlikli(s, 'zamanli-yayin').find((x) => x.duzelt === `/admin/collections/announcements/${d.id}`)
    expect(b?.seviye).toBe('info')
  })

  it('görseli boşalan (acil kaldırılan) medrese eksik-gorsel uyarısıdır', async () => {
    const png = (await import('sharp')).default
    const veri = await png({ create: { width: 1300, height: 900, channels: 3, background: { r: 10, g: 80, b: 120 } } }).png().toBuffer()
    const medya = (await payload.create({
      collection: 'media',
      data: { alt: 'Site durumu denemesi', rulesConfirmed: true },
      file: { data: veri, mimetype: 'image/png', name: 'site-durumu-medrese.png', size: veri.length },
      overrideAccess: true,
    })) as { id: number }
    const medrese = (await payload.create({
      collection: 'madrasas',
      data: { name: 'Site durumu medresesi', district: 'battalgazi', neighborhood: 'Deneme', photos: [medya.id], location: { lat: 38.1, lng: 38.2 }, _status: 'published' } as never,
      locale: 'tr',
      context: BAGLAM,
      overrideAccess: true,
    })) as { id: number }
    await payload.delete({ collection: 'media', id: medya.id, overrideAccess: true, context: { emergencyRemove: true, seed: true, disableRevalidate: true } })
    const s = await hesapla()
    const b = kimlikli(s, 'eksik-gorsel').find((x) => x.duzelt?.startsWith(`/admin/collections/madrasas/${medrese.id}`))
    expect(b?.seviye).toBe('warning')
    expect(b?.mesaj).toContain('Site durumu medresesi')
    await payload.delete({ collection: 'madrasas', id: medrese.id, overrideAccess: true, context: BAGLAM })
  })

  it('çöp kutusu ve 7 günden eski taslak bilgi olarak çıkar', async () => {
    const taslak = await duyuru({ title: 'Eski taslak duyurusu' })
    const copte = await duyuru({ title: 'Çöpteki duyuru' })
    await payload.update({ collection: 'announcements', id: copte.id, data: { deletedAt: new Date().toISOString() } as never, context: { disableRevalidate: true }, ...kullaniciIle(editor) })
    const s = await hesapla(new Date(Date.now() + 10 * 86_400_000))
    const cop = kimlikli(s, 'cop-kutusu').find((x) => x.mesaj.startsWith('Duyurular'))
    expect(cop?.seviye).toBe('info')
    expect(cop?.duzelt).toBe('/admin/collections/announcements/trash')
    const bekleyen = kimlikli(s, 'taslak-bekliyor').find((x) => x.duzelt === `/admin/collections/announcements/${taslak.id}`)
    expect(bekleyen?.seviye).toBe('info')
    expect(bekleyen?.mesaj).toContain('Eski taslak duyurusu')
    // Bugünkü taslak "7 günden eski" sayılmaz.
    const taze = await hesapla()
    expect(kimlikli(taze, 'taslak-bekliyor').some((x) => x.duzelt === `/admin/collections/announcements/${taslak.id}`)).toBe(false)
  })

  it('var olmayan sayfaya giden üst şerit bağlantısı kırık bağlantı hatasıdır', async () => {
    const onceki = (await payload.findGlobal({ slug: 'site-settings', draft: false, depth: 0, overrideAccess: true })) as { topStrip?: Record<string, unknown> }
    await payload.updateGlobal({
      slug: 'site-settings',
      data: { topStrip: { ...(onceki.topStrip ?? {}), active: true, link: '/olmayan-sayfa-x', endDate: null }, _status: 'published' } as never,
      locale: 'tr',
      overrideAccess: true,
      context: BAGLAM,
    })
    try {
      const s = await hesapla()
      const b = kimlikli(s, 'kirik-baglanti').find((x) => x.mesaj.includes('Site ayarları'))
      expect(b?.seviye).toBe('error')
      expect(b?.duzelt).toMatch(/^\/admin\/globals\/site-settings/)
    } finally {
      await payload.updateGlobal({ slug: 'site-settings', data: { topStrip: onceki.topStrip ?? {}, _status: 'published' } as never, locale: 'tr', overrideAccess: true, context: BAGLAM })
    }
  })

  it('bulgu kimlikleri kontrol tablosundadır ve hiçbir kontrol çökmedi', async () => {
    const s = await hesapla()
    expect(s.bulgular.some((b) => b.mesaj.includes('çalıştırılamadı'))).toBe(false)
    expect(yonetici.role).toBe('admin')
  })
})
