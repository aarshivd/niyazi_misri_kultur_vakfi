// İçerik kuralı denetimi: docs/05 → "Kesin yasaklar" listesinin kod karşılığı (docs/12 → "İçerik kuralı denetimi").
// `pnpm denetle:icerik`, panel denetimi (görev 18) ve gece denetimi (görev 19) AYNI modülü kullanır; bu yüzden saf ve isomorfiktir
// (Node'a özgü modül yok). docs/05 değişirse liste de güncellenir.
//
// KESİN liste (engel): anlamı bağlamdan bağımsız öbekler. BAĞLAMSAL liste (uyarı): tek başına masum olabilen kelimeler.
// Eşleşme dilin küçük harf kuralıyla, TAM kelime/öbek olarak yapılır ("bay" yasağı "Bayram"da eşleşmez).
// Türkçe ve İngilizce paketle gelir; Arapça, Kurmancî ve Zazakî karşılıklar TASLAKTIR ve dilin anadil kontrolüyle tamamlanır
// (docs/07 → "Çeviri politikası").
import type { Dil } from '../dil-kodlari'

export type KuralSeviyesi = 'engel' | 'uyari'

export type Eslesme = {
  seviye: KuralSeviyesi
  kod: string
  ifade: string
  baslangic: number
  bitis: number
  aciklama: string
}

type Kural = { kod: string; aciklama: string; ifadeler: readonly string[] }

const KESIN_TR: readonly Kural[] = [
  {
    kod: 'cinsiyet-kitle',
    aciklama: 'Hedef kitle cinsiyetle belirtilmez ("gençler", "öğrenciler" denir).',
    ifadeler: [
      'erkeklere yönelik',
      'erkeklere özel',
      'erkekler için',
      'erkek öğrenci',
      'erkek öğrenciler',
      'erkek öğrencilere',
      'bayanlara yönelik',
      'bayanlara özel',
      'bayanlar için',
      'bayan öğrenci',
      'bayan öğrenciler',
      'kız öğrenci',
      'kız öğrenciler',
      'kız öğrencilere',
      'hanımlara yönelik',
      'hanımlara özel',
      'hanımlar için',
      'hanım öğrenci',
      'kadınlara yönelik',
      'kadınlara özel',
      'kadınlar için',
    ],
  },
  {
    kod: 'herkese-acik',
    aciklama: 'Genel katılım vaadi yazılmaz; "Size en yakın dersi bulun" gibi davet dili kullanılır.',
    ifadeler: [
      'herkese açık',
      'herkese açıktır',
      'herkes katılabilir',
      'herkesin katılabileceği',
      'kapımız herkese açık',
    ],
  },
  {
    kod: 'barinma-vaadi',
    aciklama: 'Barınma vaadi yazılmaz; yalnızca "Barınma ihtiyacı için bizimle iletişime geçin" denir.',
    ifadeler: [
      'ücretsiz barınma',
      'ücretsiz konaklama',
      'yurt imkânı',
      'yurt imkanı',
      'yurt sağlanır',
      'konaklama sağlanır',
      'barınma sağlanır',
      'barınma imkânı',
      'barınma imkanı',
    ],
  },
  {
    kod: 'form-cagrisi',
    aciklama: 'Sitede form yoktur; kayıt yalnızca WhatsApp veya telefonla yapılır.',
    ifadeler: [
      'formu doldurun',
      'formu doldurunuz',
      'ön başvuru',
      'başvuru formu',
      'kayıt formu',
      'e-posta ile kaydolun',
      'e-posta adresinizi bırakın',
      'e-posta adresinizi bırakınız',
    ],
  },
  {
    kod: 'bulten',
    aciklama: 'E-posta bülteni ve SMS yoktur; duyuru kanalları WhatsApp kanalı ve telefon bildirimidir.',
    ifadeler: ['e-posta bülteni', 'e-bülten', 'bülten aboneliği', 'sms ile', 'sms bildirimi'],
  },
  {
    kod: 'canli-ders',
    aciklama: 'Canlı ders ve çevrim içi ders yoktur.',
    ifadeler: ['canlı ders', 'canlı yayın', 'çevrim içi ders', 'online ders'],
  },
  {
    kod: 'bagis',
    aciklama: 'Bağış çağrısı ve IBAN kapsam dışıdır.',
    ifadeler: ['bağış yapın', 'bağış yap', 'bağış çağrısı', 'bağışlarınızı', 'iban', 'ıban'],
  },
]

