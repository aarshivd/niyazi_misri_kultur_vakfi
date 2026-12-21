import { describe, expect, it, vi } from 'vitest'
import { koordinatBicimleri } from '@/lib/denetim/icerik-kurallari'
import {
  gorselDto,
  toPublicAyarlar,
  toPublicDers,
  toPublicDiller,
  toPublicDuyuru,
  toPublicGorunum,
  toPublicHaritaKaydi,
  toPublicHaritaTekili,
  toPublicIletisim,
  toPublicMedrese,
  toPublicMedreseOzeti,
  toPublicProgram,
  toPublicSayfa,
  toPublicVakfimiz,
  toPublicYasal,
} from '@/lib/public-dto'
import { GORUNUM_VARSAYILANI } from '@/lib/varsayilanlar'
import medreselerSeed from '../../seed/medreseler.json'
import iletisimSeed from '../../seed/iletisim-noktalari.json'
import dersSeed from '../../seed/dersler.json'

type Kayit = Record<string, unknown>

const medya = (ad: string) => ({ id: 1, url: `/api/media/file/${ad}`, alt: { tr: 'Açıklama' }, width: 1600, height: 900, focalX: 62.4, focalY: 41.7, updatedAt: '2026-10-01T00:00:00.000Z' })

// Seed kaydı → Payload'ın `locale: 'all'` çıktısına benzeyen belge (medya adları populate edilmiş medya nesnesine çevrilir).
function medreseBelgesi(kayit: Kayit): Kayit {
  return { ...kayit, id: 7, photos: ((kayit.photos as string[] | undefined) ?? []).map(medya) }
}

const SEED_MEDRESELER = (medreselerSeed.kayitlar as Kayit[]).map(medreseBelgesi)

// Çıktıda aranması gereken YASAK anahtarlar ve seed koordinatları (5/4/3 ondalık biçimleri).
const YASAK_ANAHTARLAR = ['location', 'lat', 'lng', 'coordinates', 'latitude', 'longitude']
const KOORDINATLAR = SEED_MEDRESELER.flatMap((m) => {
  const konum = m.location as { lat: number; lng: number }
  return [...koordinatBicimleri(konum.lat), ...koordinatBicimleri(konum.lng)]
})

function anahtarlariTopla(deger: unknown, bulunan: Set<string> = new Set()): Set<string> {
  if (Array.isArray(deger)) deger.forEach((d) => anahtarlariTopla(d, bulunan))
  else if (deger && typeof deger === 'object') {
    for (const [ad, d] of Object.entries(deger)) {
      bulunan.add(ad)
      anahtarlariTopla(d, bulunan)
    }
  }
  return bulunan
}

function konumTaramasi(cikti: unknown) {
  const json = JSON.stringify(cikti)
  const anahtarlar = anahtarlariTopla(cikti)
  for (const yasak of YASAK_ANAHTARLAR) expect(anahtarlar.has(yasak), `anahtar: ${yasak}`).toBe(false)
  for (const sayi of KOORDINATLAR) expect(json.includes(sayi), `koordinat: ${sayi}`).toBe(false)
}

describe('toPublicMedrese · konum gizliliği', () => {
  it('hiçbir medrese çıktısında konum anahtarı veya seed koordinatı yok', () => {
    const cikti = SEED_MEDRESELER.map((m) => toPublicMedrese(m, 'tr'))
    expect(cikti.every((m) => m !== null)).toBe(true)
    konumTaramasi(cikti)
    // Beş dilde de.
    for (const dil of ['en', 'ar', 'ku', 'zza'] as const) konumTaramasi(SEED_MEDRESELER.map((m) => toPublicMedrese(m, dil)))
  })

  it('yalnızca hasLocation bayrağı gelir', () => {
    const merkez = toPublicMedrese(SEED_MEDRESELER[0] as Kayit, 'tr')
    expect(merkez?.hasLocation).toBe(true)
    const konumsuz = toPublicMedrese({ ...(SEED_MEDRESELER[0] as Kayit), location: { lat: null, lng: null } }, 'tr')
    expect(konumsuz?.hasLocation).toBe(false)
  })

  it('odak noktası tam sayıya yuvarlanır (ondalıklı yüzde konum gibi görünmesin)', () => {
    const merkez = toPublicMedrese(SEED_MEDRESELER[0] as Kayit, 'tr')
    expect(merkez?.photos[0]).toMatchObject({ focalX: 62, focalY: 42 })
  })

  it('sorumlu adı ve numarası yayın onayı yoksa boş döner', () => {
    const onayli = toPublicMedrese({ ...(SEED_MEDRESELER[0] as Kayit), contactConsent: true }, 'tr')
    expect(onayli?.contactName).toBe('[Ad Soyad]')
    const onaysiz = toPublicMedrese({ ...(SEED_MEDRESELER[0] as Kayit), contactConsent: false }, 'tr')
    expect(onaysiz).toMatchObject({ contactName: '', phone: '', whatsapp: '' })
  })

  it('istenen dilde ad yoksa Türkçeye düşer ve lang tr olur', () => {
    const doc = { ...(SEED_MEDRESELER[1] as Kayit), name: { tr: 'Yeşilyurt Medresesi' } }
    expect(toPublicMedrese(doc, 'en')?.name).toEqual({ text: 'Yeşilyurt Medresesi', lang: 'tr' })
    const arapca = { ...(SEED_MEDRESELER[0] as Kayit) }
    expect(toPublicMedrese(arapca, 'ar')?.name).toEqual({ text: 'مقر الوقف', lang: 'ar' })
  })

  it('eski kısa adlar taşınır, adsız kayıt elenir', () => {
    expect(toPublicMedrese({ ...(SEED_MEDRESELER[0] as Kayit), previousSlugs: [{ slug: 'eski-merkez' }] }, 'tr')?.previousSlugs).toEqual(['eski-merkez'])
    expect(toPublicMedrese({ ...(SEED_MEDRESELER[0] as Kayit), name: {} }, 'tr')).toBeNull()
  })
})

