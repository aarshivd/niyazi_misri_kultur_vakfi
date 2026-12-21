// Bütün uzunluk, sayı ve görsel sınırlarının TEK kaynağı (docs/12 → "Uzunluk sınırları", "Görsel kuralları").
// `maxLength`, `minRows`, `maxRows`, karakter sayacı, denetim kutusu, alan açıklamaları ve zorlama verisi buradan üretilir;
// aynı sayı başka yerde yazılmaz. Değiştirmek kod değişikliğidir ve zorlama testinden geçmelidir.
// `nerede`: alanın sitede nerede göründüğünü anlatan sade Türkçe cümle (noktasız); açıklamaya bu cümle girer.

export type MetinSiniri = { onerilen: number; enFazla: number; nerede: string }
export type DiziSiniri = { enAz: number; enFazla: number; onerilen?: number; birim?: string; nerede: string }
export type SayiSiniri = { enAz: number; enFazla: number; adim?: number; onerilen?: number; nerede: string }

const m = (onerilen: number, enFazla: number, nerede: string): MetinSiniri => ({ onerilen, enFazla, nerede })
const d = (enAz: number, enFazla: number, nerede: string, birim = 'öğe', onerilen?: number): DiziSiniri => ({
  enAz,
  enFazla,
  birim,
  nerede,
  ...(onerilen !== undefined ? { onerilen } : {}),
})