const KESIN_EN: readonly Kural[] = [
  {
    kod: 'cinsiyet-kitle',
    aciklama: 'Hedef kitle cinsiyetle belirtilmez.',
    ifadeler: [
      'for men',
      'for women',
      'for boys',
      'for girls',
      'men only',
      'women only',
      'male students',
      'female students',
      'for brothers',
      'for sisters',
    ],
  },
  {
    kod: 'herkese-acik',
    aciklama: 'Genel katılım vaadi yazılmaz.',
    ifadeler: ['open to everyone', 'open to all', 'everyone can join', 'everyone can attend', 'everyone is welcome'],
  },
  {
    kod: 'barinma-vaadi',
    aciklama: 'Barınma vaadi yazılmaz.',
    ifadeler: [
      'free accommodation',
      'free housing',
      'free lodging',
      'dormitory available',
      'accommodation is provided',
      'housing is provided',
      'lodging is provided',
      'accommodation available',
    ],
  },
  {
    kod: 'form-cagrisi',
    aciklama: 'Sitede form yoktur.',
    ifadeler: [
      'fill out the form',
      'fill in the form',
      'application form',
      'registration form',
      'pre-registration',
      'sign up by email',
      'leave your email',
    ],
  },
  {
    kod: 'bulten',
    aciklama: 'E-posta bülteni ve SMS yoktur.',
    ifadeler: ['newsletter', 'sms notifications', 'sms alerts'],
  },
  {
    kod: 'canli-ders',
    aciklama: 'Canlı ders yoktur.',
    ifadeler: [
      'live lesson',
      'live lessons',
      'live class',
      'live classes',
      'live stream',
      'livestream',
      'live broadcast',
      'online lesson',
      'online lessons',
      'online class',
    ],
  },
  { kod: 'bagis', aciklama: 'Bağış çağrısı ve IBAN kapsam dışıdır.', ifadeler: ['donate', 'donation', 'donations', 'iban', 'ıban'] },
]

// TASLAK: anadil kontrolüyle tamamlanır.
const KESIN_AR: readonly Kural[] = [
  { kod: 'cinsiyet-kitle', aciklama: 'لا يُحدَّد الجمهور المستهدف بالجنس.', ifadeler: ['للرجال', 'للنساء', 'للسيدات', 'للبنات', 'للذكور', 'للإناث'] },
  { kod: 'herkese-acik', aciklama: 'لا تُكتب وعود المشاركة العامة.', ifadeler: ['مفتوح للجميع', 'مفتوحة للجميع', 'يمكن للجميع المشاركة'] },
  { kod: 'barinma-vaadi', aciklama: 'لا تُكتب وعود السكن.', ifadeler: ['سكن مجاني', 'إقامة مجانية', 'السكن متوفر'] },
  { kod: 'form-cagrisi', aciklama: 'لا توجد نماذج في الموقع.', ifadeler: ['املأ النموذج', 'املؤوا النموذج', 'نموذج التسجيل', 'نموذج الطلب'] },
  { kod: 'bulten', aciklama: 'لا توجد نشرة بريدية.', ifadeler: ['نشرة بريدية', 'النشرة البريدية'] },
  { kod: 'canli-ders', aciklama: 'لا توجد دروس مباشرة.', ifadeler: ['درس مباشر', 'دروس مباشرة', 'بث مباشر'] },
  { kod: 'bagis', aciklama: 'لا توجد دعوات للتبرع.', ifadeler: ['تبرع', 'تبرعات', 'iban', 'ıban'] },
]