describe('diğer DTO çıktıları konum içermez', () => {
  it('ders, duyuru ve Site ayarları (merkez medrese dahil)', () => {
    const merkez = SEED_MEDRESELER[0] as Kayit
    const ozet = toPublicMedreseOzeti(merkez, 'tr')
    const ders = toPublicDers({ ...(dersSeed.kayitlar[0] as Kayit), image: medya('d.webp') }, 'tr', ozet)
    const duyuru = toPublicDuyuru({ slug: 'a', title: { tr: 'Başlık' }, category: 'duyuru' }, 'tr', { medrese: ozet, programKey: null })
    const ayarlar = toPublicAyarlar({ headquarters: 7, contact: { phone: '[Telefon]' } }, 'tr', merkez)
    konumTaramasi([ozet, ders, duyuru, ayarlar])
    expect(ayarlar.headquarters).toMatchObject({ slug: 'merkez', hasLocation: true })
  })
})

describe('toPublicDuyuru', () => {
  const lexical = (metin: string) => ({
    root: { type: 'root', children: [{ type: 'paragraph', children: [{ type: 'text', text: metin, format: 0 }] }] },
  })
  const ctx = { medrese: null, programKey: null }

  it('gövde ham Lexical değil, izin listeli ağaç olarak gelir', () => {
    const d = toPublicDuyuru({ slug: 'a', title: { tr: 'Başlık' }, category: 'duyuru', content: { tr: lexical('Merhaba dünya') } }, 'tr', ctx)
    expect(d?.content).toEqual({ text: [{ tur: 'paragraf', cocuklar: [{ tur: 'metin', metin: 'Merhaba dünya', kalin: false, italik: false }] }], lang: 'tr' })
    expect(JSON.stringify(d)).not.toContain('"root"')
  })

  it('çevirisi eksik dilde gövde Türkçeye düşer ve çeviri notu çıkar', () => {
    const doc = { slug: 'a', title: { tr: 'Başlık' }, category: 'duyuru', content: { tr: lexical('Türkçe gövde') }, translationStatus: { en: 'taslak' } }
    const d = toPublicDuyuru(doc, 'en', ctx)
    expect(d?.content?.lang).toBe('tr')
    expect(d?.ceviriNotu).toBe(true)
    expect(toPublicDuyuru({ ...doc, translationStatus: { en: 'tamam' } }, 'en', ctx)?.ceviriNotu).toBe(false)
    expect(toPublicDuyuru(doc, 'tr', ctx)?.ceviriNotu).toBe(false)
  })

  it('gövdesiz duyuru çökmez', () => {
    expect(toPublicDuyuru({ slug: 'a', title: { tr: 'Başlık' }, category: 'duyuru' }, 'tr', ctx)?.content).toBeNull()
  })
})

describe('toPublicIletisim', () => {
  const anahtarlar = new Map<string | number, string>([[1, 'kuran']])
  const belge = { ...(iletisimSeed.kayitlar[0] as Kayit), programs: [1] }

  it('yayın onayı varsa ad ve numara gelir, yoksa boş', () => {
    expect(toPublicIletisim({ ...belge, publishConsent: true }, 'tr', anahtarlar)).toMatchObject({ personName: '[Ad Soyad]', programs: ['kuran'] })
    expect(toPublicIletisim({ ...belge, publishConsent: false }, 'tr', anahtarlar)).toMatchObject({ personName: '', phone: '', whatsapp: '' })
  })
})

describe('toPublicProgram', () => {
  it('geçersiz durum değeri programı eler (site çökmez)', () => {
    const hata = vi.spyOn(console, 'error').mockImplementation(() => {})
    const doc = { key: 'kuran', tabLabel: { tr: 'K' }, title: { tr: 'T' }, status: 'bilinmeyen', statusTone: 'green' }
    expect(toPublicProgram(doc, 'tr', null)).toBeNull()
    expect(hata).toHaveBeenCalled()
    hata.mockRestore()
  })
})