export const METIN_SINIRLARI = {
  // Duyurular
  'announcements.title': m(70, 90, 'Duyuru kartında, listede ve duyuru sayfasında görünür'),
  'announcements.excerpt': m(160, 220, 'Duyuru kartında ve bildirimde görünür'),
  'announcements.summary.term': m(40, 60, 'Duyurunun özet kutusunda "Dönem" satırı olarak görünür'),
  'announcements.summary.place': m(40, 60, 'Duyurunun özet kutusunda "Yer" satırı olarak görünür'),
  // Dersler
  'lessons.title': m(48, 64, 'Ders kartında, takvimde ve ders panelinde görünür'),
  'lessons.book': m(40, 60, 'Ders panelinde "Okunan eser" satırı olarak görünür'),
  'lessons.placeText': m(32, 48, 'Medrese seçilmediğinde ders kartında yer olarak görünür'),
  'lessons.timeText': m(24, 32, 'Dönemlik derste zaman olarak görünür'),
  'lessons.durationText': m(24, 32, 'Dönemlik derste süre olarak görünür'),
  'lessons.teacher': m(32, 40, 'Ders panelinde "Dersi veren" satırı olarak görünür; boşsa satır gizlenir'),
  'lessons.exceptions.note': m(32, 48, 'İptal veya taşınan derste takvimde not olarak görünür'),
  // Takvim notları
  'calendar-notes.title': m(24, 32, 'Programlar takviminde ilgili günün notunda başlık olarak görünür'),
  'calendar-notes.description': m(60, 80, 'Programlar takviminde ilgili günün notunda açıklama olarak görünür'),
  // Medreseler
  'madrasas.name': m(32, 40, 'Medrese kartında ve panelinde görünür'),
  'madrasas.neighborhood': m(24, 32, 'Kartta ve panelde "Mahalle Mah. · İlçe" biçiminde görünür'),
  'madrasas.about': m(400, 800, 'Medrese panelindeki tanıtım metni olarak görünür'),
  'madrasas.cardTag': m(32, 40, 'Medrese kartında etiket olarak görünür'),
  'madrasas.cardTime': m(20, 24, 'Medrese kartında zaman olarak görünür'),
  'madrasas.services.name': m(32, 40, 'Medrese panelinde hizmet adı olarak görünür'),
  'madrasas.services.time': m(24, 32, 'Medrese panelinde hizmetin zamanı olarak görünür'),
  'madrasas.contactName': m(32, 40, 'Medrese panelinde sorumlu adı olarak görünür'),
  'madrasas.visitingHours': m(40, 48, 'Medrese panelinde ziyaret saatleri olarak görünür'),
  // Kayıt programları
  'registration-programs.tabLabel': m(16, 20, 'Kayıt bölümündeki program sekmesinde görünür'),
  'registration-programs.title': m(40, 48, 'Kayıt kartında ve Kayıt ve İletişim sayfasında başlık olarak görünür'),
  'registration-programs.subtitle': m(110, 140, 'Kayıt kartında başlığın altında görünür'),
  'registration-programs.statusText': m(20, 24, 'Kayıt kartındaki durum rozetinde görünür'),
  'registration-programs.stamp': m(28, 32, 'Kayıt kartının görseli üzerindeki damgada görünür; boşsa damga gizlenir'),
  'registration-programs.registrationNote': m(200, 260, 'Kayıt kartının altında ve yan kutuda not olarak görünür'),
  // İletişim noktaları
  'contact-points.role': m(48, 60, 'Kayıt sorumlusu satırında görev olarak görünür'),
  'contact-points.personName': m(32, 40, 'Kayıt sorumlusu satırında ad olarak görünür'),
  'contact-points.areaText': m(40, 60, 'Kayıt sorumlusu satırında bölge metni olarak görünür'),
  'contact-points.hours': m(40, 48, 'Kayıt sorumlusu satırında görüşme saatleri olarak görünür'),
  'contact-points.messageTemplate': m(
    240,
    300,
    'WhatsApp düğmesindeki hazır mesaj olur; {program} ve {bolge} yer tutucuları kullanılabilir',
  ),
  // Eser tanıtımları
  'works.name': m(20, 28, 'Eser kartında ve ana sayfadaki ciltlerde görünür'),
  'works.placeInCollection': m(40, 56, 'Eser kartında külliyattaki yeri olarak görünür'),
  'works.description': m(180, 240, 'Eser kartında açıklama olarak görünür'),
  'works.audience': m(20, 28, '"Nereden başlamalı?" kartında kime yönelik olduğunu söyler; cinsiyetle belirtmeyin ("Gençler için", "Hastalara" gibi yazın)'),
  // Günün sözleri
  'daily-quotes.text': m(220, 300, 'Ana sayfadaki söz kartında meal veya vecize olarak görünür'),
  'daily-quotes.arabicText': m(400, 600, 'Ana sayfadaki söz kartında Arapça metin olarak görünür'),
  'daily-quotes.source': m(48, 64, 'Söz kartında kaynak olarak görünür'),
  'daily-quotes.translationSource': m(48, 80, 'Söz kartında meal kaynağı olarak görünür'),
  // Yönetim kurulu
  'board-members.name': m(32, 40, 'Vakfımız sayfasındaki yönetim kurulu kartında görünür'),
  'board-members.role': m(32, 40, 'Vakfımız sayfasındaki yönetim kurulu kartında görev olarak görünür'),
  // Site ayarları
  'site-settings.topStrip.text': m(80, 100, 'Sayfaların en üstündeki şeritte görünür'),
  'site-settings.topStrip.linkText': m(24, 32, 'Üst şeritteki bağlantının yazısı olarak görünür'),
  'site-settings.visitingHours.label': m(16, 20, 'Kayıt ve İletişim sayfasında ziyaret günü olarak görünür'),
  'site-settings.visitingHours.hours': m(24, 32, 'Kayıt ve İletişim sayfasında ziyaret saati olarak görünür'),
  'site-settings.educationTerm': m(12, 16, 'Ders programında ve kayıt bölümünde eğitim dönemi olarak görünür'),
  'site-settings.faq.question': m(100, 120, 'Sık sorulan sorularda soru olarak görünür'),
  'site-settings.faq.answer': m(400, 600, 'Sık sorulan sorularda cevap olarak görünür'),
  // Vakfımız sayfası
  'about-page.milestones.yearLabel': m(8, 10, 'Kilometre taşlarında yıl olarak görünür'),
  'about-page.milestones.text': m(80, 120, 'Kilometre taşlarında metin olarak görünür'),
  'about-page.principles.title': m(20, 28, 'Amaçlar bölümünde ilke başlığı olarak görünür'),
  'about-page.principles.text': m(120, 160, 'Amaçlar bölümünde ilke metni olarak görünür'),
  'about-page.services.title': m(32, 40, 'Hizmetler bölümünde kart başlığı olarak görünür'),
  'about-page.services.shortTitle': m(28, 36, 'Ana sayfadaki faaliyet kartında başlık olarak görünür; boşsa başlık kullanılır'),
  'about-page.services.description': m(160, 240, 'Hizmetler bölümünde kart açıklaması olarak görünür'),
  'about-page.services.shortDescription': m(70, 90, 'Ana sayfadaki faaliyet kartında açıklama olarak görünür'),
  'about-page.services.linkLabel': m(20, 24, 'Hizmet kartındaki bağlantının yazısı olarak görünür'),
  // Risale-i Nur sayfası
  'risale-page.heroLead': m(200, 240, 'Sayfa başlığının altındaki giriş metni olarak görünür'),
  'risale-page.topicsLead': m(200, 240, 'İçerik bölümünün giriş metni olarak görünür'),
  'risale-page.historyLead': m(200, 240, 'Tarihçe bölümünün giriş metni olarak görünür'),
  'risale-page.facts.label': m(20, 24, 'Bilgi kutusunda etiket olarak görünür'),
  'risale-page.facts.value': m(40, 56, 'Bilgi kutusunda değer olarak görünür'),
  'risale-page.topics.title': m(24, 32, 'İçerik bölümünde konu başlığı olarak görünür'),
  'risale-page.topics.text': m(120, 160, 'İçerik bölümünde konu metni olarak görünür'),
  'risale-page.lifeEvents.year': m(4, 9, 'Hayat çizelgesinde yıl olarak görünür'),
  'risale-page.lifeEvents.text': m(80, 120, 'Hayat çizelgesinde olay metni olarak görünür'),
  'risale-page.history.years': m(12, 16, 'Tarihçede yıl aralığı olarak görünür'),
  'risale-page.history.place': m(24, 32, 'Tarihçede yer olarak görünür'),
  'risale-page.history.title': m(36, 48, 'Tarihçede başlık olarak görünür'),
  'risale-page.history.text': m(200, 260, 'Tarihçede metin olarak görünür'),
  'risale-page.sourcesNote': m(200, 300, 'Eserler bölümünün altında kaynak notu olarak görünür'),
  'risale-page.startersTip': m(160, 220, '"Nereden başlamalı?" bölümünde öneri olarak görünür'),
  'risale-page.joinSteps.title': m(20, 28, '"Bir derse katılın" bölümünde adım başlığı olarak görünür'),
  'risale-page.joinSteps.text': m(100, 140, '"Bir derse katılın" bölümünde adım metni olarak görünür'),
  // Görünüm ve düzen
  'appearance.footerLinks.label': m(22, 28, 'Alt bilgideki bağlantının yazısı olarak görünür; boşsa adresten otomatik gelir'),
  // Medya
  'media.alt': m(125, 160, 'Görseli göremeyenler için okunur; ekran okuyucular bu metni söyler'),
  'media.credit': m(40, 60, 'Fotoğraf sahibi olarak kaydedilir'),
  // SEO alanları (her kayıtta)
  'seo.title': m(60, 70, 'Arama sonuçlarında ve tarayıcı sekmesinde sayfa başlığı olarak görünür'),
  'seo.description': m(155, 170, 'Arama sonuçlarında ve bağlantı paylaşımlarında açıklama olarak görünür'),
  // Sayfalar ve blokları
  'pages.title': m(40, 60, 'Sayfa adı olarak sekmede, arama sonuçlarında ve otomatik alt bilgi yazısında görünür'),
  'pages.pageHero.eyebrow': m(24, 32, 'Sayfa başlığının üstünde küçük etiket olarak görünür'),
  'pages.pageHero.title': m(28, 48, 'Sayfa başlığı olarak görünür'),
  'pages.pageHero.lead': m(200, 240, 'Sayfa başlığının altında giriş metni olarak görünür'),
  'pages.pageHero.buttons.label': m(20, 24, 'Sayfa başlığındaki düğmenin yazısı olarak görünür'),
  'pages.imageText.title': m(40, 56, 'Görselli metin bölümünün başlığı olarak görünür'),
  'pages.cards.title': m(40, 56, 'Kartlar bölümünün başlığı olarak görünür'),
  'pages.cards.lead': m(160, 220, 'Kartlar bölümünün giriş metni olarak görünür'),
  'pages.cards.items.title': m(28, 36, 'Kartın başlığı olarak görünür'),
  'pages.cards.items.text': m(120, 160, 'Kartın metni olarak görünür'),
  'pages.steps.title': m(40, 56, 'Adımlar bölümünün başlığı olarak görünür'),
  'pages.steps.items.title': m(24, 32, 'Adımın başlığı olarak görünür'),
  'pages.steps.items.text': m(100, 140, 'Adımın metni olarak görünür'),
  'pages.faq.title': m(40, 56, 'Sık sorulanlar bölümünün başlığı olarak görünür'),
  'pages.faq.items.question': m(100, 120, 'Soru olarak görünür'),
  'pages.faq.items.answer': m(400, 600, 'Cevap olarak görünür'),
  'pages.callToAction.title': m(40, 56, 'Geniş bant çağrısının başlığı olarak görünür'),
  'pages.callToAction.text': m(140, 180, 'Geniş bant çağrısının metni olarak görünür'),
  'pages.callToAction.buttonLabel': m(20, 24, 'Geniş bant çağrısındaki düğmenin yazısı olarak görünür'),
  'pages.quote.text': m(220, 300, 'Söz kartında metin olarak görünür'),
  'pages.quote.source': m(48, 64, 'Söz kartında kaynak olarak görünür'),
  'pages.contactBox.title': m(40, 56, 'İletişim kutusunun başlığı olarak görünür'),
  'pages.lessonList.title': m(40, 56, 'Ders listesi bölümünün başlığı olarak görünür'),
  'pages.announcementList.title': m(40, 56, 'Duyuru listesi bölümünün başlığı olarak görünür'),
} as const satisfies Record<string, MetinSiniri>

