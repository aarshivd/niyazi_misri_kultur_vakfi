import { describe, expect, it } from 'vitest'
import type { GezginAlan } from '@/lib/denetim/alan-gezgini'
import { denetle, enYuksekSeviye } from '@/lib/denetim/motor'
import type { Belge, Cozucu, KuralBaglami } from '@/lib/denetim/tipler'

const SIMDI = '2026-10-27T13:28:00.000Z'

const baglam = (ek: Partial<KuralBaglami> = {}): KuralBaglami => ({ dil: 'tr', simdi: SIMDI, yayindaki: null, ...ek })

const metin = (ad: string, enFazla: number, onerilen?: number, ek: Partial<GezginAlan> = {}): GezginAlan => ({
  name: ad,
  type: 'text',
  label: ad,
  maxLength: enFazla,
  localized: true,
  ...(onerilen !== undefined ? { admin: { custom: { onerilen } } } : {}),
  ...ek,
})

const kodlar = async (alanlar: GezginAlan[], veri: Belge, b: KuralBaglami = baglam(), digerDiller?: { veri: Belge; diller: string[] }) =>
  (await denetle({ alanlar, veri, baglam: b, ...(digerDiller ? { digerDiller } : {}) })).map((x) => `${x.seviye}:${x.kod}`)

describe('uzunluk ve satır sayısı', () => {
  const alanlar = [metin('title', 10, 6)]

  it('sınırın içinde temiz; önerilenin üstü uyarı; en fazlanın üstü engel', async () => {
    expect(await kodlar(alanlar, { title: 'abcde' })).toEqual([])
    expect(await kodlar(alanlar, { title: 'abcdefgh' })).toEqual(['uyari:uzunluk-onerilen'])
    expect(await kodlar(alanlar, { title: 'a'.repeat(11) })).toEqual(['engel:uzunluk-asildi'])
  })

  it('iletide alan etiketi, sınır ve şimdiki uzunluk geçer', async () => {
    const [b] = await denetle({ alanlar, veri: { title: 'a'.repeat(12) }, baglam: baglam() })
    expect(b?.mesaj).toContain('en fazla 10 karakter')
    expect(b?.mesaj).toContain('şu an 12')
    expect(b?.alan).toBe('title')
  })

  it('diğer dillerdeki taşma dil adıyla ve dil koduyla bildirilir', async () => {
    const sonuc = await denetle({ alanlar, veri: { title: 'tamam' }, baglam: baglam(), digerDiller: { veri: { title: { tr: 'tamam', en: 'b'.repeat(15) } }, diller: ['en', 'ar'] } })
    expect(sonuc).toHaveLength(1)
    expect(sonuc[0]).toMatchObject({ seviye: 'engel', dil: 'en' })
    expect(sonuc[0]?.mesaj).toContain('(English)')
  })

  it('dizi satır sayısı: en az, en fazla ve önerilen', async () => {
    const dizi: GezginAlan = { name: 'items', type: 'array', label: 'Kartlar', minRows: 2, maxRows: 4, admin: { custom: { onerilen: 3 } }, fields: [] }
    expect(await kodlar([dizi], { items: [{}] })).toEqual(['engel:satir-az'])
    expect(await kodlar([dizi], { items: [{}, {}, {}] })).toEqual([])
    expect(await kodlar([dizi], { items: [{}, {}, {}, {}] })).toEqual(['uyari:satir-onerilen'])
    expect(await kodlar([dizi], { items: [{}, {}, {}, {}, {}] })).toEqual(['engel:satir-cok'])
  })
})