// TASLAK: anadil kontrolüyle tamamlanır.
const KESIN_KU: readonly Kural[] = [
  { kod: 'cinsiyet-kitle', aciklama: 'Hedef kitle bi zayendê nayê diyarkirin.', ifadeler: ['ji bo mêran', 'ji bo jinan', 'ji bo xortan', 'ji bo keçan'] },
  { kod: 'herkese-acik', aciklama: 'Soza beşdariya giştî nayê nivîsandin.', ifadeler: ['ji bo hemûyan vekirî', 'ji hemû kesî re vekirî', 'her kes dikare beşdar bibe'] },
  { kod: 'barinma-vaadi', aciklama: 'Soza cihê razanê nayê nivîsandin.', ifadeler: ['xaniyê belaş', 'cihê razanê yê belaş'] },
  { kod: 'form-cagrisi', aciklama: 'Di malperê de form tune.', ifadeler: ['formê tije bikin', 'forma tije bikin', 'forma tomarkirinê'] },
  { kod: 'bulten', aciklama: 'Bultena e-name tune.', ifadeler: ['bultena e-name', 'bultena e-postayê'] },
  { kod: 'canli-ders', aciklama: 'Dersa zindî tune.', ifadeler: ['dersa zindî', 'weşana zindî'] },
  { kod: 'bagis', aciklama: 'Bangewaziya bexşê tune.', ifadeler: ['bexş bikin', 'iban', 'ıban'] },
]

// TASLAK: anadil kontrolüyle tamamlanır.
const KESIN_ZZA: readonly Kural[] = [
  { kod: 'cinsiyet-kitle', aciklama: 'Hedef kitle bi cinsiyet nêbeno.', ifadeler: ['merdiman rê', 'jinan rê'] },
  { kod: 'herkese-acik', aciklama: 'Vadeyê tewrê giştî nênusîyeno.', ifadeler: ['pêro rê akerde', 'pêrorê akerde'] },
  { kod: 'form-cagrisi', aciklama: 'Sitede form çino.', ifadeler: ['formî dolay kerê', 'formê dolay kerê'] },
  { kod: 'canli-ders', aciklama: 'Dersa zindî çino.', ifadeler: ['dersa zindî', 'weşana zindî'] },
  { kod: 'bagis', aciklama: 'Bangê bexşî çino.', ifadeler: ['iban', 'ıban'] },
]

const BAGLAMSAL_TR: readonly Kural[] = [
  {
    kod: 'baglamsal-cinsiyet',
    aciklama: 'Cinsiyeti belirten kelime: hedef kitleyi belirtmiyorsa sorun yoktur; belirtiyorsa kaldırın.',
    ifadeler: ['kadın', 'kadınlar', 'erkek', 'erkekler', 'bay', 'bayan', 'bayanlar', 'hanım', 'hanımlar', 'kız', 'kızlar'],
  },
  { kod: 'baglamsal-ucretsiz', aciklama: '"Ücretsiz" vakıf teyit edene kadar kullanılmaz.', ifadeler: ['ücretsiz', 'bedava'] },
  { kod: 'baglamsal-yurt', aciklama: 'Barınma vaadi olarak okunabilir; yalnızca "iletişime geçin" denir.', ifadeler: ['yurt', 'konaklama'] },
  {
    kod: 'baglamsal-kapsam-disi',
    aciklama: 'Okuma odası, lügat, kitap/PDF okuma ve kapasite bilgisi sitenin kapsamında değildir; metin bunları vaat ediyorsa kaldırın.',
    ifadeler: ['okuma odası', 'lügat', 'sözlük', 'pdf', 'kapasite'],
  },
]

const BAGLAMSAL_EN: readonly Kural[] = [
  {
    kod: 'baglamsal-cinsiyet',
    aciklama: 'Gender word: remove it if it describes the target audience.',
    ifadeler: ['men', 'women', 'male', 'female', 'boys', 'girls', 'ladies', 'brothers', 'sisters'],
  },
  { kod: 'baglamsal-ucretsiz', aciklama: '"Free" is not used until the foundation confirms it.', ifadeler: ['free'] },
  { kod: 'baglamsal-yurt', aciklama: 'May read as a housing promise.', ifadeler: ['dormitory', 'accommodation', 'lodging'] },
  {
    kod: 'baglamsal-kapsam-disi',
    aciklama: 'Reading room, glossary, book/PDF reading and capacity details are outside the site scope; remove them if the text promises them.',
    ifadeler: ['reading room', 'glossary', 'dictionary', 'pdf', 'capacity'],
  },
]