describe('toPublicGorunum', () => {
  it('veri yoksa öntanımlılar gelir (Zümrüt, Gün batımı, örtü 60, yedi bölüm, paket görselleri)', () => {
    const g = toPublicGorunum(null, 'tr')
    expect(g.theme).toBe('zumrut')
    expect(g.heroTone).toBe('gunbatimi')
    expect(g.hero.overlay).toBe(60)
    expect(g.hero.position).toBe('tasarim')
    expect(g.hero.image.url).toBe(`/varsayilan/${GORUNUM_VARSAYILANI.hero.image}`)
    expect(g.homeSections).toHaveLength(7)
    // Logo yoksa da adres /simge/logo (rota yedek amblemi sunar, docs/12 → Marka); sürüm 0.
    expect(g.logo.url).toBe('/simge/logo')
    expect(g.logo.version).toBe('0')
  })

  it('bozuk veri alan alan öntanımlıya düşer', () => {
    const g = toPublicGorunum(
      { theme: 'pembe', heroTone: 12, hero: 'bozuk', homeSections: 'x', pageImages: [], footerLinks: null, showBrandText: 'evet' },
      'tr',
    )
    expect(g.theme).toBe('zumrut')
    expect(g.heroTone).toBe('gunbatimi')
    expect(g.hero.overlay).toBe(60)
    expect(g.homeSections.map((s) => s.section)).toEqual(['risale', 'kayit', 'dersler', 'hizmetler', 'medreseler', 'akis', 'vecize'])
    expect(Object.keys(g.pageImages)).toHaveLength(9)
    expect(g.pageImages.registrationCtaImage.image.url).toContain('medrese.webp')
    // seed altBilgi bağlantıları (yazısız): adresten otomatik yazı
    expect(g.footerLinks.about[0]).toMatchObject({ href: '/vakfimiz#tarihce', label: null, otomatik: { tur: 'mesaj', anahtar: 'footer.historyAims' } })
  })

  it('geçerli tema ve örtü korunur, örtü aralığa sıkıştırılır', () => {
    const g = toPublicGorunum({ theme: 'lacivert', heroTone: 'mavisaat', hero: { overlay: 95, position: 'odak', image: medya('h.webp') } }, 'tr')
    expect(g.theme).toBe('lacivert')
    expect(g.heroTone).toBe('mavisaat')
    expect(g.hero.overlay).toBe(80)
    expect(g.hero.position).toBe('odak')
  })

  it('alt bilgi bağlantı yazısı dil yedeği olmadan okunur: Türkçe özel yazı Arapçaya taşmaz', () => {
    const doc = { footerLinks: { about: [{ href: '/vakfimiz', label: { tr: 'Biz kimiz' } }], programs: [] } }
    expect(toPublicGorunum(doc, 'tr').footerLinks.about[0]?.label).toBe('Biz kimiz')
    const ar = toPublicGorunum(doc, 'ar').footerLinks.about[0]
    expect(ar?.label).toBeNull()
    expect(ar?.otomatik).toEqual({ tur: 'mesaj', anahtar: 'nav.about' })
  })

  it('Sayfalar kaydına giden bağlantı sayfanın başlığını kullanır', () => {
    const basliklar = new Map([['yaz-okulu', { text: 'Yaz Okulu', lang: 'tr' as const }]])
    const g = toPublicGorunum({ footerLinks: { about: [{ href: '/yaz-okulu' }], programs: [] } }, 'tr', { sayfaBasliklari: basliklar })
    expect(g.footerLinks.about[0]?.label).toBe('Yaz Okulu')
  })

  it('logo adresi kendi alanımızdan sunulur ve sürüm taşır', () => {
    const g = toPublicGorunum({ logo: { ...medya('logo.svg'), updatedAt: '2026-10-02T00:00:00.000Z' } }, 'tr')
    expect(g.logo.url).toBe('/simge/logo')
    expect(g.logo.version).toBe(String(Date.parse('2026-10-02T00:00:00.000Z')))
  })
})

