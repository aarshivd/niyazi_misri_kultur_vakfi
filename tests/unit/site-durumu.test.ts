import { describe, expect, it } from 'vitest'
import { KONTROLLER } from '@/lib/site-durumu/kontroller'
import { kontrolleriCalistir, ozetle } from '@/lib/site-durumu/hesapla'
import { META } from '@/lib/site-durumu/meta'
import type { Belge, Kontrol, SiteBulgusu, SiteVerisi } from '@/lib/site-durumu/tipler'
import { sistemDurumuCoz } from '@/lib/sistem-durumu'
import { zamanliIsCozuldu } from '@/lib/site-durumu/is-durumu'

// 27 Ekim 2026 Salı 16.28 (İstanbul) — tasarımın çizildiği an.
const SIMDI = new Date('2026-10-27T13:28:00.000Z')

function bos(): SiteVerisi {
  return {
    simdi: SIMDI.toISOString(),
    yayindakiDiller: ['tr'],
    duyurular: [],
    dersler: [],
    takvimNotlari: [],
    sayfalar: [],
    sozler: [],
    eserler: [],
    medreseler: [],
    programlar: [],
    noktalar: [],
    kurul: [],
    medya: [],
    konumGirilmis: {},
    siteAyarlari: null,
    gorunum: null,
    yasal: null,
    vakfimiz: null,
    risale: null,
    arayuz: [],
    arayuzAnahtarlari: new Set(['nav.home', 'nav.about']),
    varsayilanMetin: (anahtar) => (anahtar === 'nav.home' ? 'Ana Sayfa' : undefined),
    dilKontrolu: { en: { durum: 'taslak' }, ar: { durum: 'tamam' } },
    sistem: sistemDurumuCoz({ firstSeenAt: '2026-10-20T00:00:00.000Z' }),
    sonDenetim: null,
    isHatalari: [],
    zamanliIsler: [],
    copSayilari: [],
    bekleyenTaslaklar: [],
    vakitler: { eksikYerler: [], yedekKaynak: false },
    motorBulgulari: [],
    sonDegisiklikler: [],
  }
}

const kontrol = (kimlik: string): Kontrol => {
  const k = KONTROLLER.find((x) => x.kimlik === kimlik)
  if (!k) throw new Error(`Kontrol yok: ${kimlik}`)
  return k
}
const calistir = (kimlik: string, veri: SiteVerisi, an: Date = SIMDI): SiteBulgusu[] => kontrol(kimlik).calistir(veri, an)
const kodlar = (b: SiteBulgusu[]) => b.map((x) => `${x.seviye}:${x.kimlik}`)
const motor = (kod: string, koleksiyon = 'announcements'): SiteVerisi['motorBulgulari'][number] => ({ koleksiyon, id: 7, baslik: 'Örnek', kod, seviye: 'uyari', mesaj: 'Ayrıntı.', alan: 'x' })