// TASLAK: Arapça ve Kurmancî bağlamsal liste anadil kontrolüyle tamamlanır (docs/07 → "Çeviri politikası").
const BAGLAMSAL_AR: readonly Kural[] = [
  {
    kod: 'baglamsal-cinsiyet',
    aciklama: 'كلمة تدل على الجنس: إن كانت تحدد الفئة المستهدفة فاحذفها.',
    ifadeler: ['رجال', 'نساء', 'سيدات', 'بنات', 'ذكور', 'إناث'],
  },
  { kod: 'baglamsal-ucretsiz', aciklama: 'لا تُستخدم كلمة "مجاني" قبل أن تؤكدها المؤسسة.', ifadeler: ['مجاني', 'مجانا', 'مجانًا'] },
  { kod: 'baglamsal-yurt', aciklama: 'قد تُقرأ كوعد بالسكن.', ifadeler: ['سكن', 'إقامة'] },
]

const BAGLAMSAL_KU: readonly Kural[] = [
  {
    kod: 'baglamsal-cinsiyet',
    aciklama: 'Peyva zayendê nîşan dide: heke komê armanc diyar dike, jê bibin.',
    ifadeler: ['mêr', 'mêran', 'jin', 'jinan', 'xort', 'xortan', 'keç', 'keçan'],
  },
  { kod: 'baglamsal-ucretsiz', aciklama: '"Belaş" heta ku weqf piştrast neke nayê bikaranîn.', ifadeler: ['belaş', 'bêpere'] },
  { kod: 'baglamsal-yurt', aciklama: 'Dibe ku wekî soza cihê razanê were xwendin.', ifadeler: ['xanî', 'razan'] },
]

// Zazakî taslaklarda terimler çoğunlukla Türkçe kalır ("Herkese açık", "ön başvuru"): Zazakî metin Türkçe kesin listeyle de taranır.
const KESIN: Record<Dil, readonly Kural[]> = { tr: KESIN_TR, en: KESIN_EN, ar: KESIN_AR, ku: KESIN_KU, zza: [...KESIN_ZZA, ...KESIN_TR] }
const BAGLAMSAL: Record<Dil, readonly Kural[]> = { tr: BAGLAMSAL_TR, en: BAGLAMSAL_EN, ar: BAGLAMSAL_AR, ku: BAGLAMSAL_KU, zza: BAGLAMSAL_TR }

// Dilden bağımsız kesin desenler (konum gizliliği): metne yazılmış koordinat çifti ve harita bağlantıları.
// Koordinat: virgül veya boşlukla ayrılmış, en az 4 ondalıklı iki sayı ("1.500" gibi binlik ayırıcılar eşleşmez).
export const KOORDINAT_DESENI = /-?\d{1,3}\.\d{4,}\s*[,; ]\s*-?\d{1,3}\.\d{4,}/g
export const HARITA_BAGLANTISI_DESENI =
  /google\.[a-z.]+\/maps|maps\.google|goo\.gl\/maps|maps\.app\.goo\.gl|maps\.apple\.com|yandex\.[a-z.]+\/maps|\bgeo:/gi

// `toLocaleLowerCase` için dil: tr ve zza → tr (İ/I kuralı), diğerleri kendi kodu ("LIVE" Türkçe kuralla "lıve" olurdu).
export function kucukHarfDili(dil: Dil): string {
  return dil === 'tr' || dil === 'zza' ? 'tr' : dil
}

function kacir(metin: string): string {
  return metin.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
}

const HARF_SINIRI_ONCE = '(?<![\\p{L}\\p{N}])'
const HARF_SINIRI_SONRA = '(?![\\p{L}\\p{N}])'

