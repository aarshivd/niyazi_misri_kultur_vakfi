import { afterAll, beforeAll, describe, expect, it } from 'vitest'
import { digerDuyurular, duyuru, duyuruListesi } from '@/lib/queries'
import { payloadAl, type Payload } from './yardimci'

// Duyurular okuyucuları (docs/04-sayfalar/06-duyurular.md): taslak ziyaretçiye görünmez, eski kısa ad yeni adrese yönlenir,
// zengin metindeki iç bağlantı kaydın güncel kısa adına çözülür (görev 07'den devreden madde). Kendi kayıtlarını oluşturur ve siler.

const BAGLAM = { disableRevalidate: true, seed: true }
const TR = { dil: 'tr' as const }

let payload: Payload
const olusanlar: (number | string)[] = []

const metinDugumu = (metin: string) => ({ type: 'text', text: metin, format: 0, detail: 0, mode: 'normal', style: '', version: 1 })
const paragraf = (...cocuklar: unknown[]) => ({ type: 'paragraph', version: 1, direction: 'ltr', format: '', indent: 0, children: cocuklar })
const lexical = (...bloklar: unknown[]) => ({ root: { type: 'root', version: 1, direction: 'ltr', format: '', indent: 0, children: bloklar } })

async function olustur(veri: Record<string, unknown>, yayinla: boolean) {
  const kayit = (await payload.create({
    collection: 'announcements',
    data: { category: 'duyuru', ...(yayinla ? { _status: 'published' } : {}), ...veri } as never,
    draft: !yayinla,
    locale: 'tr',
    overrideAccess: true,
    context: BAGLAM,
  })) as unknown as { id: number | string; slug: string }
  olusanlar.push(kayit.id)
  return kayit
}

let yayinda: { id: number | string; slug: string }
let taslak: { id: number | string; slug: string }
let baglantili: { id: number | string; slug: string }

beforeAll(async () => {
  payload = await payloadAl()
  yayinda = await olustur({ title: 'Okuyucu denemesi yayında', excerpt: 'Kısa özet', publishedAt: '2026-10-28T12:00:00.000Z', content: lexical(paragraf(metinDugumu('Gövde metni.'))) }, true)
  taslak = await olustur({ title: 'Okuyucu denemesi taslak', publishedAt: '2026-10-29T12:00:00.000Z' }, false)
  baglantili = await olustur(
    {
      title: 'Okuyucu denemesi bağlantılı',
      publishedAt: '2026-10-27T12:00:00.000Z',
      content: lexical(
        paragraf({
          type: 'link',
          version: 3,
          direction: 'ltr',
          format: '',
          indent: 0,
          fields: { linkType: 'internal', newTab: false, doc: { relationTo: 'announcements', value: yayinda.id } },
          children: [metinDugumu('yayındaki duyuru')],
        }),
      ),
    },
    true,
  )
})

afterAll(async () => {
  for (const id of olusanlar) await payload.delete({ collection: 'announcements', id, overrideAccess: true, context: BAGLAM })
})

describe('taslak duyuru', () => {
  it('ziyaretçi okuyucularında görünmez; taslak kipinde görünür', async () => {
    const liste = await duyuruListesi(TR, 60)
    expect(liste.map((d) => d.slug)).toContain(yayinda.slug)
    expect(liste.map((d) => d.slug)).not.toContain(taslak.slug)
    expect(await duyuru(taslak.slug, TR)).toBeNull()
    expect((await digerDuyurular(yayinda.slug, TR, 60)).map((d) => d.slug)).not.toContain(taslak.slug)

    const taslakKipi = { dil: 'tr' as const, taslak: true }
    expect((await duyuruListesi(taslakKipi, 60)).map((d) => d.slug)).toContain(taslak.slug)
    expect((await duyuru(taslak.slug, taslakKipi))?.tur).toBe('bulundu')
  })
})