describe('toPublicDiller / toPublicYasal / toPublicSayfa', () => {
  it('Türkçe her zaman açık; kapalı diller listelenmez', () => {
    expect(toPublicDiller({ languages: { en: true, ar: false, ku: true, zza: false } })).toEqual(['tr', 'en', 'ku'])
    expect(toPublicDiller(null)).toEqual(['tr', 'en', 'ar', 'ku', 'zza'])
  })

  it('yasal metin yoksa boş döner', () => {
    expect(toPublicYasal(null, 'tr')).toEqual({ kvkk: null, cookies: null, imprint: null, updatedAt: null, ceviriNotu: false, ceviriTamam: [] })
  })

  describe('yasal metin gövdesi', () => {
    const yasalLexical = (metin: string) => ({
      root: { type: 'root', children: [{ type: 'paragraph', children: [{ type: 'text', text: metin, format: 0 }] }] },
    })

    it('ham Lexical değil izin listeli ağaç verir; güncelleme tarihi İstanbul günüdür', () => {
      const doc = {
        languages: { en: true },
        legal: { kvkk: { tr: yasalLexical('Aydınlatma') }, updatedAt: '2026-10-26T21:00:00.000Z' },
        translationStatus: { tr: 'tamam' },
      }
      const y = toPublicYasal(doc, 'tr')
      expect(y.kvkk).toEqual({ text: [{ tur: 'paragraf', cocuklar: [{ tur: 'metin', metin: 'Aydınlatma', kalin: false, italik: false }] }], lang: 'tr' })
      expect(y.updatedAt).toBe('2026-10-27')
      expect(y.ceviriNotu).toBe(false)
      expect(JSON.stringify(y)).not.toMatch(/"root"|languages/)
    })

    it('çevirisi olmayan dilde Türkçe metne düşer ve çeviri notu çıkar; tamam ise not yok', () => {
      const legal = { kvkk: { tr: yasalLexical('Türkçe') }, cookies: { tr: yasalLexical('Çerez'), en: yasalLexical('Cookies') } }
      const en = toPublicYasal({ legal, translationStatus: { en: 'taslak' } }, 'en')
      expect(en.kvkk?.lang).toBe('tr')
      expect(en.cookies?.lang).toBe('en')
      expect(en.ceviriNotu).toBe(true)
      expect(toPublicYasal({ legal, translationStatus: { en: 'tamam' } }, 'en').ceviriNotu).toBe(false)
      expect(toPublicYasal({ legal }, 'tr').ceviriNotu).toBe(false)
    })

    it('bozuk alanlar boş sayılır, sayfa düşmez', () => {
      const y = toPublicYasal({ legal: { kvkk: { tr: { root: 'x' } }, updatedAt: 5 } }, 'tr')
      expect(y.kvkk).toBeNull()
      expect(y.updatedAt).toBeNull()
    })

    it('güncelleme tarihi İstanbul gününe çevrilir: panel öğlen UTC, seed gece yarısı, düz tarih, gün sınırı, yok', () => {
      const tarih = (updatedAt?: string) => toPublicYasal({ legal: updatedAt ? { updatedAt } : {} }, 'tr').updatedAt
      expect(tarih('2026-10-27T12:00:00.000Z')).toBe('2026-10-27')
      expect(tarih('2026-10-26T21:00:00.000Z')).toBe('2026-10-27')
      expect(tarih('2026-10-27')).toBe('2026-10-27')
      expect(tarih('2026-10-27T20:59:59.000Z')).toBe('2026-10-27')
      expect(tarih('2026-10-27T21:00:00.000Z')).toBe('2026-10-28')
      expect(tarih()).toBeNull()
    })

    it('çeviri durumu kaydı hiç yokken Türkçe dışı dilde not çıkar, Türkçede çıkmaz', () => {
      expect(toPublicYasal({ legal: { kvkk: { tr: yasalLexical('a') } } }, 'en').ceviriNotu).toBe(true)
      expect(toPublicYasal({ legal: { kvkk: { tr: yasalLexical('a') } } }, 'tr').ceviriNotu).toBe(false)
    })
  })

  it('sayfa blokları izin listesinden geçer; bilinmeyen blok ve alan atılır', () => {
    const doc = {
      slug: 'yaz-okulu',
      title: { tr: 'Yaz Okulu' },
      layout: [
        { blockType: 'pageHero', title: { tr: 'Yaz Okulu' }, background: 'pattern', gizli: 'x', buttons: [{ label: { tr: 'Yaz' }, href: '/kayit-ve-iletisim' }] },
        { blockType: 'bilinmeyen', title: { tr: 'x' } },
      ],
    }
    const s = toPublicSayfa(doc, 'tr')
    expect(s?.layout).toHaveLength(1)
    expect(s?.layout[0]).not.toHaveProperty('gizli')
    expect(s?.layout[0]).toMatchObject({ blockType: 'pageHero', title: { text: 'Yaz Okulu', lang: 'tr' } })
  })

  describe('sayfa blokları', () => {
    const lexical = (metin: string) => ({
      root: { type: 'root', children: [{ type: 'paragraph', children: [{ type: 'text', text: metin, format: 0 }] }] },
    })
    const tr = (d: string) => ({ tr: d })
    const sayfa = (...layout: Record<string, unknown>[]) => ({ slug: 'yaz-okulu', title: tr('Yaz Okulu'), layout })
    const ilk = (layout: Record<string, unknown>[], dil: 'tr' | 'en' = 'tr') => toPublicSayfa(sayfa(...layout), dil)?.layout[0]

    it('zengin metin ham Lexical değil izin listeli ağaç olarak gider', () => {
      const blok = ilk([{ blockType: 'richText', content: { tr: lexical('Merhaba') } }])
      expect(blok).toMatchObject({ blockType: 'richText', content: { lang: 'tr' } })
      const metin = JSON.stringify(blok)
      expect(metin).not.toContain('"root"')
      expect(metin).toContain('Merhaba')
    })

    it('fotoğraflı başlıkta görsel yoksa desenli başlığa düşer', () => {
      expect(ilk([{ blockType: 'pageHero', title: tr('Başlık'), background: 'photo' }])).toMatchObject({ background: 'pattern', image: null })
    })

    it('düğmelerde geçersiz veya dış adres ve yazısız düğme atılır, en fazla iki düğme', () => {
      const blok = ilk([
        {
          blockType: 'pageHero',
          title: tr('Başlık'),
          buttons: [
            { label: tr('Kayıt'), href: '/kayit-ve-iletisim' },
            { label: tr('Dış'), href: 'https://ornek.com' },
            { label: tr('Kırık'), href: 'javascript:alert(1)' },
            { label: tr(''), href: '/programlar' },
            { label: tr('Programlar'), href: '/programlar' },
            { label: tr('Fazla'), href: '/medreseler' },
          ],
        },
      ])
      expect(blok).toMatchObject({ blockType: 'pageHero' })
      const dugmeler = (blok as { buttons: { label: { text: string }; href: string }[] }).buttons
      expect(dugmeler.map((d) => d.label.text)).toEqual(['Kayıt', 'Programlar'])
    })

    it('kart, adım ve soru satırlarında zorunlu alanı boş olan satır düşer; kart bağlantısı süzülür', () => {
      const kartlar = ilk([
        {
          blockType: 'cards',
          items: [
            { title: tr('A'), text: tr('a'), href: '/programlar' },
            { title: tr(''), text: tr('b') },
            { title: tr('C'), href: 'https://x.com' },
          ],
        },
      ]) as { items: { title: { text: string }; href: string | null }[] }
      expect(kartlar.items.map((i) => [i.title.text, i.href])).toEqual([
        ['A', '/programlar'],
        ['C', null],
      ])
      const sss = ilk([
        {
          blockType: 'faq',
          items: [
            { question: tr('Soru?'), answer: tr('Cevap') },
            { question: tr('Cevapsız?'), answer: tr('') },
          ],
        },
      ]) as { items: unknown[] }
      expect(sss.items).toHaveLength(1)
      const adimlar = ilk([{ blockType: 'steps', items: [{ title: tr('1') }, { text: tr('başlıksız') }] }]) as { items: unknown[] }
      expect(adimlar.items).toHaveLength(1)
    })

    it('liste bloklarında sayı sınırın içine çekilir, bilinmeyen süzgeç değeri boşalır', () => {
      expect(ilk([{ blockType: 'lessonList', limit: 100, type: 'yok', period: 'haftalik' }])).toMatchObject({ limit: 9, type: null, period: 'haftalik' })
      expect(ilk([{ blockType: 'lessonList', limit: 0 }])).toMatchObject({ limit: 3 })
      expect(ilk([{ blockType: 'announcementList', limit: 50, category: 'etkinlik' }])).toMatchObject({ limit: 8, category: 'etkinlik' })
      expect(ilk([{ blockType: 'announcementList', category: 'baska' }])).toMatchObject({ limit: 3, category: null })
    })

    it('bilinmeyen eylem WhatsApp\'a düşer, çağrı bandı adresi süzülür', () => {
      expect(ilk([{ blockType: 'callToAction', title: tr('Yazın'), action: 'x', href: '/programlar' }])).toMatchObject({ action: 'whatsapp', href: '/programlar' })
      expect(ilk([{ blockType: 'callToAction', action: 'link', href: 'https://x.com' }])).toMatchObject({ action: 'link', href: null })
    })

    it('bozuk blok yalnızca kendisini düşürür', () => {
      const s = toPublicSayfa(
        sayfa({ blockType: 'quote', text: { tr: 123 } }, { blockType: 'imageText', imageSide: 'start' }, { blockType: 'bilinmeyen' }),
        'tr',
      )
      expect(s?.layout.map((b) => b.blockType)).toEqual(['quote', 'imageText'])
      expect(s?.layout[0]).toMatchObject({ text: null })
    })

    it('çeviri notu: Türkçe dışı dilde durum tamam değilse, Türkçede hiç; İngilizce başlık yoksa Türkçeye düşer', () => {
      const doc = { ...sayfa({ blockType: 'quote', text: tr('Söz') }), translationStatus: { tr: 'tamam', en: 'taslak' } }
      expect(toPublicSayfa(doc, 'tr')?.ceviriNotu).toBe(false)
      expect(toPublicSayfa(doc, 'en')?.ceviriNotu).toBe(true)
      expect(toPublicSayfa(doc, 'en')?.title).toEqual({ text: 'Yaz Okulu', lang: 'tr' })
      expect(toPublicSayfa({ ...doc, translationStatus: { tr: 'tamam', en: 'tamam' } }, 'en')?.ceviriNotu).toBe(false)
    })

    it('paylaşım görseli ve açıklama SEO alanından gelir; koordinat ve ham alan sızmaz', () => {
      const doc = {
        ...sayfa({ blockType: 'quote', text: tr('Söz'), gizli: { lat: 38.3552, lng: 38.3095 } }),
        meta: { description: tr('Açıklama'), image: { url: '/media/p.webp', alt: 'p', width: 1200, height: 630, focalX: 50, focalY: 50 }, location: { lat: 38.3552, lng: 38.3095 } },
      }
      const s = toPublicSayfa(doc, 'tr')
      expect(s?.seo.description?.text).toBe('Açıklama')
      expect(s?.seo.image?.url).toBe('/media/p.webp')
      const json = JSON.stringify(s)
      expect(json).not.toContain('38.3552')
      expect(json).not.toContain('location')
    })
  })
})