function ifadeDeseni(ifade: string): RegExp {
  const govde = kacir(ifade).replace(/ /g, '\\s+')
  return new RegExp(`${HARF_SINIRI_ONCE}${govde}${HARF_SINIRI_SONRA}`, 'gu')
}

const onbellek = new Map<string, RegExp>()
function desen(ifade: string): RegExp {
  let d = onbellek.get(ifade)
  if (!d) {
    d = ifadeDeseni(ifade)
    onbellek.set(ifade, d)
  }
  d.lastIndex = 0
  return d
}

export type DenetimSecenekleri = {
  // Gerekçeli izin listesi: bu ifadeler yok sayılır (yalnızca yanlış pozitifler için).
  izinliIfadeler?: readonly string[]
  // Bağlamsal (uyarı) listeyi de çalıştır.
  baglamsal?: boolean
}

function kurallariUygula(kucuk: string, kurallar: readonly Kural[], seviye: KuralSeviyesi, izinli: ReadonlySet<string>): Eslesme[] {
  const sonuc: Eslesme[] = []
  for (const kural of kurallar) {
    for (const ifade of kural.ifadeler) {
      if (izinli.has(ifade)) continue
      const d = desen(ifade)
      let e: RegExpExecArray | null
      while ((e = d.exec(kucuk)) !== null) {
        sonuc.push({
          seviye,
          kod: kural.kod,
          ifade,
          baslangic: e.index,
          bitis: e.index + e[0].length,
          aciklama: kural.aciklama,
        })
        if (e[0].length === 0) d.lastIndex++
      }
    }
  }
  return sonuc
}

// Metni dilinin kurallarına göre tarar. Kesin eşleşmeler `engel`, bağlamsal olanlar `uyari` seviyesindedir.
export function icerikKurallariniUygula(metin: string, dil: Dil, secenekler: DenetimSecenekleri = {}): Eslesme[] {
  if (!metin) return []
  const izinli = new Set((secenekler.izinliIfadeler ?? []).map((i) => i.toLocaleLowerCase(kucukHarfDili(dil))))
  const kucuk = metin.toLocaleLowerCase(kucukHarfDili(dil))
  const sonuc = kurallariUygula(kucuk, KESIN[dil], 'engel', izinli)

  for (const [seviyeKod, kalip, aciklama] of [
    ['koordinat', KOORDINAT_DESENI, 'Metne koordinat yazılamaz; medrese konumu yalnızca "Haritada aç" ile açılır.'],
    ['harita-baglantisi', HARITA_BAGLANTISI_DESENI, 'Metne harita bağlantısı yazılamaz; medrese konumu yalnızca "Haritada aç" ile açılır.'],
  ] as const) {
    const d = new RegExp(kalip.source, kalip.flags)
    let e: RegExpExecArray | null
    while ((e = d.exec(metin)) !== null) {
      sonuc.push({
        seviye: 'engel',
        kod: seviyeKod,
        ifade: e[0],
        baslangic: e.index,
        bitis: e.index + e[0].length,
        aciklama,
      })
    }
  }

  if (secenekler.baglamsal) {
    const kesinAlanlar = [...sonuc]
    const ek = kurallariUygula(kucuk, BAGLAMSAL[dil], 'uyari', izinli)
    // Kesin bir eşleşmenin içinde kalan bağlamsal eşleşme ikinci kez bildirilmez.
    sonuc.push(...ek.filter((b) => !kesinAlanlar.some((k) => k.baslangic <= b.baslangic && b.bitis <= k.bitis)))
  }
  return sonuc.sort((a, b) => a.baslangic - b.baslangic)
}

// Veritabanındaki bir koordinat değerinin metinde aranacak biçimleri (5, 4 ve 3 ondalık; docs/10 → "denetle:konum").
// Değerin kendisi hiçbir iletiye yazılmaz; yalnızca eşleşme olup olmadığı bildirilir.
export function koordinatBicimleri(sayi: number): string[] {
  return [5, 4, 3].map((n) => sayi.toFixed(n))
}