export const DIZI_SINIRLARI = {
  'announcements.gallery': d(0, 12, 'Duyuru metninin altında küçük galeri olarak görünür', 'görsel'),
  'lessons.exceptions': d(0, 30, 'İptal ve taşınan dersler takvimde gösterilir', 'istisna'),
  'madrasas.services': d(0, 8, 'Medrese panelinde hizmetler olarak görünür; boşsa derslerden türetilir', 'hizmet'),
  'madrasas.photos': d(1, 8, 'İlk fotoğraf kartın ve panelin kapağı olur', 'fotoğraf'),
  'site-settings.visitingHours': d(0, 4, 'Kayıt ve İletişim sayfasında ziyaret günleri olarak görünür', 'satır'),
  'site-settings.faq': d(0, 15, 'Kayıt ve İletişim sayfasında sık sorulan sorular olarak görünür', 'soru'),
  'about-page.milestones': d(0, 8, 'Vakfımız sayfasında kilometre taşları olarak görünür', 'kilometre taşı'),
  'about-page.principles': d(4, 4, 'Vakfımız sayfasında dörtlü ızgarada görünür', 'ilke'),
  'about-page.services': d(3, 6, 'Vakfımız sayfasında üçlü satırlarda görünür', 'hizmet'),
  'risale-page.facts': d(0, 6, 'Bilgi kutusunda görünür', 'bilgi'),
  'risale-page.topics': d(3, 6, 'İçerik bölümünde üçlü satırlarda görünür', 'konu'),
  'risale-page.lifeEvents': d(0, 12, 'Hayat çizelgesinde görünür', 'olay'),
  'risale-page.history': d(0, 10, 'Tarihçede görünür', 'kayıt'),
  'risale-page.joinSteps': d(3, 4, '"Bir derse katılın" bölümünde adımlar olarak görünür', 'adım'),
  'appearance.footerLinks.about': d(1, 6, 'Alt bilgideki Vakfımız sütununda görünür', 'bağlantı', 5),
  'appearance.footerLinks.programs': d(1, 6, 'Alt bilgideki Programlar sütununda görünür', 'bağlantı', 5),
  'pages.layout': d(1, 20, 'Sayfanın blokları; ilk blok sayfa başlığı olmalıdır', 'blok'),
  'pages.pageHero.buttons': d(0, 2, 'Sayfa başlığındaki düğmeler', 'düğme'),
  'pages.cards.items': d(2, 6, 'Kartlar bölümünde görünür', 'kart'),
  'pages.steps.items': d(2, 5, 'Adımlar bölümünde görünür', 'adım'),
  'pages.faq.items': d(1, 15, 'Sık sorulanlar bölümünde görünür', 'soru'),
} as const satisfies Record<string, DiziSiniri>