describe('toPublicVakfimiz', () => {
  const lexical = (...metinler: string[]) => ({
    root: { type: 'root', children: metinler.map((m) => ({ type: 'paragraph', children: [{ type: 'text', text: m, format: 0 }] })) },
  })
  const BOS = { history: null, milestones: [], principles: [], services: [], seo: { title: null, description: null, image: null }, ceviriNotu: false, ceviriTamam: [] }

  it('belge yoksa boş DTO döner', () => {
    expect(toPublicVakfimiz(null, 'tr')).toEqual(BOS)
    expect(toPublicVakfimiz(null, 'ar')).toEqual(BOS)
  })

  it('boş belge çökmeden boş listeler verir', () => {
    expect(toPublicVakfimiz({}, 'tr')).toEqual(BOS)
  })

  it('tarihçe Lexical ağacına çevrilir ve dili taşır', () => {
    const d = toPublicVakfimiz({ history: { tr: lexical('Bir', 'İki') } }, 'tr')
    expect(d.history?.lang).toBe('tr')
    expect(d.history?.text).toHaveLength(2)
    expect(d.history?.text[0]).toMatchObject({ tur: 'paragraf' })
  })

  describe('ceviriNotu', () => {
    it('Türkçede çeviri durumu ne olursa olsun false', () => {
      expect(toPublicVakfimiz({}, 'tr').ceviriNotu).toBe(false)
      expect(toPublicVakfimiz({ translationStatus: { en: 'eksik' } }, 'tr').ceviriNotu).toBe(false)
    })

    it('başka dilde durum "tamam" ise false', () => {
      expect(toPublicVakfimiz({ translationStatus: { en: 'tamam' } }, 'en').ceviriNotu).toBe(false)
    })

    it('başka dilde durum taslak, eksik veya hiç yoksa true', () => {
      expect(toPublicVakfimiz({ translationStatus: { en: 'taslak' } }, 'en').ceviriNotu).toBe(true)
      expect(toPublicVakfimiz({ translationStatus: { en: 'eksik' } }, 'en').ceviriNotu).toBe(true)
      expect(toPublicVakfimiz({ translationStatus: { tr: 'tamam' } }, 'en').ceviriNotu).toBe(true)
      expect(toPublicVakfimiz({}, 'ku').ceviriNotu).toBe(true)
    })

    it('durum yalnızca ilgili dile bakar', () => {
      const doc = { translationStatus: { en: 'tamam', ar: 'taslak' } }
      expect(toPublicVakfimiz(doc, 'en').ceviriNotu).toBe(false)
      expect(toPublicVakfimiz(doc, 'ar').ceviriNotu).toBe(true)
    })
  })

  it('eksik çeviri Türkçeye düşer ve lang işaretiyle gelir', () => {
    const doc = {
      history: { tr: lexical('Türkçe gövde') },
      milestones: [
        { yearLabel: { tr: '[YIL]', en: 'YEAR' }, text: { tr: 'Türkçe taş', en: 'English stone' } },
        { yearLabel: { tr: 'BUGÜN' }, text: { tr: 'Sadece Türkçe' } },
      ],
      principles: [{ icon: 'book', title: { tr: 'İman ve ilim' }, text: { tr: 'Türkçe ilke metni', en: 'English text' } }],
    }
    const d = toPublicVakfimiz(doc, 'en')
    expect(d.history?.lang).toBe('tr')
    expect(d.milestones[0]).toEqual({ yearLabel: { text: 'YEAR', lang: 'en' }, text: { text: 'English stone', lang: 'en' } })
    expect(d.milestones[1]).toEqual({ yearLabel: { text: 'BUGÜN', lang: 'tr' }, text: { text: 'Sadece Türkçe', lang: 'tr' } })
    expect(d.principles[0]?.title).toEqual({ text: 'İman ve ilim', lang: 'tr' })
    expect(d.principles[0]?.text).toEqual({ text: 'English text', lang: 'en' })
  })

  it('kilometre taşında yıl etiketi boşsa null, metni boşsa satır düşer', () => {
    const d = toPublicVakfimiz(
      { milestones: [{ text: { tr: 'Yılsız' } }, { yearLabel: { tr: '1990' }, text: {} }, { yearLabel: { tr: '1991' }, text: { tr: '  ' } }] },
      'tr',
    )
    expect(d.milestones).toEqual([{ yearLabel: null, text: { text: 'Yılsız', lang: 'tr' } }])
  })

  it('boş başlıklı ilke ve hizmet satırı düşer', () => {
    const d = toPublicVakfimiz(
      {
        principles: [
          { icon: 'book', title: { tr: '' }, text: { tr: 'Başlıksız' } },
          { icon: 'lamp', title: {}, text: { tr: 'Başlıksız' } },
          { icon: 'lamp', title: { tr: 'Güzel ahlak' } },
        ],
        services: [
          { title: { tr: ' ' }, description: { tr: 'Başlıksız' } },
          { description: { tr: 'Başlıksız 2' } },
          { title: { tr: 'Hizmet' }, href: '/programlar' },
        ],
      },
      'tr',
    )
    expect(d.principles).toHaveLength(1)
    expect(d.principles[0]).toEqual({ icon: 'lamp', title: { text: 'Güzel ahlak', lang: 'tr' }, text: null })
    expect(d.services).toHaveLength(1)
    expect(d.services[0]).toMatchObject({ title: { text: 'Hizmet', lang: 'tr' }, href: '/programlar', description: null, image: null, showOnHome: false })
  })

  it('bilinmeyen, eksik veya ilke simgesi listesinde olmayan simge book olur; geçerli simge korunur', () => {
    const satir = (icon: unknown) => ({ icon, title: { tr: 'Başlık' } })
    const d = toPublicVakfimiz({ principles: [satir('yok-boyle-simge'), satir(undefined), satir(5), satir('search'), satir('mosque')] }, 'tr')
    expect(d.principles.map((p) => p.icon)).toEqual(['book', 'book', 'book', 'book', 'mosque'])
  })

  it('hizmet: görsel populate edilmişse görsel nesnesi, yalnızca kimlikse null; showOnHome yalnızca true ise true', () => {
    const d = toPublicVakfimiz(
      {
        services: [
          { title: { tr: 'A' }, image: medya('a.webp'), showOnHome: true, href: '/medreseler', linkLabel: { tr: 'Medreselerimiz' }, shortTitle: { tr: 'Kısa' } },
          { title: { tr: 'B' }, image: 12, showOnHome: 'evet', href: '  ' },
        ],
      },
      'tr',
    )
    expect(d.services[0]).toMatchObject({ image: { url: '/api/media/file/a.webp', focalX: 62, focalY: 42 }, showOnHome: true, href: '/medreseler', shortTitle: { text: 'Kısa', lang: 'tr' } })
    expect(d.services[1]).toMatchObject({ image: null, showOnHome: false, href: null })
  })

  it('SEO başlığı ve açıklaması dile göre çözülür', () => {
    const d = toPublicVakfimiz({ meta: { title: { tr: 'Vakfımız', en: 'About' }, description: { tr: 'Açıklama' } } }, 'en')
    expect(d.seo).toEqual({ title: { text: 'About', lang: 'en' }, description: { text: 'Açıklama', lang: 'tr' }, image: null })
  })

  it('bozuk veri çökmez', () => {
    const hata = vi.spyOn(console, 'error').mockImplementation(() => {})
    try {
      const bozuklar: unknown[] = [
        { history: 'düz metin', milestones: 'x', principles: 5, services: { a: 1 }, meta: 'm' },
        { history: { tr: 42 }, milestones: [null, 3, 'x', []], principles: [null, { icon: {} }], services: [null, undefined, { title: 7 }] },
        { history: { tr: { root: 'x' } }, translationStatus: 'tamam' },
        { milestones: [{ text: { tr: 123 } }], services: [{ title: { tr: 'Başlık' }, linkLabel: 5, image: { url: 3 } }] },
      ]
      for (const doc of bozuklar) {
        for (const dil of ['tr', 'en', 'ar'] as const) {
          const d = toPublicVakfimiz(doc as Kayit, dil)
          expect(Array.isArray(d.milestones)).toBe(true)
          expect(Array.isArray(d.principles)).toBe(true)
          expect(Array.isArray(d.services)).toBe(true)
          expect(typeof d.ceviriNotu).toBe('boolean')
        }
      }
    } finally {
      hata.mockRestore()
    }
  })

  it('konum ve koordinat benzeri hiçbir alan çıktıya geçmez', () => {
    const doc = {
      history: { tr: lexical('Tarihçe') },
      location: { lat: 38.35519, lng: 38.30946 },
      lat: 38.35519,
      lng: 38.30946,
      coordinates: [38.35519, 38.30946],
      milestones: [{ yearLabel: { tr: '2000' }, text: { tr: 'Taş' }, location: { lat: 38.1, lng: 38.2 }, lat: 38.1 }],
      principles: [{ icon: 'book', title: { tr: 'İlke' }, coordinates: { lat: 1, lng: 2 } }],
      services: [{ title: { tr: 'Hizmet' }, image: { ...medya('h.webp'), location: { lat: 1, lng: 2 } }, lng: 38.30946, latitude: 38.3 }],
    }
    for (const dil of ['tr', 'en'] as const) konumTaramasi(toPublicVakfimiz(doc, dil))
  })

  it('izin listesi dışı alanlar (kimlik, durum, sürüm) çıktıya geçmez', () => {
    const d = toPublicVakfimiz({ id: 3, _status: 'published', createdAt: 'x', translationStatus: { en: 'tamam' }, historyMarkdown: 'ham' }, 'en')
    expect(Object.keys(d).sort()).toEqual(['ceviriNotu', 'ceviriTamam', 'history', 'milestones', 'principles', 'seo', 'services'])
  })

  it('dizge olmayan bir metin değeri yalnızca kendi satırını düşürür, sayfanın geri kalanı korunur', () => {
    const d = toPublicVakfimiz(
      {
        principles: [
          { icon: 'book', title: { tr: 123 }, text: { tr: 'bozuk satır' } },
          { icon: 'lamp', title: { tr: 'Sağlam' }, text: { tr: 'metin' } },
        ],
        milestones: [{ yearLabel: { tr: '1618' }, text: { tr: 'Doğum' } }],
      },
      'tr',
    )
    expect(d.principles.map((p) => p.title.text)).toEqual(['Sağlam'])
    expect(d.milestones).toHaveLength(1)
  })

  it('yalnızca boş paragraf içeren dil Türkçe yedeğe düşer; Türkçe de boşsa history null olur', () => {
    const bosKok = { root: { type: 'root', children: [{ type: 'paragraph', children: [] }, { type: 'paragraph', children: [{ type: 'text', text: '  ', format: 0 }] }] } }
    const d = toPublicVakfimiz({ history: { tr: lexical('Türkçe gövde'), en: bosKok } }, 'en')
    expect(d.history?.lang).toBe('tr')
    expect(d.history?.text).toHaveLength(1)
    expect(toPublicVakfimiz({ history: { tr: bosKok, en: bosKok } }, 'en').history).toBeNull()
    expect(toPublicVakfimiz({ history: { tr: bosKok } }, 'tr').history).toBeNull()
  })
})

