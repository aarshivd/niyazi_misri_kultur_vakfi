// Ekran → uygulama adresi eşlemesi (docs/10-test-ve-kabul.md → "Ekran → uygulama adresi eşlemesi").
// Bu dosya Node'un yerel TypeScript desteğiyle de yüklenir (scripts/test-gorsel.mjs): yalnızca silinebilir tür sözdizimi kullanın.
//
// `hazir: false` olan ekran atlanır (tasarım görüntüsü yine üretilir; "geçti" sayılmaz). Sayfa görevi kendi ekranlarını `hazir: true` yapar.

export type Genislik = 'masaustu' | 'telefon'
export type Kip = 'html' | 'jpg'

/** Tarayıcı penceresi (css px): referans genişlikler. */
export const PENCERE = {
  masaustu: { width: 1440, height: 900 },
  telefon: { width: 390, height: 844 },
} as const

export type Adim =
  { tikla: { rol: 'button' | 'link' | 'tab' | 'radio'; ad: string } } | { bekleSecici: string }

/** Alınacak görüntü: tam sayfa · ilk ekran (pencere) · açık panelin tamamı · ilk N piksel · tek bölüm. */
export type Goruntu = 'tam' | 'ekran' | 'panel' | { ilk: number } | { bolum: string }

export type GenislikAyari = {
  adres: string
  adimlar?: Adim[]
  goruntu: Goruntu
}

export type Ekran = {
  /** Önek eşleşmesinde kullanılan ad; tasarım dosyası adıdır (`--` sonrası yalnızca JPG durumu). */
  ad: string
  hazir: boolean
  /** Tasarım kaynağı: `html` → design/ekranlar/…/<ad>.html · `jpg` → design/goruntuler/…/<ad>[-NN].jpg */
  kip: Kip
  genislikler: Partial<Record<Genislik, GenislikAyari>>
  /** Yalnızca kabuk (+ ana gösterim) karşılaştırılır; bkz. `--kabuk`. */
  kabuk?: 'kabuk' | 'menu' | 'kabuk-ve-ana-gosterim'
  /** `--kabuk` adsız verilince bu ekranlar çalışır. */
  kabukVarsayilan?: boolean
}

/** Kabuk parçaları: tasarım (reference.css) ve uygulama seçicisi. Uygulama tarafı `data-kabuk` özniteliğini görev 05'te taşır. */
export const KABUK_PARCALARI = {
  ustSerit: { ad: 'Üst şerit', tasarim: '.site .tb', uygulama: '[data-kabuk="ust-serit"]' },
  ustCubuk: { ad: 'Üst çubuk', tasarim: '.site .hdr', uygulama: '[data-kabuk="ust-cubuk"]' },
  altBilgi: { ad: 'Alt bilgi', tasarim: '.site > footer.ft', uygulama: '[data-kabuk="alt-bilgi"]' },
  sekmeCubugu: {
    ad: 'Sekme çubuğu',
    tasarim: '.site > nav.tabbar',
    uygulama: '[data-kabuk="sekme-cubugu"]',
  },
  menu: { ad: 'Menü', tasarim: '.site > .sheet', uygulama: '[data-kabuk="menu"]' },
  anaGosterim: {
    ad: 'Ana gösterim',
    tasarim: '.site > section.hero',
    uygulama: 'main > section:first-of-type',
  },
} as const

/** Bölüm eşlemesi (HTML kipi): tasarımda `.site > section, .site > footer`, uygulamada `main > section` + alt bilgi. */
export const BOLUM_SECICILERI = {
  tasarim: '.site > section, .site > footer',
  uygulama: 'main > section, [data-kabuk="alt-bilgi"]',
} as const

/** Açık panel (ders / medrese): `role="dialog"` (docs/03 → Erişilebilirlik). */
export const PANEL_SECICISI = '[role="dialog"]'

const tam: GenislikAyari = { adres: '', goruntu: 'tam' }
const iki = (adres: string, adres2: string = adres, goruntu: Goruntu = 'tam') => ({
  masaustu: { ...tam, adres, goruntu },
  telefon: { ...tam, adres: adres2, goruntu },
})

const DERS_MASAUSTU = '/tr/programlar?ders=risale-i-nurda-iman-ve-ahlak'
const DERS_TELEFON = '/tr/programlar?ders=genclik-bulusmasi-kitap-okuma-halkasi'