export const SAYI_SINIRLARI = {
  'appearance.hero.overlay': {
    enAz: 40,
    enFazla: 80,
    adim: 5,
    onerilen: 60,
    nerede: 'Ana gösterimin soldan koyulaşan örtüsü; 60 onaylı tasarımın değeridir',
  },
  'pages.lessonList.limit': { enAz: 3, enFazla: 9, nerede: 'Listede gösterilecek ders sayısı' },
  'pages.announcementList.limit': { enAz: 3, enFazla: 8, nerede: 'Listede gösterilecek duyuru sayısı' },
} as const satisfies Record<string, SayiSiniri>

// Yapısal sayılar (içerik sınırı değil): eski adres listesi en fazla 10 kısa ad tutar (docs/06 `previousSlugs`); ana sayfa bölümleri tam yedi
// satırdır (`ana-sayfa-bolumleri.ts` → BOLUMLER).
export const ESKI_ADRES_SINIRI = 10

export type MetinYolu = keyof typeof METIN_SINIRLARI
export type DiziYolu = keyof typeof DIZI_SINIRLARI
export type SayiYolu = keyof typeof SAYI_SINIRLARI

export function metinSiniri(yol: MetinYolu): MetinSiniri {
  return METIN_SINIRLARI[yol]
}

export function diziSiniri(yol: DiziYolu): DiziSiniri {
  return DIZI_SINIRLARI[yol]
}

