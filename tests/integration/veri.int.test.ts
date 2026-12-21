import { beforeAll, describe, expect, it } from 'vitest'
import { koordinatBicimleri } from '@/lib/denetim/icerik-kurallari'
import * as q from '@/lib/queries'
import { kullaniciAl, kullaniciIle, payloadAl, type Payload, type TestKullanicisi } from './yardimci'

// docs/02 → "Veri erişimi", docs/06 → "Herkese açık veri dönüştürücüleri"

let payload: Payload
let editor: TestKullanicisi
let yonetici: TestKullanicisi

beforeAll(async () => {
  payload = await payloadAl()
  editor = await kullaniciAl(payload, 'editor')
  yonetici = await kullaniciAl(payload, 'admin')
})

const TR = { dil: 'tr' } as const
const YASAK_ANAHTARLAR = ['location', 'lat', 'lng', 'coordinates']

function anahtarlar(deger: unknown, bulunan = new Set<string>()): Set<string> {
  if (Array.isArray(deger)) deger.forEach((d) => anahtarlar(d, bulunan))
  else if (deger && typeof deger === 'object') {
    for (const [a, d] of Object.entries(deger)) {
      bulunan.add(a)
      anahtarlar(d, bulunan)
    }
  }
  return bulunan
}

async function seedKoordinatlari(): Promise<string[]> {
  const medreseler = await payload.find({ collection: 'madrasas', depth: 0, pagination: false, overrideAccess: true })
  return medreseler.docs.flatMap((m) => {
    const konum = (m as { location?: { lat?: number | null; lng?: number | null } }).location
    return [konum?.lat, konum?.lng].flatMap((s) => (typeof s === 'number' ? koordinatBicimleri(s) : []))
  })
}