describe('paylaşım görseli (og boyutu) ve çeviri durumu (SEO)', () => {
  const ogluMedya = { ...medya('k.webp'), sizes: { og: { url: '/api/media/file/k-1200x630.jpg', filename: 'k-1200x630.jpg' }, thumb: { url: '/api/media/file/k-400.webp' } } }

  it('gorselDto yalnızca og boyutunun adresini ogUrl olarak taşır', () => {
    const g = gorselDto(ogluMedya, 'tr')
    expect(g?.ogUrl).toBe('/api/media/file/k-1200x630.jpg')
    expect(JSON.stringify(g)).not.toContain('thumb')
  })

  it('og boyutu oluşmadıysa (SVG, küçük kaynak) ogUrl anahtarı hiç yoktur', () => {
    expect(gorselDto(medya('k.webp'), 'tr')).not.toHaveProperty('ogUrl')
    expect(gorselDto({ ...medya('k.webp'), sizes: { og: { url: null } } }, 'tr')).not.toHaveProperty('ogUrl')
    expect(gorselDto({ ...medya('k.webp'), sizes: { og: {} } }, 'tr')).not.toHaveProperty('ogUrl')
  })

  it('SEO görseli duyuru, sayfa ve Vakfımız dönüştürücülerinde çözülür', () => {
    const meta = { title: { tr: 'T' }, image: ogluMedya }
    const ctx = { medrese: null, programKey: null }
    expect(toPublicDuyuru({ slug: 'a', title: { tr: 'A' }, meta }, 'tr', ctx)?.seo.image?.ogUrl).toBe('/api/media/file/k-1200x630.jpg')
    expect(toPublicSayfa({ slug: 'a', title: { tr: 'A' }, layout: [], meta }, 'tr')?.seo.image?.ogUrl).toBe('/api/media/file/k-1200x630.jpg')
    expect(toPublicVakfimiz({ meta }, 'tr').seo.image?.ogUrl).toBe('/api/media/file/k-1200x630.jpg')
    expect(toPublicSayfa({ slug: 'a', title: { tr: 'A' }, layout: [] }, 'tr')?.seo.image).toBeNull()
  })

  it('ceviriTamam yalnızca durumu tamam olan dilleri verir (boş dil eksik sayılır)', () => {
    const durum = { tr: 'tamam', en: 'tamam', ar: 'taslak', ku: 'eksik' }
    const ctx = { medrese: null, programKey: null }
    expect(toPublicDuyuru({ slug: 'a', title: { tr: 'A' }, translationStatus: durum }, 'tr', ctx)?.ceviriTamam).toEqual(['tr', 'en'])
    expect(toPublicSayfa({ slug: 'a', title: { tr: 'A' }, layout: [], translationStatus: durum }, 'en')?.ceviriTamam).toEqual(['tr', 'en'])
    expect(toPublicVakfimiz({ translationStatus: durum }, 'tr').ceviriTamam).toEqual(['tr', 'en'])
    expect(toPublicYasal({ translationStatus: durum }, 'tr').ceviriTamam).toEqual(['tr', 'en'])
    expect(toPublicVakfimiz({}, 'tr').ceviriTamam).toEqual([])
  })
})