describe('kontrol listesi', () => {
  const TABLO = [
    'yer-tutucu', 'alt-metin', 'dusuk-cozunurluk', 'okunurluk', 'kayit-tarihi-gecti', 'acik-kayit-yok', 'kayit-iletisimsiz', 'sorumlu-eksik', 'yayin-onayi', 'genel-hat-yok',
    'ust-serit-suresi', 'kirik-baglanti', 'eski-adres', 'medrese-konum', 'yaklasan-ders-yok', 'vecize-yok', 'ana-sayfa-sayilari', 'sabit-duyuru', 'bildirim-gitmedi', 'ceviri-eksik',
    'dil-kontrolsuz', 'arayuz-varsayilan-degisti', 'arayuz-anahtar-yok', 'bitisik-bolum', 'sayfa-baglantisiz', 'taslak-bekliyor', 'zamanli-yayin', 'zamanli-yayin-hatasi', 'eksik-gorsel',
    'cop-kutusu', 'namaz-vakti', 'namaz-kaynagi', 'is-gecikti', 'gece-denetimi',
  ]
  it("docs/12 tablosundaki her satırın bir kontrolü ve üst verisi var; fazladan kontrol yok", () => {
    expect(KONTROLLER.map((k) => k.kimlik).sort()).toEqual([...TABLO].sort())
    expect(Object.keys(META).sort()).toEqual([...TABLO].sort())
  })
  it('boş veride hiçbir kontrol çökmez; yalnızca beklenen bulgular çıkar', () => {
    const b = kontrolleriCalistir(bos(), SIMDI)
    const k = kodlar(b)
    expect(k).toContain('info:acik-kayit-yok')
    // Kurulum 7 gün önce yapılmış, iş hiç çalışmamış: hata.
    expect(k).toContain('error:is-gecikti')
    expect(k).toContain('warning:yaklasan-ders-yok')
    expect(k).toContain('warning:vecize-yok')
  })
  it('çalışmayan bir kontrol ekranı çökertmez; kendi bulgusunu üretir', () => {
    const bozuk: Kontrol = { kimlik: 'yer-tutucu', calistir: () => { throw new Error('x') } }
    const b = kontrolleriCalistir(bos(), SIMDI, [bozuk])
    expect(b).toHaveLength(1)
    expect(b[0]?.mesaj).toContain('çalıştırılamadı')
  })
  it('bulgular önce hata, sonra uyarı, sonra bilgi sıralanır; özet sayar', () => {
    const v = bos()
    v.vakitler.eksikYerler = ['merkez']
    v.sozler = []
    const b = kontrolleriCalistir(v, SIMDI)
    const seviyeler = b.map((x) => x.seviye)
    expect([...seviyeler].sort((a, c) => ['error', 'warning', 'info'].indexOf(a) - ['error', 'warning', 'info'].indexOf(c))).toEqual(seviyeler)
    const o = ozetle(b)
    expect(o.error + o.warning + o.info).toBe(b.length)
    expect(o.error).toBeGreaterThan(0)
  })
  it('her bulgunun nedeni ve çözümü dolu; düzeltme adresi /admin ile başlar', () => {
    const v = bos()
    v.programlar = [{ id: 1, key: 'kuran', status: 'open', deadline: '2026-10-01' }]
    v.vakitler.eksikYerler = ['merkez']
    for (const b of kontrolleriCalistir(v, SIMDI)) {
      expect(b.neden.length, b.kimlik).toBeGreaterThan(5)
      expect(b.cozum.length, b.kimlik).toBeGreaterThan(5)
      if (b.duzelt) expect(b.duzelt, b.kimlik).toMatch(/^\/admin\//)
    }
  })
})

describe('kayıt ve iletişim', () => {
  const program = (ek: Belge = {}): Belge => ({ id: 1, key: 'kuran', title: { tr: 'Kur\'an-ı Kerim' }, status: 'open', ...ek })
  const nokta = (ek: Belge = {}): Belge => ({ id: 10, phone: '0 555', whatsapp: null, publishConsent: true, programs: [1], regions: ['merkez', 'darende', 'akcadag', 'dogansehir', 'hekimhan', 'diger'], ...ek })

  it('kayit-tarihi-gecti: açık ve tarihi geçmiş uyarı; tarihi gelecekteki veya kapalı program temiz', () => {
    const v = bos()
    v.programlar = [program({ deadline: '2026-10-01' })]
    expect(kodlar(calistir('kayit-tarihi-gecti', v))).toEqual(['warning:kayit-tarihi-gecti'])
    v.programlar = [program({ deadline: '2026-11-15' }), program({ id: 2, status: 'closed', deadline: '2026-10-01' })]
    expect(calistir('kayit-tarihi-gecti', v)).toEqual([])
  })
  it('acik-kayit-yok: hiçbiri açık değilse bilgi', () => {
    const v = bos()
    v.programlar = [program({ status: 'closed' })]
    expect(kodlar(calistir('acik-kayit-yok', v))).toEqual(['info:acik-kayit-yok'])
    v.programlar = [program()]
    expect(calistir('acik-kayit-yok', v)).toEqual([])
  })
  it('kayit-iletisimsiz: seçilmemiş, yayında olmayan ve numarasız iletişim noktası hata', () => {
    const v = bos()
    v.programlar = [program()]
    expect(calistir('kayit-iletisimsiz', v)[0]?.mesaj).toContain('seçilmemiş')
    v.programlar = [program({ defaultContact: 99 })]
    expect(calistir('kayit-iletisimsiz', v)[0]?.mesaj).toContain('yayında değil')
    v.programlar = [program({ defaultContact: 10 })]
    v.noktalar = [nokta({ phone: '', whatsapp: '' })]
    expect(kodlar(calistir('kayit-iletisimsiz', v))).toEqual(['error:kayit-iletisimsiz'])
    v.noktalar = [nokta()]
    expect(calistir('kayit-iletisimsiz', v)).toEqual([])
  })
  it('kayit-iletisimsiz: kapalı program denetlenmez', () => {
    const v = bos()
    v.programlar = [program({ status: 'closed' })]
    expect(calistir('kayit-iletisimsiz', v)).toEqual([])
  })
  it('sorumlu-eksik: eksik program × bölge birleşimini adıyla söyler', () => {
    const v = bos()
    v.programlar = [program()]
    v.noktalar = [nokta({ regions: ['merkez', 'darende'] })]
    const b = calistir('sorumlu-eksik', v)
    expect(kodlar(b)).toEqual(['warning:sorumlu-eksik'])
    expect(b[0]?.mesaj).toContain('Hekimhan')
    expect(b[0]?.mesaj).not.toContain('Darende,')
    v.noktalar = [nokta()]
    expect(calistir('sorumlu-eksik', v)).toEqual([])
  })
  it('yayin-onayi: onaysız iletişim noktası ve medrese bilgi; yalnızca yöneticiye', () => {
    const v = bos()
    v.noktalar = [nokta({ publishConsent: false })]
    v.medreseler = [{ id: 1, contactConsent: false }, { id: 2, contactConsent: true }]
    const b = calistir('yayin-onayi', v)
    expect(kodlar(b)).toEqual(['info:yayin-onayi', 'info:yayin-onayi'])
    expect(b.every((x) => x.yalnizYonetici)).toBe(true)
    v.noktalar = [nokta()]
    v.medreseler = [{ id: 2, contactConsent: true }]
    expect(calistir('yayin-onayi', v)).toEqual([])
  })
  it('genel-hat-yok: boş telefon ve WhatsApp ayrı hata', () => {
    const v = bos()
    v.siteAyarlari = { contact: { phone: '', whatsapp: '0 555' } }
    const b = calistir('genel-hat-yok', v)
    expect(kodlar(b)).toEqual(['error:genel-hat-yok'])
    expect(b[0]?.mesaj).toContain('telefon')
    v.siteAyarlari = { contact: { phone: '1', whatsapp: '2' } }
    expect(calistir('genel-hat-yok', v)).toEqual([])
    v.siteAyarlari = null
    expect(calistir('genel-hat-yok', v)).toEqual([])
  })
})

describe('içerik', () => {
  it('yer-tutucu: köşeli parantezli değer uyarı (ham metin ve zengin metinde); rakamlı [1] ve normal metin temiz', () => {
    const v = bos()
    v.medreseler = [{ id: 3, name: { tr: 'Merkez' }, phone: { tr: '[Telefon]' }, about: { tr: 'Normal metin [1] dipnot' } }]
    const b = calistir('yer-tutucu', v)
    expect(kodlar(b)).toEqual(['warning:yer-tutucu'])
    expect(b[0]?.mesaj).toContain('[Telefon]')
    expect(b[0]?.duzelt).toBe('/admin/collections/madrasas/3?alan=phone')
    v.medreseler = [{ id: 3, phone: { tr: '0 555' }, about: { tr: 'Normal metin [1]' } }]
    expect(calistir('yer-tutucu', v)).toEqual([])
    v.medreseler = []
    v.yasal = { legal: { kvkk: { tr: { root: { type: 'root', children: [{ type: 'paragraph', children: [{ type: 'text', text: '[E-posta] adresine yazın' }] }] } } } } }
    expect(calistir('yer-tutucu', v)[0]?.yalnizYonetici).toBe(true)
  })
  it('ust-serit-suresi: etkin şeridin bitiş tarihi geçtiyse bilgi', () => {
    const v = bos()
    v.siteAyarlari = { topStrip: { active: true, endDate: '2026-10-01' } }
    expect(kodlar(calistir('ust-serit-suresi', v))).toEqual(['info:ust-serit-suresi'])
    v.siteAyarlari = { topStrip: { active: true, endDate: '2026-12-01' } }
    expect(calistir('ust-serit-suresi', v)).toEqual([])
    v.siteAyarlari = { topStrip: { active: false, endDate: '2026-10-01' } }
    expect(calistir('ust-serit-suresi', v)).toEqual([])
  })
  it('medrese-konum: konumu olmayan yayındaki medrese uyarı', () => {
    const v = bos()
    v.medreseler = [{ id: 1, name: { tr: 'A' } }, { id: 2, name: { tr: 'B' } }]
    v.konumGirilmis = { '1': true, '2': false }
    const b = calistir('medrese-konum', v)
    expect(kodlar(b)).toEqual(['warning:medrese-konum'])
    expect(b[0]?.mesaj).toContain('B')
    expect(JSON.stringify(b)).not.toMatch(/\d{2}\.\d{3,}/)
  })
  it('yaklasan-ders-yok: 7 günde oturum yoksa uyarı; haftalık ders varsa temiz; pasif ders sayılmaz', () => {
    const v = bos()
    expect(kodlar(calistir('yaklasan-ders-yok', v))).toEqual(['warning:yaklasan-ders-yok'])
    v.dersler = [{ id: 1, title: { tr: 'Ders' }, type: 'umumi', period: 'haftalik', day: 'per', time: '19.30', exceptions: [] }]
    expect(calistir('yaklasan-ders-yok', v)).toEqual([])
    v.dersler = [{ ...v.dersler[0]!, active: false }]
    expect(kodlar(calistir('yaklasan-ders-yok', v))).toEqual(['warning:yaklasan-ders-yok'])
  })
  it('vecize-yok: işaretli söz yoksa uyarı', () => {
    const v = bos()
    v.sozler = [{ id: 1, showInHero: false }]
    expect(kodlar(calistir('vecize-yok', v))).toEqual(['warning:vecize-yok'])
    v.sozler = [{ id: 1, showInHero: true }]
    expect(calistir('vecize-yok', v)).toEqual([])
  })
  it('ana-sayfa-sayilari: 5\'ten az hizmet veya eser uyarı', () => {
    const v = bos()
    const hizmetler = (n: number, isaretli: number) => Array.from({ length: n }, (_, i) => ({ showOnHome: i < isaretli }))
    v.vakfimiz = { services: hizmetler(3, 3) }
    v.eserler = Array.from({ length: 5 }, (_, i) => ({ id: i, kind: 'eser', showOnHome: true }))
    const b = calistir('ana-sayfa-sayilari', v)
    expect(b).toHaveLength(1)
    expect(b[0]?.mesaj).toContain('işaretli 3 hizmet')
    // 8 hizmet var ama yalnızca 2'si ana sayfada gösterilecek: ana sayfa 2 kart çizer, uyarı gerekir.
    v.vakfimiz = { services: hizmetler(8, 2) }
    expect(calistir('ana-sayfa-sayilari', v)[0]?.mesaj).toContain('işaretli 2 hizmet')
    // 5 hizmetin hiçbiri işaretli değil: bölüm boş kalır, uyarı gerekir.
    v.vakfimiz = { services: hizmetler(5, 0) }
    expect(calistir('ana-sayfa-sayilari', v)[0]?.mesaj).toContain('işaretli 0 hizmet')
    v.vakfimiz = { services: hizmetler(5, 5) }
    expect(calistir('ana-sayfa-sayilari', v)).toEqual([])
    v.eserler = v.eserler.slice(0, 4)
    expect(calistir('ana-sayfa-sayilari', v)[0]?.mesaj).toContain('4 eser')
  })
  it('sabit-duyuru: birden çok sabitlenmiş duyuru bilgi', () => {
    const v = bos()
    v.duyurular = [{ id: 1, pinned: true, title: { tr: 'A' } }, { id: 2, pinned: true, title: { tr: 'B' } }]
    expect(kodlar(calistir('sabit-duyuru', v))).toEqual(['info:sabit-duyuru'])
    v.duyurular = [{ id: 1, pinned: true }, { id: 2, pinned: false }]
    expect(calistir('sabit-duyuru', v)).toEqual([])
  })
  it('bildirim-gitmedi: 1 saatten eski ve gönderilmemişse uyarı; yeni veya gönderilmişse temiz', () => {
    const v = bos()
    v.duyurular = [{ id: 1, title: { tr: 'A' }, sendNotification: true, notificationSentAt: null, updatedAt: '2026-10-27T10:00:00.000Z' }]
    expect(kodlar(calistir('bildirim-gitmedi', v))).toEqual(['warning:bildirim-gitmedi'])
    v.duyurular = [{ id: 1, sendNotification: true, updatedAt: '2026-10-27T13:00:00.000Z' }]
    expect(calistir('bildirim-gitmedi', v)).toEqual([])
    // Editörün girdiği görünen yayın tarihi (geçmişe ayarlı) gerçek yayın anı değildir: yeni kaydedilmiş duyuru hemen uyarılmaz.
    v.duyurular = [{ id: 1, sendNotification: true, publishedAt: '2026-01-01T00:00:00.000Z', updatedAt: '2026-10-27T13:20:00.000Z' }]
    expect(calistir('bildirim-gitmedi', v)).toEqual([])
    v.duyurular = [{ id: 1, sendNotification: true, notificationSentAt: '2026-10-27T10:05:00.000Z', updatedAt: '2026-10-27T10:00:00.000Z' }]
    expect(calistir('bildirim-gitmedi', v)).toEqual([])
  })
  it('taslak-bekliyor: bekleyen taslaklar bilgi', () => {
    const v = bos()
    v.bekleyenTaslaklar = [{ koleksiyon: 'announcements', global: null, id: 4, baslik: 'Duyuru', guncellendi: '2026-10-01' }, { koleksiyon: null, global: 'appearance', id: null, baslik: 'Görünüm', guncellendi: '2026-10-01' }]
    const b = calistir('taslak-bekliyor', v)
    expect(kodlar(b)).toEqual(['info:taslak-bekliyor', 'info:taslak-bekliyor'])
    expect(b[0]?.duzelt).toBe('/admin/collections/announcements/4')
    expect(b[1]?.duzelt).toBe('/admin/globals/appearance')
    expect(b[1]?.yalnizYonetici).toBe(true)
  })
  it('cop-kutusu: yalnızca dolu çöp kutuları bilgi', () => {
    const v = bos()
    v.copSayilari = [{ koleksiyon: 'announcements', etiket: 'Duyurular', adet: 2 }, { koleksiyon: 'lessons', etiket: 'Dersler', adet: 0 }]
    const b = calistir('cop-kutusu', v)
    expect(kodlar(b)).toEqual(['info:cop-kutusu'])
    expect(b[0]?.duzelt).toBe('/admin/collections/announcements/trash')
  })
})

describe('görsel', () => {
  it('alt-metin: süs olmayan görselde yayındaki dilin alt metni boşsa uyarı', () => {
    const v = bos()
    v.yayindakiDiller = ['tr', 'en']
    v.medya = [
      { id: 1, filename: 'a.webp', alt: { tr: 'Açıklama', en: '' }, decorative: false },
      { id: 2, filename: 'b.webp', alt: {}, decorative: true },
      { id: 3, filename: 'c.webp', alt: { tr: 'x', en: 'y' } },
    ]
    const b = calistir('alt-metin', v)
    expect(kodlar(b)).toEqual(['warning:alt-metin'])
    expect(b[0]?.mesaj).toContain('a.webp')
    expect(b[0]?.mesaj).toContain('English')
  })
  it('dusuk-cozunurluk: motor bulguları uyarı olarak, yalnızca yönetici kaydında yöneticiye', () => {
    const v = bos()
    v.motorBulgulari = [motor('gorsel-kucuk'), motor('gorsel-onerilen-alti', 'appearance'), motor('adres-hedef-yok')]
    const b = calistir('dusuk-cozunurluk', v)
    expect(kodlar(b)).toEqual(['warning:dusuk-cozunurluk', 'warning:dusuk-cozunurluk'])
    expect(b[1]?.yalnizYonetici).toBe(true)
    expect(b[1]?.duzelt).toBe('/admin/globals/appearance?alan=x')
  })
  it('okunurluk: parlak ana gösterim görseli ve düşük örtüde hata/uyarı; koyu görselde temiz', () => {
    const v = bos()
    v.medya = [{ id: 1, luminance: { start: 0.95, end: 0.2 } }, { id: 2, luminance: { start: 0.02, end: 0.02 } }, { id: 3, luminance: { start: 0.4, end: 0.4 } }]
    v.gorunum = { theme: 'zumrut', hero: { image: 1, overlay: 40 }, pageImages: {} }
    const hata = calistir('okunurluk', v)
    expect(kodlar(hata)).toEqual(['error:okunurluk'])
    expect(hata[0]?.mesaj).toContain('Önerilen örtü koyuluğu: 80')
    v.gorunum = { theme: 'zumrut', hero: { image: 3, overlay: 40 }, pageImages: {} }
    expect(kodlar(calistir('okunurluk', v))).toEqual(['warning:okunurluk'])
    v.gorunum = { theme: 'zumrut', hero: { image: 2, overlay: 40 }, pageImages: {} }
    expect(calistir('okunurluk', v)).toEqual([])
  })
  it('okunurluk: parlak sayfa başlığı görseli yalnızca uyarı', () => {
    const v = bos()
    v.medya = [{ id: 1, luminance: { start: 0.9, end: 0.9 } }, { id: 2, luminance: { start: 0.01, end: 0.01 } }]
    v.gorunum = { theme: 'zumrut', hero: { image: 2, overlay: 60 }, pageImages: { aboutHero: { image: 1 } } }
    expect(kodlar(calistir('okunurluk', v))).toEqual(['warning:okunurluk'])
  })
  it('eksik-gorsel: boş görünüm yuvası, fotoğrafsız medrese ve görselsiz "görsel ve metin" bloğu', () => {
    const v = bos()
    v.gorunum = { logo: 1, hero: { image: null }, pageImages: {} }
    v.medreseler = [{ id: 1, name: { tr: 'A' }, photos: [] }, { id: 2, name: { tr: 'B' }, photos: [5] }]
    v.sayfalar = [{ id: 1, title: { tr: 'S' }, layout: [{ blockType: 'imageText', image: null }, { blockType: 'imageText', image: 4 }] }]
    const b = calistir('eksik-gorsel', v)
    expect(b.filter((x) => x.mesaj.includes('Ana gösterim'))).toHaveLength(1)
    expect(b.filter((x) => x.mesaj.includes('"A" medresesinde'))).toHaveLength(1)
    expect(b.filter((x) => x.mesaj.includes('"S" sayfasındaki'))).toHaveLength(1)
    expect(b.every((x) => x.seviye === 'warning')).toBe(true)
    v.gorunum = null
    v.medreseler = []
    v.sayfalar = []
    expect(calistir('eksik-gorsel', v)).toEqual([])
  })
})

describe('bağlantı ve düzen', () => {
  it('kirik-baglanti: adres ve zengin metin hataları; eski adres ve görsel kodları değil', () => {
    const v = bos()
    v.motorBulgulari = [motor('adres-hedef-yok'), motor('adres-gizli-bolum'), motor('baglanti-yayinda-degil'), motor('adres-eski'), motor('gorsel-kucuk')]
    expect(kodlar(calistir('kirik-baglanti', v))).toEqual(['error:kirik-baglanti', 'error:kirik-baglanti', 'error:kirik-baglanti'])
  })
  it('eski-adres: yalnızca eski adres bulgusu uyarı', () => {
    const v = bos()
    v.motorBulgulari = [motor('adres-eski'), motor('adres-hedef-yok')]
    expect(kodlar(calistir('eski-adres', v))).toEqual(['warning:eski-adres'])
  })
  it('sayfa-baglantisiz: hiçbir yerden bağlanmayan sayfa bilgi; alt bilgi, düğme veya zengin metin bağlantısı varsa temiz', () => {
    const v = bos()
    v.sayfalar = [{ id: 1, slug: 'yaz-okulu', title: { tr: 'Yaz Okulu' }, layout: [] }]
    expect(kodlar(calistir('sayfa-baglantisiz', v))).toEqual(['info:sayfa-baglantisiz'])
    v.gorunum = { footerLinks: { about: [{ href: '/yaz-okulu' }] } }
    expect(calistir('sayfa-baglantisiz', v)).toEqual([])
    v.gorunum = null
    v.duyurular = [{ id: 2, content: { tr: { root: { type: 'root', children: [{ type: 'paragraph', children: [{ type: 'link', fields: { url: '/yaz-okulu#kayit' }, children: [{ type: 'text', text: 'Tıklayın' }] }] }] } } } }]
    expect(calistir('sayfa-baglantisiz', v)).toEqual([])
    v.duyurular = [{ id: 2, title: { tr: 'Başka /yaz-okulu-2 metni' } }]
    expect(kodlar(calistir('sayfa-baglantisiz', v))).toEqual(['info:sayfa-baglantisiz'])
  })
  it('bitisik-bolum: aynı tonda art arda bölümler uyarı', () => {
    const v = bos()
    v.gorunum = { homeSections: [{ section: 'risale', visible: true }, { section: 'kayit', visible: true }, { section: 'dersler', visible: true }, { section: 'hizmetler', visible: true }, { section: 'medreseler', visible: true }, { section: 'akis', visible: true }, { section: 'vecize', visible: true }] }
    expect(calistir('bitisik-bolum', v)).toEqual([])
    v.gorunum = { homeSections: [{ section: 'risale', visible: true }, { section: 'dersler', visible: true }, { section: 'kayit', visible: true }, { section: 'hizmetler', visible: true }, { section: 'medreseler', visible: true }, { section: 'akis', visible: true }, { section: 'vecize', visible: true }] }
    // risale + dersler (ikisi koyu) ve kayit + hizmetler (ikisi açık) art arda.
    expect(kodlar(calistir('bitisik-bolum', v))).toEqual(['warning:bitisik-bolum', 'warning:bitisik-bolum'])
  })
})

describe('dil ve çeviri', () => {
  it('ceviri-eksik: yayındaki dillerde tamam olmayan kayıtlar bilgi; yalnızca Türkçe yayındaysa yok', () => {
    const v = bos()
    v.duyurular = [{ id: 1, translationStatus: { tr: 'tamam', en: 'taslak' } }, { id: 2, translationStatus: { tr: 'tamam', en: 'tamam' } }]
    expect(calistir('ceviri-eksik', v)).toEqual([])
    v.yayindakiDiller = ['tr', 'en']
    const b = calistir('ceviri-eksik', v)
    expect(kodlar(b)).toEqual(['info:ceviri-eksik'])
    expect(b[0]?.mesaj).toContain('1 duyuru')
  })
  it('dil-kontrolsuz: yayındaki ama kontrolden geçmemiş dil uyarı', () => {
    const v = bos()
    v.yayindakiDiller = ['tr', 'en', 'ar']
    const b = calistir('dil-kontrolsuz', v)
    expect(kodlar(b)).toEqual(['warning:dil-kontrolsuz'])
    expect(b[0]?.mesaj).toContain('English')
    v.yayindakiDiller = ['tr']
    expect(calistir('dil-kontrolsuz', v)).toEqual([])
  })
  it('arayuz-varsayilan-degisti: kaydedilen öntanımlı bugünküyle farklıysa uyarı', () => {
    const v = bos()
    v.arayuz = [{ id: 1, key: 'nav.home', value: { tr: 'Başlangıç' }, defaultAtSave: { tr: 'Anasayfa' } }]
    expect(kodlar(calistir('arayuz-varsayilan-degisti', v))).toEqual(['warning:arayuz-varsayilan-degisti'])
    v.arayuz = [{ id: 1, key: 'nav.home', value: { tr: 'Başlangıç' }, defaultAtSave: { tr: 'Ana Sayfa' } }]
    expect(calistir('arayuz-varsayilan-degisti', v)).toEqual([])
    v.arayuz = [{ id: 1, key: 'nav.home', value: { tr: 'Başlangıç' }, defaultAtSave: { tr: 'Anasayfa' }, deletedAt: '2026-10-01' }]
    expect(calistir('arayuz-varsayilan-degisti', v)).toEqual([])
  })
  it('arayuz-anahtar-yok: artık var olmayan anahtar bilgi', () => {
    const v = bos()
    v.arayuz = [{ id: 1, key: 'eski.anahtar', value: { tr: 'x' } }, { id: 2, key: 'nav.home', value: { tr: 'x' } }, { id: 3, key: 'eski.silinmis', deletedAt: 'x' }]
    expect(kodlar(calistir('arayuz-anahtar-yok', v))).toEqual(['info:arayuz-anahtar-yok'])
  })
})

describe('yalnızca yöneticinin yazabildiği kayıtlar', () => {
  it('düzeltme adresi Görünüm, Diller ve yasal metinler veya Arayüz metinlerine gidiyorsa "Yöneticiye iletin" işareti otomatik gelir', () => {
    const v = bos()
    v.copSayilari = [
      { koleksiyon: 'ui-texts', etiket: 'Arayüz metinleri', adet: 1 },
      { koleksiyon: 'announcements', etiket: 'Duyurular', adet: 1 },
    ]
    const cop = calistir('cop-kutusu', v)
    expect(cop.find((b) => b.mesaj.startsWith('Arayüz'))?.yalnizYonetici).toBe(true)
    expect(cop.find((b) => b.mesaj.startsWith('Duyurular'))?.yalnizYonetici).toBeUndefined()
    v.isHatalari = [{ id: 1, taskSlug: 'schedulePublish', tur: 'publish', koleksiyon: null, global: 'appearance', kayitKimligi: null, ad: 'Görünüm ve düzen', hata: null, zaman: null }]
    expect(calistir('zamanli-yayin-hatasi', v)[0]?.yalnizYonetici).toBe(true)
    v.sonDenetim = {
      id: 3,
      baslangic: null,
      bitis: null,
      sonuc: 'error',
      bulgular: [{ check: 'tarama-sayfa-durumu', level: 'error', message: 'x', url: '/tr', fix: null, adminUrl: '/admin/globals/admin-settings' }],
    }
    expect(calistir('gece-denetimi', v)[0]?.yalnizYonetici).toBe(true)
  })
  it('zamanlanmış iş sonradan elle çözüldüyse çözüldü sayılır', () => {
    // yayın: kayıt iş zamanından SONRA yayınlandıysa çözülmüştür
    expect(zamanliIsCozuldu('publish', { durum: 'published', guncellendi: '2026-10-27T12:00:00.000Z' }, '2026-10-27T10:00:00.000Z')).toBe(true)
    expect(zamanliIsCozuldu('publish', { durum: 'published', guncellendi: '2026-10-27T09:00:00.000Z' }, '2026-10-27T10:00:00.000Z')).toBe(false)
    expect(zamanliIsCozuldu('publish', { durum: 'draft', guncellendi: '2026-10-27T12:00:00.000Z' }, '2026-10-27T10:00:00.000Z')).toBe(false)
    expect(zamanliIsCozuldu('publish', { durum: null, guncellendi: null }, null)).toBe(false)
    // yayından kaldırma: kayıt şimdi taslaksa çözülmüştür
    expect(zamanliIsCozuldu('unpublish', { durum: 'draft', guncellendi: null }, null)).toBe(true)
    expect(zamanliIsCozuldu('unpublish', { durum: 'published', guncellendi: null }, null)).toBe(false)
    expect(zamanliIsCozuldu(null, { durum: 'published', guncellendi: null }, null)).toBe(false)
  })
})

describe('sistem ve işler', () => {
  it('zamanli-yayin: ileri tarihli işler bilgi', () => {
    const v = bos()
    v.zamanliIsler = [{ tur: 'publish', koleksiyon: 'announcements', global: null, kayitKimligi: 3, ad: 'Duyuru', zaman: '2026-10-28T09:00:00.000Z' }]
    const b = calistir('zamanli-yayin', v)
    expect(kodlar(b)).toEqual(['info:zamanli-yayin'])
    expect(b[0]?.mesaj).toContain('yayını')
    expect(b[0]?.duzelt).toBe('/admin/collections/announcements/3')
  })
  it('zamanli-yayin-hatasi: yalnızca zamanlanmış yayın işlerinin hatası, hata seviyesinde', () => {
    const v = bos()
    v.isHatalari = [
      { id: 1, taskSlug: 'schedulePublish', tur: 'publish', koleksiyon: 'announcements', global: null, kayitKimligi: 3, ad: 'Duyuru', hata: 'Engel var', zaman: '2026-10-27T10:00:00.000Z' },
      { id: 2, taskSlug: 'bildirimGonder', tur: null, koleksiyon: null, global: null, kayitKimligi: null, ad: 'x', hata: null, zaman: null },
    ]
    const b = calistir('zamanli-yayin-hatasi', v)
    expect(kodlar(b)).toEqual(['error:zamanli-yayin-hatasi'])
    expect(b[0]?.mesaj).toContain('Engel var')
    expect(b[0]?.duzelt).toBe('/admin/collections/announcements/3')
  })
  it('namaz-vakti: yarın vakti olmayan yerler hata; namaz-kaynagi: yedek kaynak bilgi', () => {
    const v = bos()
    v.vakitler = { eksikYerler: ['darende', 'merkez'], yedekKaynak: true }
    const b = calistir('namaz-vakti', v)
    expect(kodlar(b)).toEqual(['error:namaz-vakti'])
    expect(b[0]?.mesaj).toContain('2 yerin')
    expect(kodlar(calistir('namaz-kaynagi', v))).toEqual(['info:namaz-kaynagi'])
    v.vakitler = { eksikYerler: ['darende'], yedekKaynak: false, ornekVeri: true }
    expect(kodlar(calistir('namaz-vakti', v))).toEqual(['warning:namaz-vakti'])
    v.vakitler = { eksikYerler: [], yedekKaynak: false }
    expect(calistir('namaz-vakti', v)).toEqual([])
    expect(calistir('namaz-kaynagi', v)).toEqual([])
  })
  it('is-gecikti: 26 saatten eski başarı hata; yeni kurulumda hiç çalışmamış iş yalnızca bilgi, eski kurulumda hata', () => {
    const taze = '2026-10-27T09:00:00.000Z'
    const eski = '2026-10-25T09:00:00.000Z'
    const v = bos()
    v.sistem = sistemDurumuCoz({
      firstSeenAt: '2026-10-01T00:00:00.000Z',
      jobs: { nightlyRefresh: { lastSuccessAt: taze }, prayerTimes: { lastSuccessAt: eski }, siteCheck: { lastSuccessAt: taze } },
    })
    const b = calistir('is-gecikti', v)
    expect(kodlar(b)).toEqual(['error:is-gecikti'])
    expect(b[0]?.mesaj).toContain('Namaz vakitleri')

    v.sistem = sistemDurumuCoz({ firstSeenAt: '2026-10-27T10:00:00.000Z' })
    expect(kodlar(calistir('is-gecikti', v))).toEqual(['info:is-gecikti', 'info:is-gecikti', 'info:is-gecikti'])

    v.sistem = sistemDurumuCoz({ firstSeenAt: '2026-10-01T00:00:00.000Z' })
    expect(kodlar(calistir('is-gecikti', v))).toEqual(['error:is-gecikti', 'error:is-gecikti', 'error:is-gecikti'])

    v.sistem = sistemDurumuCoz({ firstSeenAt: null })
    expect(kodlar(calistir('is-gecikti', v))).toEqual(['info:is-gecikti', 'info:is-gecikti', 'info:is-gecikti'])
  })
  it('gece-denetimi: temiz sonuçta bulgu yok; hata ve uyarılar bağlantısıyla; bilgi taşınmaz', () => {
    const v = bos()
    v.sonDenetim = { id: 9, baslangic: null, bitis: null, sonuc: 'clean', bulgular: [] }
    expect(calistir('gece-denetimi', v)).toEqual([])
    // Sonuç "temiz" (hata yok) olsa da tarama UYARILARI ekranda görünür; veri kontrolünün aynısı olan `tarama-yer-tutucu` tekrarlanmaz.
    v.sonDenetim = {
      id: 9,
      baslangic: null,
      bitis: null,
      sonuc: 'clean',
      bulgular: [
        { check: 'tarama-h1-yok', level: 'warning', message: 'Sayfada ana başlık (h1) yok.', url: '/tr/x', fix: null, adminUrl: null },
        { check: 'tarama-yer-tutucu', level: 'warning', message: 'Köşeli parantezli yer tutucu', url: '/tr', fix: null, adminUrl: null },
      ],
    }
    expect(kodlar(calistir('gece-denetimi', v))).toEqual(['warning:gece-denetimi'])
    v.sonDenetim = {
      id: 9,
      baslangic: null,
      bitis: null,
      sonuc: 'error',
      bulgular: [
        { check: 'tarama-sayfa-durumu', level: 'error', message: '/tr/x 404 döndü', url: '/tr/x', fix: 'Sayfayı düzeltin', adminUrl: '/admin/collections/pages/1' },
        { check: 'tarama-eski-adres', level: 'warning', message: 'Eski adres', url: null, fix: null, adminUrl: null },
        { check: 'tarama-bilgi', level: 'info', message: 'Bilgi', url: null, fix: null, adminUrl: null },
        { check: 'yer-tutucu', level: 'warning', message: 'Veri kontrolü bulgusu (burada tekrarlanmaz)', url: null, fix: null, adminUrl: null },
      ],
    }
    const b = calistir('gece-denetimi', v)
    expect(kodlar(b)).toEqual(['error:gece-denetimi', 'warning:gece-denetimi'])
    expect(b[0]?.duzelt).toBe('/admin/collections/pages/1')
    expect(b[0]?.adres).toBe('/tr/x')
    expect(b[1]?.duzelt).toBe('/admin/collections/site-checks/9')
  })
})