export function sayiSiniri(yol: SayiYolu): SayiSiniri {
  return SAYI_SINIRLARI[yol]
}

// Alanın altında görünen Türkçe açıklama: "Duyuru kartında ve bildirimde görünür. Önerilen 160, en fazla 220 karakter."
export function aciklama(yol: MetinYolu | DiziYolu | SayiYolu): string {
  if (yol in METIN_SINIRLARI) {
    const s: MetinSiniri = METIN_SINIRLARI[yol as MetinYolu]
    return `${s.nerede}. Önerilen ${s.onerilen}, en fazla ${s.enFazla} karakter.`
  }
  if (yol in DIZI_SINIRLARI) {
    const s: DiziSiniri = DIZI_SINIRLARI[yol as DiziYolu]
    const birim = s.birim ?? 'öğe'
    const sayi =
      s.enAz === s.enFazla
        ? `Tam ${s.enFazla} ${birim}`
        : s.enAz > 0
          ? `En az ${s.enAz}, en fazla ${s.enFazla} ${birim}`
          : `En fazla ${s.enFazla} ${birim}`
    const onerilen = s.onerilen !== undefined ? ` Önerilen ${s.onerilen}.` : ''
    return `${s.nerede}. ${sayi}.${onerilen}`
  }
  const s: SayiSiniri = SAYI_SINIRLARI[yol as SayiYolu]
  const adim = s.adim !== undefined ? `, ${s.adim}'er adımla` : ''
  return `${s.nerede}. ${s.enAz} ile ${s.enFazla} arasında${adim}.`
}

// Arayüz metinleri: V = o dildeki öntanımlı metnin uzunluğu (yoksa Türkçesinin). Önerilen ⌈1,2 × V⌉,
// en fazla max(⌈1,4 × V⌉, V + 6) (docs/12 → "Uzunluk sınırları").
export function arayuzMetniSiniri(varsayilanUzunluk: number): { onerilen: number; enFazla: number } {
  const v = varsayilanUzunluk
  return { onerilen: Math.ceil(1.2 * v), enFazla: Math.max(Math.ceil(1.4 * v), v + 6) }
}

// Görsel kuralları (docs/12 → "Görsel kuralları"): önerilen ölçü ve altı engel olan en az ölçü.
export type GorselKurali = {
  onerilen: { genislik: number; yukseklik?: number }
  enAz: { genislik?: number; yukseklik?: number; uzunKenar?: number; kare?: boolean }
  // Oran sapması yalnızca uyarıdır (paylaşım görseli: 1,91:1'den %3'ten fazla sapma → "kırpılacak").
  oran?: { deger: number; sapma: number }
  svg?: boolean
  nerede: string
}