describe('herkese açık okumalar konum içermez', () => {
  it('bütün sorgu çıktılarında (5 dil) konum anahtarı ve seed koordinatı yok', async () => {
    const koordinatlar = await seedKoordinatlari()
    expect(koordinatlar.length).toBeGreaterThan(10)
    for (const dil of ['tr', 'en', 'ar', 'ku', 'zza'] as const) {
      const o = { dil }
      const cikti = {
        medreseler: await q.medreseler(o),
        dersler: await q.dersler(o),
        duyurular: await q.duyurular(o),
        programlar: await q.programlar(o),
        iletisim: await q.iletisimNoktalari(o),
        ayarlar: await q.siteAyarlari(o),
        gorunum: await q.gorunum(o),
        vakfimiz: await q.vakfimizSayfasi(o),
        risale: await q.risaleSayfasi(o),
      }
      const json = JSON.stringify(cikti)
      const bulunan = anahtarlar(cikti)
      for (const a of YASAK_ANAHTARLAR) expect(bulunan.has(a), `${dil}: ${a}`).toBe(false)
      for (const k of koordinatlar) expect(json.includes(k), `${dil}: koordinat`).toBe(false)
    }
  })

  it('medreseler yedi kayıt döner; hasLocation var, konum yok', async () => {
    const liste = await q.medreseler(TR)
    expect(liste).toHaveLength(7)
    expect(liste.every((m) => m.hasLocation)).toBe(true)
    expect(liste.map((m) => m.slug)).toContain('merkez')
    const merkez = await q.medrese('merkez', TR)
    expect(merkez?.photos.length).toBeGreaterThan(0)
    expect(merkez?.photos[0]?.url).toMatch(/^\/api\/media\/file\//)
  })

  it('Site ayarlarında vakıf merkezi yalnızca ilçe-mahalle ve hasLocation ile gelir', async () => {
    const ayarlar = await q.siteAyarlari(TR)
    expect(ayarlar.headquarters).toMatchObject({ slug: 'merkez', district: 'battalgazi', hasLocation: true })
    expect(ayarlar.topStrip.active).toBe(true)
  })
})

describe('yayımlanmamış kayıt asla gelmez', () => {
  it('taslak duyuru, medrese, eser ve sayfa herkese açık sorgularda yok; taslak kipinde var', async () => {
    const tr = (ad: string) => ({ tr: ad })
    void tr
    const duyuru = await payload.create({ collection: 'announcements', data: { title: 'Gizli taslak duyuru', category: 'duyuru' } as never, draft: true, ...kullaniciIle(editor) })
    const medrese = await payload.create({
      collection: 'madrasas',
      data: { name: 'Gizli taslak medrese', district: 'battalgazi', neighborhood: 'X', slug: 'gizli-taslak-medrese' } as never,
      draft: true,
      ...kullaniciIle(editor),
    })
    const eser = await payload.create({ collection: 'works', data: { name: 'Gizli taslak eser', kind: 'eser' } as never, draft: true, ...kullaniciIle(editor) })
    const sayfa = await payload.create({
      collection: 'pages',
      data: { title: 'Gizli taslak sayfa', slug: 'gizli-taslak-sayfa', layout: [{ blockType: 'pageHero', title: 'Gizli' }] } as never,
      draft: true,
      ...kullaniciIle(editor),
    })
    void duyuru
    void medrese
    void eser
    void sayfa

    expect((await q.duyurular(TR)).some((d) => d.title.text === 'Gizli taslak duyuru')).toBe(false)
    expect((await q.medreseler(TR)).some((m) => m.slug === 'gizli-taslak-medrese')).toBe(false)
    expect(await q.medrese('gizli-taslak-medrese', TR)).toBeNull()
    expect((await q.eserler(TR)).some((e) => e.name.text === 'Gizli taslak eser')).toBe(false)
    expect(await q.sayfa('gizli-taslak-sayfa', TR)).toBeNull()
    // örnek sayfa da (seed'de taslak)
    expect(await q.sayfa('ornek-yaz-okulu', TR)).toBeNull()

    // Taslak kipi (giriş yapmış panel kullanıcısı önizlemesi): taslak kayıtlar gelir
    const taslak = { dil: 'tr', taslak: true } as const
    expect((await q.duyurular(taslak)).some((d) => d.title.text === 'Gizli taslak duyuru')).toBe(true)
    expect((await q.medreseler(taslak)).some((m) => m.slug === 'gizli-taslak-medrese')).toBe(true)
    const onizleme = await q.sayfa('gizli-taslak-sayfa', taslak)
    expect(onizleme?.tur).toBe('bulundu')
    // taslak kipinde de konum yok
    expect(anahtarlar(await q.medreseler(taslak)).has('location')).toBe(false)
  })

  it('yayından kaldırılan ve çöpe atılan kayıt sitede görünmez', async () => {
    const d = (await payload.create({
      collection: 'announcements',
      data: { title: 'Kaldırılacak duyuru', category: 'duyuru', _status: 'published' } as never,
      ...kullaniciIle(editor),
    })) as { id: number; slug: string }
    expect((await q.duyuru(d.slug, TR))?.tur).toBe('bulundu')
    await payload.update({ collection: 'announcements', id: d.id, data: { _status: 'draft' }, ...kullaniciIle(editor) })
    expect(await q.duyuru(d.slug, TR)).toBeNull()
    await payload.update({ collection: 'announcements', id: d.id, data: { _status: 'published' }, ...kullaniciIle(editor) })
    expect((await q.duyuru(d.slug, TR))?.tur).toBe('bulundu')
    await payload.update({ collection: 'announcements', id: d.id, data: { deletedAt: new Date().toISOString() }, ...kullaniciIle(editor) })
    expect(await q.duyuru(d.slug, TR)).toBeNull()
  })

  it('pasif ders sitede görünmez', async () => {
    const dersler = await q.dersler(TR)
    // Önceki test dosyaları yayında ders bırakmış olabilir (sıra değişir): sayı göreli sınanır.
    const once = dersler.length
    expect(once).toBeGreaterThanOrEqual(16)
    const ilk = (await payload.find({ collection: 'lessons', where: { slug: { equals: dersler[0]?.slug } }, depth: 0, limit: 1, overrideAccess: true })).docs[0] as { id: number }
    await payload.update({ collection: 'lessons', id: ilk.id, data: { active: false, _status: 'published' }, ...kullaniciIle(editor) })
    expect(await q.dersler(TR)).toHaveLength(once - 1)
    await payload.update({ collection: 'lessons', id: ilk.id, data: { active: true, _status: 'published' }, ...kullaniciIle(editor) })
  })
})

describe('eski adresler', () => {
  it('duyuru ve sayfanın eski kısa adı yeni adrese yönlendirme sonucu verir', async () => {
    const d = (await payload.create({
      collection: 'announcements',
      data: { title: 'Yönlendirme duyurusu', slug: 'yonlendirme-eski', category: 'duyuru', _status: 'published' } as never,
      ...kullaniciIle(editor),
    })) as { id: number }
    await payload.update({ collection: 'announcements', id: d.id, data: { slug: 'yonlendirme-yeni', _status: 'published' }, ...kullaniciIle(editor) })
    expect(await q.duyuru('yonlendirme-eski', TR)).toEqual({ tur: 'yonlendir', slug: 'yonlendirme-yeni' })
    expect((await q.duyuru('yonlendirme-yeni', TR))?.tur).toBe('bulundu')
    expect(await q.duyuru('hic-yok', TR)).toBeNull()
  })
})

describe('çeviri yedeği', () => {
  it('çevirisi olmayan metin Türkçeye düşer ve lang tr olur; çevirisi olan kendi dilinde gelir', async () => {
    const en = await q.medrese('yesilyurt', { dil: 'en' })
    expect(en?.name.lang).toBe('tr')
    const ar = await q.medrese('merkez', { dil: 'ar' })
    expect(ar?.name).toEqual({ text: 'مقر الوقف', lang: 'ar' })
    const tr = await q.medrese('merkez', TR)
    expect(tr?.name.lang).toBe('tr')
  })
})

describe('iletişim ve onay alanları', () => {
  it('yayın onayı kaldırılınca medrese sorumlusu ve iletişim noktası adı/numarası boş döner', async () => {
    const m = (await payload.find({ collection: 'madrasas', where: { slug: { equals: 'darende' } }, depth: 0, limit: 1, overrideAccess: true })).docs[0] as { id: number }
    expect((await q.medrese('darende', TR))?.contactName).toBe('[Ad Soyad]')
    await payload.update({ collection: 'madrasas', id: m.id, data: { contactConsent: false, _status: 'published' }, ...kullaniciIle(yonetici) })
    expect(await q.medrese('darende', TR)).toMatchObject({ contactName: '', phone: '', whatsapp: '' })
    await payload.update({ collection: 'madrasas', id: m.id, data: { contactConsent: true, _status: 'published' }, ...kullaniciIle(yonetici) })

    const iletisimler = await q.iletisimNoktalari(TR)
    expect(iletisimler).toHaveLength(6)
    expect(iletisimler.every((i) => i.programs.length > 0)).toBe(true)
    const programlar = await q.programlar(TR)
    expect(programlar.map((p) => p.key)).toEqual(['kuran', 'universite', 'lise'])
    expect(programlar[0]?.defaultContact?.role.text).toBeTruthy()
  })
})

describe('Görünüm ve düzen', () => {
  it('seed Görünüm DTO\'su: tema, ton, yuvalar ve bölüm sırası', async () => {
    const g = await q.gorunum(TR)
    expect(g).toMatchObject({ theme: 'zumrut', heroTone: 'gunbatimi' })
    expect(g.hero.image.url).toMatch(/^\/api\/media\/file\//)
    expect(g.hero.position).toBe('tasarim')
    expect(g.homeSections.map((s) => s.section)).toEqual(['risale', 'kayit', 'dersler', 'hizmetler', 'medreseler', 'akis', 'vecize'])
    expect(g.logo.url).toBe('/simge/logo')
    expect(g.footerLinks.about).toHaveLength(5)
  })

  it('ana sayfa bölümleri: eksik bölüm sona görünür eklenir (normalleştirme)', async () => {
    const ozgun = (await payload.findGlobal({ slug: 'appearance', draft: true, depth: 0, overrideAccess: true })) as { homeSections?: { id?: string; section: string; visible: boolean }[] }
    await payload.updateGlobal({ slug: 'appearance', data: { homeSections: [{ section: 'dersler', visible: true }] } as never, draft: true, ...kullaniciIle(yonetici) })
    const sonra = (await payload.findGlobal({ slug: 'appearance', draft: true, depth: 0, overrideAccess: true })) as { homeSections?: { section: string; visible: boolean }[] }
    expect(sonra.homeSections?.map((s) => s.section)).toEqual(['dersler', 'risale', 'kayit', 'hizmetler', 'medreseler', 'akis', 'vecize'])
    void ozgun
  })

  it('kapatılamaz bölüm gizlenemez; ilk görünür bölüm koyu olmalı; geçerli sıra yayınlanır', async () => {
    const yayinla = async (sira: { section: string; visible: boolean }[]) =>
      payload.updateGlobal({ slug: 'appearance', data: { homeSections: sira, _status: 'published' } as never, ...kullaniciIle(yonetici) })
    const hata = async (sira: { section: string; visible: boolean }[]) => {
      try {
        await yayinla(sira)
      } catch (e) {
        const x = e as { data?: { errors?: { message: string }[] } }
        return (x.data?.errors ?? []).map((m) => m.message).join(' | ')
      }
      return ''
    }
    const tum = ['risale', 'kayit', 'dersler', 'hizmetler', 'medreseler', 'akis', 'vecize']
    expect(await hata(tum.map((s) => ({ section: s, visible: s !== 'kayit' })))).toMatch(/kapatılamaz/)
    expect(await hata(['kayit', 'risale', 'dersler', 'hizmetler', 'medreseler', 'akis', 'vecize'].map((s) => ({ section: s, visible: true })))).toMatch(/koyu zeminli/)
    // ilk bölümü gizleyince sıradaki (açık zeminli kayit) ilk görünür olur → engel
    expect(await hata(tum.map((s) => ({ section: s, visible: s !== 'risale' })))).toMatch(/koyu zeminli/)
    // geçerli: kapatılabilir bölümler gizli
    await expect(yayinla(tum.map((s) => ({ section: s, visible: !['akis', 'vecize'].includes(s) })))).resolves.toBeDefined()
    expect((await q.gorunum(TR)).homeSections.filter((s) => !s.visible).map((s) => s.section)).toEqual(['akis', 'vecize'])
    // eski haline
    await yayinla(tum.map((s) => ({ section: s, visible: true })))
  })

  it('yuvaya varsayılan olmayan görsel seçilince konum odak olur; varsayılan geri gelince tasarım', async () => {
    const medya = async (ad: string) => ((await payload.find({ collection: 'media', where: { seedKey: { equals: ad } }, depth: 0, limit: 1, overrideAccess: true })).docs[0] as { id: number }).id
    const baska = await medya('minare.webp')
    const varsayilan = await medya('hero-malatya.webp')
    const yaz = (id: number) => payload.updateGlobal({ slug: 'appearance', data: { hero: { image: id } } as never, draft: true, ...kullaniciIle(yonetici) })
    await yaz(baska)
    const oku = async () => ((await payload.findGlobal({ slug: 'appearance', draft: true, depth: 0, overrideAccess: true })) as { hero?: { position?: string } }).hero?.position
    expect(await oku()).toBe('odak')
    await yaz(varsayilan)
    expect(await oku()).toBe('tasarim')
  })

  it('bozuk Görünüm verisi sayfayı çökertmez (öntanımlıya düşer)', async () => {
    const { toPublicGorunum } = await import('@/lib/public-dto')
    const g = toPublicGorunum({ theme: 'x', hero: null, pageImages: 5 }, 'tr')
    expect(g.theme).toBe('zumrut')
  })
})

describe('diller ve arayüz metinleri', () => {
  it('kapatılan dil yayındaki diller listesinden çıkar; Türkçe her zaman açık', async () => {
    expect(await q.yayindakiDillerOku()).toEqual(['tr', 'en', 'ar', 'ku', 'zza'])
    await payload.updateGlobal({ slug: 'admin-settings', data: { languages: { en: true, ar: false, ku: true, zza: true }, _status: 'published' } as never, ...kullaniciIle(yonetici) })
    expect(await q.yayindakiDillerOku()).toEqual(['tr', 'en', 'ku', 'zza'])
    await payload.updateGlobal({ slug: 'admin-settings', data: { languages: { en: true, ar: true, ku: true, zza: true }, _status: 'published' } as never, ...kullaniciIle(yonetici) })
    expect(await q.yayindakiDillerOku()).toEqual(['tr', 'en', 'ar', 'ku', 'zza'])
  })

  it('arayüz metni değişikliği dil başına okunur; boş dil atlanır; taslak yalnızca taslak kipinde', async () => {
    const kayit = (await payload.create({
      collection: 'ui-texts',
      data: { key: 'home.hero.lead', value: 'Yeni giriş metni', _status: 'published' } as never,
      locale: 'tr',
      ...kullaniciIle(yonetici),
    })) as { id: number }
    await payload.update({ collection: 'ui-texts', id: kayit.id, data: { value: 'English lead', _status: 'published' } as never, locale: 'en', ...kullaniciIle(yonetici) })

    const degisiklik = await q.arayuzDegisiklikleri(['tr', 'en', 'ar'], { taslak: false })
    expect(degisiklik.tr).toEqual({ home: { hero: { lead: 'Yeni giriş metni' } } })
    expect(degisiklik.en).toEqual({ home: { hero: { lead: 'English lead' } } })
    // Arapçada değişiklik yok: Arapça öntanımlı metin kullanılır, Türkçe değişiklik değil (dil yedeği kapalı)
    expect(degisiklik.ar).toEqual({})

    // taslak değişiklik
    await payload.update({ collection: 'ui-texts', id: kayit.id, data: { value: 'Taslak metin' } as never, draft: true, locale: 'tr', ...kullaniciIle(yonetici) })
    expect((await q.arayuzDegisiklikleri(['tr'], { taslak: false })).tr).toEqual({ home: { hero: { lead: 'Yeni giriş metni' } } })
    expect((await q.arayuzDegisiklikleri(['tr'], { taslak: true })).tr).toEqual({ home: { hero: { lead: 'Taslak metin' } } })
  })

  it('arayüz metni: olmayan anahtar ve yinelenen anahtar reddedilir', async () => {
    await expect(
      payload.create({ collection: 'ui-texts', data: { key: 'yok.boyle.anahtar', value: 'x', _status: 'published' } as never, ...kullaniciIle(yonetici) }),
    ).rejects.toThrow()
    await expect(
      payload.create({ collection: 'ui-texts', data: { key: 'home.hero.lead', value: 'başka', _status: 'published' } as never, ...kullaniciIle(yonetici) }),
    ).rejects.toThrow()
  })
})

describe('Namaz vakitleri', () => {
  it('seed vakitleri yalnızca yer, gün, kaynak ve altı saat olarak gelir (kayıt kimliği yok)', async () => {
    const v = await q.namazVakitleri('merkez', ['2026-10-27', '2026-10-28'])
    expect(v.map((g) => g.date)).toEqual(['2026-10-27', '2026-10-28'])
    expect(v[0]?.times).toEqual({ imsak: '05:19', gunes: '06:41', ogle: '12:16', ikindi: '15:12', aksam: '17:40', yatsi: '18:57' })
    expect(Object.keys(v[0] ?? {}).sort()).toEqual(['date', 'place', 'source', 'times'])
    expect(v[0]?.source).toBe('diyanet')
  })

  it('verisi olmayan gün veya boş liste boş döner', async () => {
    expect(await q.namazVakitleri('merkez', ['1999-01-01'])).toEqual([])
    expect(await q.namazVakitleri('merkez', [])).toEqual([])
  })
})