export const EKRANLAR: Ekran[] = [
  { ad: 'Ana-Sayfa', hazir: true, kip: 'html', kabukVarsayilan: true, genislikler: iki('/tr') },
  {
    ad: 'Ana-Sayfa--dil-secici-acik',
    hazir: true,
    kip: 'jpg',
    genislikler: {
      masaustu: {
        adres: '/tr',
        adimlar: [{ tikla: { rol: 'button', ad: 'Dil seçin' } }],
        goruntu: { ilk: 1800 },
      },
    },
  },
  {
    ad: 'Menu',
    hazir: true,
    kip: 'html',
    kabuk: 'menu',
    kabukVarsayilan: true,
    genislikler: {
      telefon: {
        adres: '/tr',
        adimlar: [{ tikla: { rol: 'button', ad: 'Menü' } }],
        goruntu: 'ekran',
      },
    },
  },
  {
    ad: 'Arapca-Ana-Sayfa',
    hazir: true,
    kip: 'html',
    // Tasarımdaki Arapça ana gösterim kısaltılmış bir örnektir (tanıtım filmi bağlantısı yok, sekme adı Arapça, başlık yazı tipi sürümü farklı:
    // test @fontsource Amiri'sini, uygulama Google'ın güncel Amiri'sini kullanır). Bu yüzden yalnızca kabuk (üst şerit, üst çubuk, alt bilgi,
    // sekme çubuğu) karşılaştırılır; Arapça ana gösterimin aynalanması ve yazı tipi elle kontrolünde ve e2e'dedir.
    kabuk: 'kabuk',
    kabukVarsayilan: true,
    genislikler: { telefon: { adres: '/ar', goruntu: 'tam' } },
  },
  {
    ad: 'Arapca-Menu',
    hazir: true,
    kip: 'html',
    kabuk: 'menu',
    kabukVarsayilan: true,
    genislikler: {
      telefon: {
        adres: '/ar',
        adimlar: [{ tikla: { rol: 'button', ad: 'القائمة' } }],
        goruntu: 'ekran',
      },
    },
  },
  { ad: 'Vakfimiz', hazir: true, kip: 'html', genislikler: iki('/tr/vakfimiz') },
  { ad: 'Risale-i-Nur', hazir: true, kip: 'html', genislikler: iki('/tr/risale-i-nur') },
  {
    ad: 'Risale-i-Nur--acik-durum',
    hazir: true,
    kip: 'jpg',
    genislikler: {
      telefon: {
        adres: '/tr/risale-i-nur',
        adimlar: [
          { tikla: { rol: 'button', ad: 'Hayatından önemli tarihler' } },
          { tikla: { rol: 'button', ad: 'Tüm tarihçeyi göster' } },
        ],
        goruntu: 'tam',
      },
    },
  },
  { ad: 'Programlar', hazir: true, kip: 'html', genislikler: iki('/tr/programlar') },
  {
    ad: 'Programlar--liste-gorunumu',
    hazir: true,
    kip: 'jpg',
    genislikler: { masaustu: { adres: '/tr/programlar?gorunum=liste', goruntu: 'tam' } },
  },
  {
    ad: 'Programlar-Ders-Paneli',
    hazir: true,
    kip: 'html',
    genislikler: iki(DERS_MASAUSTU, DERS_TELEFON, 'ekran'),
  },
  {
    ad: 'Programlar-Ders-Paneli--panel-tam',
    hazir: true,
    kip: 'jpg',
    genislikler: iki(DERS_MASAUSTU, DERS_TELEFON, 'panel'),
  },
  { ad: 'Medreseler', hazir: true, kip: 'html', genislikler: iki('/tr/medreseler') },
  {
    ad: 'Medreseler-Medrese-Paneli',
    hazir: true,
    kip: 'html',
    genislikler: iki('/tr/medreseler?medrese=merkez', '/tr/medreseler?medrese=merkez', 'ekran'),
  },
  {
    ad: 'Medreseler-Medrese-Paneli--panel-tam',
    hazir: true,
    kip: 'jpg',
    genislikler: iki('/tr/medreseler?medrese=merkez', '/tr/medreseler?medrese=merkez', 'panel'),
  },
  { ad: 'Duyurular', hazir: true, kip: 'html', genislikler: iki('/tr/duyurular') },
  {
    ad: 'Duyuru-Ayrintisi',
    hazir: true,
    kip: 'html',
    genislikler: iki('/tr/duyurular/kuran-i-kerim-kis-donemi-kayitlari-basladi'),
  },
  {
    ad: 'Kayit-ve-Iletisim',
    hazir: true,
    kip: 'html',
    genislikler: iki('/tr/kayit-ve-iletisim', '/tr/kayit-ve-iletisim?program=universite'),
  },
  {
    ad: 'Kayit-ve-Iletisim--lise-darende',
    hazir: true,
    kip: 'jpg',
    genislikler: {
      masaustu: {
        adres: '/tr/kayit-ve-iletisim?program=lise&bolge=darende',
        goruntu: { bolum: '#kayit' },
      },
    },
  },
]