describe('içerik kuralları (beş dil)', () => {
  const alanlar = [metin('title', 200), metin('slug', 200, undefined, { localized: false })]

  it('kesin ifade engel, bağlamsal ifade uyarı', async () => {
    expect(await kodlar(alanlar, { title: 'Bu ders herkese açık' })).toEqual(['engel:icerik-herkese-acik'])
    expect(await kodlar(alanlar, { title: 'Ücretsiz kitap dağıtımı' })).toEqual(['uyari:icerik-baglamsal-ucretsiz'])
    expect(await kodlar(alanlar, { title: 'Güzel bir ders' })).toEqual([])
  })

  it('tam kelime eşleşir: "Bayram" cinsiyet kelimesi sayılmaz', async () => {
    expect(await kodlar(alanlar, { title: 'Bayram programı' })).toEqual([])
  })

  it('kısa ad alanı denetlenmez', async () => {
    expect(await kodlar(alanlar, { title: 'Temiz', slug: 'herkese-acik' })).toEqual([])
  })

  it('her dilin kendi listesi: İngilizce yasak ifade İngilizce taslakta engel', async () => {
    const sonuc = await denetle({
      alanlar,
      veri: { title: 'Temiz' },
      baglam: baglam(),
      digerDiller: { veri: { title: { tr: 'Temiz', en: 'Open to everyone', ar: 'مفتوح للجميع' } }, diller: ['en', 'ar'] },
    })
    expect(sonuc.map((b) => `${b.dil}:${b.kod}`).sort()).toEqual(['ar:icerik-herkese-acik', 'en:icerik-herkese-acik'])
    expect(sonuc.every((b) => b.seviye === 'engel')).toBe(true)
  })

  it('metne yazılmış koordinat çifti ve harita bağlantısı engeldir; ileti değeri tekrarlamaz', async () => {
    const k = await denetle({ alanlar, veri: { title: 'Konum 38.42597, 38.36257 burada' }, baglam: baglam() })
    expect(k.map((b) => `${b.seviye}:${b.kod}`)).toEqual(['engel:icerik-koordinat'])
    expect(k[0]?.mesaj).not.toContain('38.42597')
    const h = await denetle({ alanlar, veri: { title: 'Bkz https://maps.app.goo.gl/abc123' }, baglam: baglam() })
    expect(h.map((b) => b.kod)).toEqual(['icerik-harita-baglantisi'])
    expect(h[0]?.mesaj).not.toContain('maps.app.goo.gl')
    // "1.500" gibi binlik ayırıcılar koordinat sayılmaz
    expect(await kodlar(alanlar, { title: 'Salon 1.500 kişilik' })).toEqual([])
  })

  it('zengin metin düğümlerindeki metin ve bağlantı adresi de denetlenir', async () => {
    const zengin: GezginAlan = { name: 'content', type: 'richText', label: 'Metin', localized: true }
    const lexical = (...cocuklar: unknown[]) => ({ root: { type: 'root', children: [{ type: 'paragraph', children: cocuklar }] } })
    expect(await kodlar([zengin], { content: lexical({ type: 'text', text: 'Erkekler için özel ders' }) })).toEqual(['engel:icerik-cinsiyet-kitle'])
    expect(
      await kodlar([zengin], { content: lexical({ type: 'link', fields: { linkType: 'custom', url: 'https://www.google.com/maps/@38.4,38.3' }, children: [{ type: 'text', text: 'harita' }] }) }),
    ).toContain('engel:icerik-harita-baglantisi')
    expect(await kodlar([zengin], { content: lexical({ type: 'text', text: 'Sıradan metin' }) })).toEqual([])
  })
})