describe('duyuruListesi ve digerDuyurular', () => {
  it('kart verisi gövde, özet bilgi kutusu ve program taşımaz; yayın tarihine göre yeniden eskiye', async () => {
    const liste = await duyuruListesi(TR, 60)
    for (const d of liste) {
      expect(d.content).toBeNull()
      expect(d.summary).toEqual({ deadline: null, term: null, place: null, phone: null })
      expect(d.programKey).toBeNull()
      expect(d.madrasa).toBeNull()
    }
    const tarihler = liste.map((d) => d.publishedAt ?? '')
    expect(tarihler).toEqual([...tarihler].sort().reverse())
  })

  it('sınır uygulanır; diğer duyurular verilen duyuruyu içermez', async () => {
    expect((await duyuruListesi(TR, 2)).length).toBeLessThanOrEqual(2)
    const diger = await digerDuyurular(yayinda.slug, TR, 3)
    expect(diger.length).toBeLessThanOrEqual(3)
    expect(diger.map((d) => d.slug)).not.toContain(yayinda.slug)
  })
})

describe('duyuru ayrıntısı', () => {
  it('gövde ağaç olarak gelir, Türkçede çeviri notu yoktur', async () => {
    const sonuc = await duyuru(yayinda.slug, TR)
    expect(sonuc?.tur).toBe('bulundu')
    if (sonuc?.tur !== 'bulundu') return
    expect(sonuc.duyuru.content?.text).toEqual([{ tur: 'paragraf', cocuklar: [{ tur: 'metin', metin: 'Gövde metni.', kalin: false, italik: false }] }])
    expect(sonuc.duyuru.ceviriNotu).toBe(false)
  })

  it('çevirisi tamamlanmamış dilde çeviri notu çıkar ve gövde Türkçe gelir', async () => {
    const sonuc = await duyuru(yayinda.slug, { dil: 'en' })
    expect(sonuc?.tur).toBe('bulundu')
    if (sonuc?.tur !== 'bulundu') return
    expect(sonuc.duyuru.content?.lang).toBe('tr')
    expect(sonuc.duyuru.ceviriNotu).toBe(true)
  })

  it('zengin metindeki iç bağlantı kaydın kısa adına çözülür (görev 07 devreden madde)', async () => {
    const sonuc = await duyuru(baglantili.slug, TR)
    expect(sonuc?.tur).toBe('bulundu')
    if (sonuc?.tur !== 'bulundu') return
    const paragraf = (sonuc.duyuru.content?.text as { tur: string; cocuklar: { tur: string; href?: string; dis?: boolean }[] }[])[0]!
    const baglanti = paragraf.cocuklar.find((c) => c.tur === 'baglanti')
    expect(baglanti, 'iç bağlantı düz metne düştü: populate kaydın kısa adını getirmiyor').toBeTruthy()
    expect(baglanti).toMatchObject({ href: `/duyurular/${yayinda.slug}`, dis: false })
  })

  it('kısa adı değişen duyurunun eski adresi yeni adrese yönlenir', async () => {
    const eskiAd = yayinda.slug
    const yeniAd = `${eskiAd}-yeni`
    await payload.update({ collection: 'announcements', id: yayinda.id, data: { slug: yeniAd, _status: 'published' } as never, locale: 'tr', overrideAccess: true, context: BAGLAM })
    yayinda = { ...yayinda, slug: yeniAd }

    expect(await duyuru(eskiAd, TR)).toEqual({ tur: 'yonlendir', slug: yeniAd })
    expect((await duyuru(yeniAd, TR))?.tur).toBe('bulundu')
    expect(await duyuru('hic-bir-zaman-olmadi', TR)).toBeNull()

    // Bağlantı da güncel adı gösterir.
    const sonuc = await duyuru(baglantili.slug, TR)
    if (sonuc?.tur !== 'bulundu') throw new Error('bağlantılı duyuru bulunamadı')
    const baglanti = (sonuc.duyuru.content?.text as { cocuklar: { tur: string; href?: string }[] }[])[0]!.cocuklar.find((c) => c.tur === 'baglanti')
    expect(baglanti?.href).toBe(`/duyurular/${yeniAd}`)
  })
})