export const GORSEL_KURALLARI = {
  anaGosterim: {
    onerilen: { genislik: 1920, yukseklik: 1080 },
    enAz: { genislik: 1600 },
    nerede: 'Ana sayfanın ana gösterim görseli',
  },
  sayfaBasligi: {
    onerilen: { genislik: 1600, yukseklik: 900 },
    enAz: { genislik: 1280 },
    nerede: 'Sayfa başlığının arka plan görseli',
  },
  bolumZemini: {
    onerilen: { genislik: 1600 },
    enAz: { genislik: 1200 },
    nerede: 'Bölüm zemini olarak kullanılan geniş görsel',
  },
  kart: {
    onerilen: { genislik: 1200, yukseklik: 900 },
    enAz: { genislik: 800 },
    nerede: 'Kart görseli',
  },
  yonetimKurulu: {
    onerilen: { genislik: 600, yukseklik: 600 },
    enAz: { genislik: 400 },
    nerede: 'Yönetim kurulu fotoğrafı',
  },
  logo: {
    onerilen: { genislik: 512 },
    enAz: { uzunKenar: 512 },
    svg: true,
    nerede: 'Logo; en iyisi SVG, PNG ise uzun kenarı en az 512 piksel',
  },
  uygulamaSimgesi: {
    onerilen: { genislik: 512, yukseklik: 512 },
    enAz: { genislik: 512, yukseklik: 512, kare: true },
    nerede: 'Uygulama simgesi; 512 × 512 kare PNG',
  },
  paylasimGorseli: {
    onerilen: { genislik: 1200, yukseklik: 630 },
    enAz: { genislik: 1200, yukseklik: 630 },
    oran: { deger: 1200 / 630, sapma: 0.03 },
    nerede: 'Bağlantı paylaşımlarında görünen kart görseli',
  },
} as const satisfies Record<string, GorselKurali>

export type GorselKullanimi = keyof typeof GORSEL_KURALLARI

export function gorselKurali(kullanim: GorselKullanimi): GorselKurali {
  return GORSEL_KURALLARI[kullanim]
}

// Görsel alanının açıklaması: "Kart görseli. Önerilen 1200 × 900, en az 800 piksel genişlik."
export function gorselAciklamasi(kullanim: GorselKullanimi): string {
  const k: GorselKurali = GORSEL_KURALLARI[kullanim]
  const onerilen = k.onerilen.yukseklik ? `${k.onerilen.genislik} × ${k.onerilen.yukseklik}` : `${k.onerilen.genislik} genişlik`
  const enAz = k.enAz.kare
    ? `${k.enAz.genislik} × ${k.enAz.yukseklik} kare`
    : k.enAz.uzunKenar
      ? `uzun kenar ${k.enAz.uzunKenar}`
      : k.enAz.yukseklik
        ? `${k.enAz.genislik} × ${k.enAz.yukseklik}`
        : `${k.enAz.genislik} genişlik`
  return `${k.nerede}. Önerilen ${onerilen}, en az ${enAz} piksel.`
}

// Görseli ölçüsüne göre değerlendirir: 'engel' (en az ölçünün altı), 'uyari' (önerilenin altı veya oran sapması), 'tamam'.
// Yükseklik önerisi yalnızca oran içindir; genişlik yeterliyse yükseklik tek başına uyarı vermez.
export function gorselDegerlendir(
  kullanim: GorselKullanimi,
  olcu: { genislik: number; yukseklik: number; svg?: boolean },
): 'tamam' | 'uyari' | 'engel' {
  const k: GorselKurali = GORSEL_KURALLARI[kullanim]
  if (olcu.svg && k.svg) return 'tamam'
  const { genislik, yukseklik } = olcu
  if (k.enAz.kare && genislik !== yukseklik) return 'engel'
  if (k.enAz.uzunKenar && Math.max(genislik, yukseklik) < k.enAz.uzunKenar) return 'engel'
  if (k.enAz.genislik && genislik < k.enAz.genislik) return 'engel'
  if (k.enAz.yukseklik && yukseklik < k.enAz.yukseklik) return 'engel'
  if (k.oran && Math.abs(genislik / yukseklik - k.oran.deger) / k.oran.deger > k.oran.sapma) return 'uyari'
  if (genislik < k.onerilen.genislik) return 'uyari'
  return 'tamam'
}