describe('görsel, ilişki, adres (çözümleyici ile)', () => {
  const gorsel: GezginAlan = { name: 'cover', type: 'upload', relationTo: 'media', label: 'Kapak', admin: { custom: { gorselKullanimi: 'kart' } } }
  const kucuk: Cozucu = { medya: async () => ({ genislik: 600, yukseklik: 400, svg: false, paket: false }) }

  it('küçük görsel değiştiyse engel; yayındakiyle aynıysa uyarı; paket görseli ve çözümleyicisiz durum atlanır', async () => {
    expect(await kodlar([gorsel], { cover: 7 }, baglam({ cozucu: kucuk }))).toEqual(['engel:gorsel-kucuk'])
    expect(await kodlar([gorsel], { cover: 7 }, baglam({ cozucu: kucuk, yayindaki: { cover: 7 } }))).toEqual(['uyari:gorsel-kucuk'])
    expect(await kodlar([gorsel], { cover: 7 }, baglam({ cozucu: { medya: async () => ({ genislik: 600, yukseklik: 400, svg: false, paket: true }) } }))).toEqual([])
    expect(await kodlar([gorsel], { cover: 7 }, baglam())).toEqual([])
  })

  it('önerilenin altı ama en azın üstü görsel uyarıdır', async () => {
    const orta: Cozucu = { medya: async () => ({ genislik: 1000, yukseklik: 700, svg: false, paket: false }) }
    expect(await kodlar([gorsel], { cover: 7 }, baglam({ cozucu: orta }))).toEqual(['uyari:gorsel-onerilen-alti'])
  })

  it('yayında olmayan ilişki seçimi: değiştiyse engel, aynıysa uyarı', async () => {
    const iliski: GezginAlan = { name: 'madrasa', type: 'relationship', relationTo: 'madrasas', label: 'Medrese', admin: { custom: { iliskiYayinda: 'medrese' } } }
    const yok: Cozucu = { yayinda: async () => false }
    expect(await kodlar([iliski], { madrasa: 3 }, baglam({ cozucu: yok }))).toEqual(['engel:iliski-yayinda-degil'])
    expect(await kodlar([iliski], { madrasa: 3 }, baglam({ cozucu: yok, yayindaki: { madrasa: 3 } }))).toEqual(['uyari:iliski-yayinda-degil'])
    expect(await kodlar([iliski], { madrasa: 3 }, baglam({ cozucu: { yayinda: async () => true } }))).toEqual([])
  })

  it('iç adres: yayında olmayan duyuru değişince engel, değişmeden uyarı; tanınmayan parametre uyarı', async () => {
    const adres: GezginAlan = { name: 'link', type: 'text', label: 'Bağlantı', admin: { custom: { icAdres: { disAdres: false } } } }
    const cozucu: Cozucu = { adresKumeleri: async () => ({ yayindakiDuyurular: new Set(['var']) }) }
    expect(await kodlar([adres], { link: '/duyurular/yok' }, baglam({ cozucu }))).toEqual(['engel:adres-hedef-yok'])
    expect(await kodlar([adres], { link: '/duyurular/yok' }, baglam({ cozucu, yayindaki: { link: '/duyurular/yok' } }))).toEqual(['uyari:adres-hedef-yok'])
    expect(await kodlar([adres], { link: '/duyurular/var' }, baglam({ cozucu }))).toEqual([])
    expect(await kodlar([adres], { link: '/programlar?bilinmeyen=1' }, baglam({ cozucu }))).toEqual(['uyari:adres-parametre'])
    expect(await kodlar([adres], { link: 'https://evil.example' }, baglam({ cozucu }))).toEqual(['engel:adres-dis'])
  })

  it('zengin metindeki yayında olmayan iç bağlantı engeldir', async () => {
    const zengin: GezginAlan = { name: 'content', type: 'richText', label: 'Metin' }
    const baglanti = { root: { type: 'root', children: [{ type: 'paragraph', children: [{ type: 'link', fields: { linkType: 'internal', doc: { relationTo: 'pages', value: 9 } }, children: [{ type: 'text', text: 'sayfa' }] }] }] } }
    expect(await kodlar([zengin], { content: baglanti }, baglam({ cozucu: { yayinda: async () => false } }))).toEqual(['engel:baglanti-yayinda-degil'])
    expect(await kodlar([zengin], { content: baglanti }, baglam({ cozucu: { yayinda: async () => true } }))).toEqual([])
  })

  it('çözümleyici hata verirse yanlış bulgu üretilmez', async () => {
    const hatali: Cozucu = {
      medya: async () => {
        throw new Error('db')
      },
    }
    expect(await kodlar([gorsel], { cover: 7 }, baglam({ cozucu: hatali }))).toEqual([])
  })
})

describe('kayda özel kurallar ve özet', () => {
  it('kayıt adına göre kural çalışır; birleşik veri kurala verilir', async () => {
    const sonuc = await denetle({
      alanlar: [],
      veri: {},
      birlesikVeri: { messageTemplate: 'Merhaba {program} {yanlis}' },
      kayit: 'contact-points',
      baglam: baglam(),
    })
    expect(sonuc.map((b) => `${b.seviye}:${b.kod}`)).toEqual(['engel:mesaj-sablonu'])
  })

  it('tanınmayan kayıt adında kural yok', async () => {
    expect(await denetle({ alanlar: [], veri: {}, kayit: 'users', baglam: baglam() })).toEqual([])
  })

  it('enYuksekSeviye', () => {
    const b = (seviye: 'engel' | 'uyari' | 'bilgi') => ({ seviye, kod: 'x', mesaj: 'm' })
    expect(enYuksekSeviye([])).toBe('temiz')
    expect(enYuksekSeviye([b('bilgi')])).toBe('temiz')
    expect(enYuksekSeviye([b('bilgi'), b('uyari')])).toBe('uyari')
    expect(enYuksekSeviye([b('uyari'), b('engel'), b('bilgi')])).toBe('engel')
  })
})