describe('site haritası kayıtları', () => {
  it('yalnızca kısa ad, güncelleme ve çevirisi tamam diller; başka alan sızmaz', () => {
    const k = toPublicHaritaKaydi({ slug: 'a', updatedAt: '2026-10-01T10:00:00.000Z', translationStatus: { tr: 'tamam', en: 'tamam', ar: 'taslak' }, title: { tr: 'Gizli' }, meta: {} })
    expect(k).toEqual({ slug: 'a', guncelleme: '2026-10-01T10:00:00.000Z', tamam: ['tr', 'en'] })
  })

  it('kısa adı olmayan kayıt düşer; tarihsiz kayıt null güncelleme taşır', () => {
    expect(toPublicHaritaKaydi({ title: { tr: 'A' } })).toBeNull()
    expect(toPublicHaritaKaydi({ slug: '' })).toBeNull()
    expect(toPublicHaritaKaydi({ slug: 'a' })).toEqual({ slug: 'a', guncelleme: null, tamam: [] })
  })

  it('tekil kayıt: yayımsız (null) belge çeviri tamam saymaz', () => {
    expect(toPublicHaritaTekili(null)).toEqual({ guncelleme: null, tamam: [] })
    expect(toPublicHaritaTekili({ updatedAt: '2026-10-02T00:00:00.000Z', translationStatus: { tr: 'tamam', en: 'tamam' } })).toEqual({ guncelleme: '2026-10-02T00:00:00.000Z', tamam: ['tr', 'en'] })
  })
})
