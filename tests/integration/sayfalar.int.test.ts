import { afterAll, beforeAll, describe, expect, it } from 'vitest'
import { etkiVerisiTopla } from '@/lib/etki-veri'
import * as q from '@/lib/queries'
import { kullaniciAl, kullaniciIle, payloadAl, type Payload, type TestKullanicisi } from './yardimci'

// Panelden yeni sayfalar: kısa ad ve blok kuralları, eski adresin yönlendirilmesi, taslağın gizliliği, liste bloklarının
// yenileme kapsamı (docs/12 → "Yeni sayfalar ve bloklar"). Yenileme çağrıları kapalıdır (`disableRevalidate`).
let payload: Payload
let editor: TestKullanicisi
const olusanlar: (number | string)[] = []
const BAGLAM = { disableRevalidate: true }
const TR = { dil: 'tr' } as const
let sayac = 0

beforeAll(async () => {
  payload = await payloadAl()
  editor = await kullaniciAl(payload, 'editor')
})

afterAll(async () => {
  for (const id of olusanlar) await payload.delete({ collection: 'pages', id, trash: true, overrideAccess: true, context: BAGLAM }).catch(() => null)
})

const baslik = { blockType: 'pageHero', title: 'Deneme başlığı', background: 'pattern' }
const metin = { blockType: 'quote', text: 'Deneme sözü' }

async function olustur(layout: Record<string, unknown>[], secenek: { yayinla?: boolean; slug?: string } = {}) {
  sayac++
  const kayit = (await payload.create({
    collection: 'pages',
    data: {
      title: `Bütünleşik sayfa ${sayac}`,
      slug: secenek.slug ?? `butunlesik-sayfa-${sayac}-${Date.now().toString(36)}`,
      layout,
      ...(secenek.yayinla ? { _status: 'published' } : {}),
    } as never,
    draft: !secenek.yayinla,
    locale: 'tr',
    context: BAGLAM,
    ...kullaniciIle(editor),
  })) as unknown as { id: number | string; slug: string }
  olusanlar.push(kayit.id)
  return kayit
}

const yayinla = (id: number | string, data: Record<string, unknown> = {}) =>
  payload.update({
    collection: 'pages',
    id,
    data: { _status: 'published', ...data } as never,
    locale: 'tr',
    context: BAGLAM,
    ...kullaniciIle(editor),
  })

async function hataIletisi(sozu: Promise<unknown>): Promise<string> {
  try {
    await sozu
  } catch (hata) {
    const e = hata as { data?: { errors?: { message?: string }[] }; message?: string }
    return [e.message, ...(e.data?.errors?.map((x) => x.message) ?? [])].join(' | ')
  }
  return ''
}

describe('kısa ad ve blok kuralları', () => {
  it('sitenin kendi sayfalarına ayrılmış kısa adlar kaydedilemez', async () => {
    for (const ad of ['programlar', 'bilesenler', 'admin', 'tr']) {
      const hata = await hataIletisi(olustur([baslik], { slug: ad }))
      expect(hata, ad).toMatch(/ayrılmıştır/)
    }
  })

  it('ilk blok sayfa başlığı değilse taslak kaydedilir ama yayın engellenir', async () => {
    const k = await olustur([metin, baslik])
    expect(await hataIletisi(yayinla(k.id))).toMatch(/ilk bloğu "Sayfa başlığı" olmalı/)
  })

  it('ikinci bir sayfa başlığı bloğu yayını engeller', async () => {
    const k = await olustur([baslik, metin, { ...baslik, title: 'İkinci başlık' }])
    expect(await hataIletisi(yayinla(k.id))).toMatch(/yalnızca bir "Sayfa başlığı"/)
  })

  it('aynı tonda art arda bloklar yalnızca uyarıdır: yayın engellenmez', async () => {
    const k = await olustur([baslik, metin, { blockType: 'quote', text: 'İkinci söz' }])
    await expect(yayinla(k.id)).resolves.toBeDefined()
  })
})

describe('adres ve görünürlük', () => {
  it('taslak sayfa ziyaretçiye görünmez, taslak kipinde görünür', async () => {
    const k = await olustur([baslik, metin])
    expect(await q.sayfa(k.slug, TR)).toBeNull()
    const onizleme = await q.sayfa(k.slug, { dil: 'tr', taslak: true })
    expect(onizleme?.tur).toBe('bulundu')
  })

  it('yayındaki sayfa DTO olarak gelir; kısa adı değişince eski adres yeni adrese yönlenir', async () => {
    const k = await olustur([baslik, metin], { yayinla: true })
    const ilk = await q.sayfa(k.slug, TR)
    expect(ilk?.tur).toBe('bulundu')
    if (ilk?.tur !== 'bulundu') return
    expect(ilk.sayfa.layout.map((b) => b.blockType)).toEqual(['pageHero', 'quote'])
    // Sayfaya ham alan sızmaz (sürüm, kimlik, kullanıcı)
    expect(Object.keys(ilk.sayfa).sort()).toEqual(['ceviriNotu', 'ceviriTamam', 'layout', 'previousSlugs', 'seo', 'slug', 'title'])

    const yeniAd = `${k.slug}-yeni`
    await yayinla(k.id, { slug: yeniAd })
    expect(await q.sayfa(k.slug, TR)).toEqual({ tur: 'yonlendir', slug: yeniAd })
    expect((await q.sayfa(yeniAd, TR))?.tur).toBe('bulundu')
    expect(await q.sayfa('olmayan-sayfa-adi', TR)).toBeNull()
  })

  it('çevirisi olmayan dilde başlık Türkçeye düşer ve çeviri notu çıkar', async () => {
    const k = await olustur([baslik, metin], { yayinla: true })
    const ar = await q.sayfa(k.slug, { dil: 'ar' })
    expect(ar?.tur).toBe('bulundu')
    if (ar?.tur !== 'bulundu') return
    expect(ar.sayfa.title.lang).toBe('tr')
    expect(ar.sayfa.ceviriNotu).toBe(true)
  })
})

describe('liste bloklarının yenileme kapsamı', () => {
  it('ders ve duyuru listesi bloğu taşıyan yayındaki sayfalar bulunur (Postgres blok sorgusu)', async () => {
    const dersSayfasi = await olustur([baslik, { blockType: 'lessonList', title: 'Dersler', limit: 3 }], { yayinla: true })
    const duyuruSayfasi = await olustur([baslik, { blockType: 'announcementList', title: 'Duyurular', limit: 3 }], { yayinla: true })
    const taslakDersSayfasi = await olustur([baslik, { blockType: 'lessonList', title: 'Taslak', limit: 3 }])
    const okuyucu = { payload }
    const belge = { id: 0, slug: 'x' }

    for (const hedef of ['lessons', 'calendar-notes', 'madrasas'] as const) {
      const veri = await etkiVerisiTopla(okuyucu, hedef, belge, null)
      expect(veri.dersListeSayfalari, hedef).toContain(dersSayfasi.slug)
      expect(veri.dersListeSayfalari, hedef).not.toContain(duyuruSayfasi.slug)
      // taslak sayfa sitede olmadığından yenilenecek adres değildir
      expect(veri.dersListeSayfalari, hedef).not.toContain(taslakDersSayfasi.slug)
    }
    const duyuru = await etkiVerisiTopla(okuyucu, 'announcements', belge, null)
    expect(duyuru.duyuruListeSayfalari).toContain(duyuruSayfasi.slug)
    expect(duyuru.duyuruListeSayfalari).not.toContain(dersSayfasi.slug)
    expect(duyuru.belirsiz).toBeUndefined()
  })
})
