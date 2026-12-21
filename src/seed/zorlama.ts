// Zorlama verisi (`pnpm seed --zorlama`; docs/10 → "Zorlama verisi ve dayanıklılık"): normal seed'in ÜSTÜNE uç değerler yazar; bileşenlerin sınır değerlerinde bozulmadığı dayanıklılık testleriyle denenir.
// Değerler `src/lib/icerik-sinirlari.ts`'ten ÇALIŞMA ANINDA üretilir (sınır değişince veri de değişir): alanlar yapılandırmadaki `admin.custom.sinir` işaretiyle bulunur.
//  - sınırlı her metin alanı Türkçe ve Arapça EN FAZLA uzunlukta (gerçekçi uzun sözcüklerle; 40 karakterden uzun metinlerde bir tane bölünmemiş 40 karakterlik sözcük: `overflow-wrap` denetimi),
//  - sınırlı diziler en fazla satırda (son satır çoğaltılır), zengin metinler uzun paragraflarla dolu,
//  - isteğe bağlı görseller kaldırılmış (yedekler çizilir), isteğe bağlı metinler boş,
//  - ana sayfa bölümleri geçerli ama öntanımlı olmayan sırada, kapatılabilenlerden biri kapalı,
//  - bütün blok türlerini kullanan yayımlanmış `/tr/zorlama` sayfası,
//  - her arayüz metni anahtarı için en fazla uzunlukta değişiklik (Türkçe ve Arapça).
// Bu modülün üretici kısmı SAFtır (Payload'a dokunmaz) ve birim testlidir; yazma kısmı `seed.ts`'ten çağrılır.
import type { GezginAlan } from '../lib/denetim/alan-gezgini'
import { DIZI_SINIRLARI, METIN_SINIRLARI, arayuzMetniSiniri, type DiziYolu, type MetinYolu } from '../lib/icerik-sinirlari'

export type ZorlamaDili = 'tr' | 'ar'
type Kayit = Record<string, unknown>

// --- Metin üretimi -------------------------------------------------------------------------------------------------------------------------------

const HAVUZ: Record<ZorlamaDili, readonly string[]> = {
  tr: ["Kur'an-ı Kerim'den", 'müzakere', 'hizmetlerimizden', 'değerlendirilmektedir', 'öğrencilerimizle', 'Risale-i Nur', 'sorumlularımızla', 'görüşülmektedir', 'faaliyetlerimiz', 'kardeşliğimizi', 'medreselerimizde', 'dönemlik'],
  ar: ['المسؤولية', 'الاستعدادات', 'والمتابعة', 'للمشاركين', 'التعليمية', 'والتواصل', 'المتخصصون', 'الدراسية', 'الاجتماعات', 'والأنشطة', 'القرآنية', 'المباركة'],
}
const BOLUNMEZ: Record<ZorlamaDili, string> = {
  tr: 'Muvaffakiyetsizleştiricileştiriveremeyecek'.slice(0, 40),
  ar: 'المتخصصونالمتخصصونالمتخصصونالمتخصصونالمتخصصون'.slice(0, 40),
}

/** Tam `uzunluk` karakterlik metin: gerçekçi uzun sözcükler; 60 karakter ve üstünde ilk sözcük 40 karakterlik bölünmemiş sözcüktür. Sonu boşlukla bitmez. */
export function uzunMetinUret(dil: ZorlamaDili, uzunluk: number): string {
  if (uzunluk <= 0) return ''
  const havuz = HAVUZ[dil]
  const parcalar: string[] = uzunluk >= 60 ? [BOLUNMEZ[dil]] : []
  let toplam = parcalar.join(' ').length
  for (let i = 0; toplam < uzunluk; i++) {
    const sozcuk = havuz[i % havuz.length] as string
    parcalar.push(sozcuk)
    toplam += (parcalar.length > 1 ? 1 : 0) + sozcuk.length
  }
  let metin = parcalar.join(' ').slice(0, uzunluk)
  // Kesilen son sözcük çok kısa kalmışsa da olur; yalnızca boşlukla bitmesin.
  if (metin.endsWith(' ')) metin = `${metin.slice(0, -1)}${dil === 'ar' ? 'ا' : 'a'}`
  return metin
}

/** Sonuna bir sözcük zincirini ekleyerek metni TAM `hedef` uzunluğa getirir (arayüz metinleri: yer tutucular ve etiketler bozulmaz). */
export function metniUzat(metin: string, hedef: number, dil: ZorlamaDili): string {
  if (metin.length >= hedef) return metin
  const kalan = hedef - metin.length
  if (kalan < 2) return metin
  return `${metin} ${uzunMetinUret(dil, kalan - 1)}`
}

const dugum = (tur: string, ek: Kayit, yon: 'ltr' | 'rtl') => ({ type: tur, version: 1, direction: yon, format: '', indent: 0, ...ek })
const metinDugumu = (metin: string) => ({ type: 'text', text: metin, version: 1, format: 0, detail: 0, mode: 'normal', style: '' })

/** Uzun zengin metin: bir başlık, uzun paragraflar ve bir liste (Lexical JSON). */
export function zenginMetinUret(dil: ZorlamaDili): Kayit {
  const yon = dil === 'ar' ? 'rtl' : 'ltr'
  const paragraf = (n: number) => dugum('paragraph', { children: [metinDugumu(uzunMetinUret(dil, n))], textFormat: 0 }, yon)
  return {
    root: dugum(
      'root',
      {
        children: [
          dugum('heading', { tag: 'h2', children: [metinDugumu(uzunMetinUret(dil, 60))] }, yon),
          paragraf(600),
          paragraf(420),
          dugum(
            'list',
            { listType: 'bullet', start: 1, tag: 'ul', children: [1, 2, 3].map((i) => dugum('listitem', { value: i, children: [metinDugumu(uzunMetinUret(dil, 120))] }, yon)) },
            yon,
          ),
          paragraf(300),
        ],
      },
      yon,
    ),
  }
}

// --- Veriyi sınırlara zorlama ----------------------------------------------------------------------------------------------------------------

// Hiçbir zaman değiştirilmeyen alanlar (kimlik niteliğinde veya sistem alanları).
const KORUNAN: ReadonlySet<string> = new Set(['id', 'slug', 'key', 'seedKey', 'searchText', 'previousSlugs', 'blockType', 'blockName', 'reviewStatus', 'translationStatus', '_status', 'createdAt', 'updatedAt', 'deletedAt'])

const sinirAnahtari = (alan: GezginAlan): string | undefined => {
  const k = alan.admin?.custom?.sinir
  return typeof k === 'string' ? k : undefined
}

const nesneMi = (d: unknown): d is Kayit => typeof d === 'object' && d !== null && !Array.isArray(d)

function satiriKopyala(satir: unknown): unknown {
  const kopya = structuredClone(satir) as Kayit
  const temizle = (d: unknown): void => {
    if (Array.isArray(d)) d.forEach(temizle)
    else if (nesneMi(d)) {
      delete d.id
      Object.values(d).forEach(temizle)
    }
  }
  temizle(kopya)
  return kopya
}

/**
 * `veri`yi (tek dilin düz değerleri; belge veya blok satırı) yerinde sınırlara zorlar. `alanlar` Payload yapılandırmasındaki alan listesidir.
 * `sayac` kaç metin ve dizinin değiştiğini sayar (testler ve rapor için).
 */
export function sinirlaraZorla(alanlar: readonly GezginAlan[], veri: Kayit, dil: ZorlamaDili, sayac: { metin: number; dizi: number; bos: number } = { metin: 0, dizi: 0, bos: 0 }): typeof sayac {
  for (const alan of alanlar) {
    if (alan.type === 'ui') continue
    if (alan.type === 'row' || alan.type === 'collapsible') {
      sinirlaraZorla(alan.fields ?? [], veri, dil, sayac)
      continue
    }
    if (alan.type === 'tabs') {
      for (const sekme of alan.tabs ?? []) {
        if (sekme.name) {
          const ic = veri[sekme.name]
          if (nesneMi(ic)) sinirlaraZorla(sekme.fields, ic, dil, sayac)
        } else sinirlaraZorla(sekme.fields, veri, dil, sayac)
      }
      continue
    }
    const ad = alan.name
    if (!ad || KORUNAN.has(ad) || alan.admin?.hidden) continue
    const anahtar = sinirAnahtari(alan)
    const zorunlu = (alan as { required?: boolean }).required === true

    switch (alan.type) {
      case 'text':
      case 'textarea': {
        if (anahtar && anahtar in METIN_SINIRLARI) {
          veri[ad] = uzunMetinUret(dil, METIN_SINIRLARI[anahtar as MetinYolu].enFazla)
          sayac.metin++
        } else if (!zorunlu && typeof veri[ad] === 'string') {
          // İsteğe bağlı ve sınırsız metin: boş bırakılır (alan gizlenmeli, "undefined" görünmemeli).
          veri[ad] = null
          sayac.bos++
        }
        break
      }
      case 'richText': {
        veri[ad] = zenginMetinUret(dil)
        sayac.metin++
        break
      }
      case 'upload': {
        if (alan.hasMany) {
          const liste = Array.isArray(veri[ad]) ? (veri[ad] as unknown[]) : []
          if (anahtar && anahtar in DIZI_SINIRLARI && liste.length > 0) {
            const enFazla = DIZI_SINIRLARI[anahtar as DiziYolu].enFazla
            while (liste.length < enFazla) liste.push(liste[liste.length % Math.max(1, liste.length)])
            veri[ad] = liste.slice(0, enFazla)
            sayac.dizi++
          } else if (!zorunlu) {
            veri[ad] = []
            sayac.bos++
          }
        } else if (!zorunlu && veri[ad] !== undefined && veri[ad] !== null) {
          veri[ad] = null
          sayac.bos++
        }
        break
      }
      case 'array': {
        const satirlar = Array.isArray(veri[ad]) ? (veri[ad] as unknown[]) : null
        if (!satirlar) break
        if (anahtar && anahtar in DIZI_SINIRLARI && satirlar.length > 0) {
          const enFazla = DIZI_SINIRLARI[anahtar as DiziYolu].enFazla
          while (satirlar.length < enFazla) satirlar.push(satiriKopyala(satirlar[satirlar.length - 1]))
          sayac.dizi++
        }
        for (const satir of satirlar) if (nesneMi(satir)) sinirlaraZorla(alan.fields ?? [], satir, dil, sayac)
        break
      }
      case 'blocks': {
        for (const satir of Array.isArray(veri[ad]) ? (veri[ad] as unknown[]) : []) {
          if (!nesneMi(satir)) continue
          const blok = alan.blocks?.find((b) => b.slug === satir.blockType)
          if (blok) sinirlaraZorla(blok.fields, satir, dil, sayac)
        }
        break
      }
      case 'group': {
        if (nesneMi(veri[ad])) sinirlaraZorla(alan.fields ?? [], veri[ad] as Kayit, dil, sayac)
        break
      }
      default:
        break
    }
  }
  return sayac
}

// Ana sayfa bölümleri: öntanımlı olmayan geçerli sıra; kapatılabilenlerden biri (Faaliyet akışı) kapalı. İlk görünür bölüm koyu (Haftalık program).
export const ZORLAMA_BOLUM_SIRASI: { section: string; visible: boolean }[] = [
  { section: 'dersler', visible: true },
  { section: 'kayit', visible: true },
  { section: 'risale', visible: true },
  { section: 'hizmetler', visible: true },
  { section: 'medreseler', visible: true },
  { section: 'vecize', visible: true },
  { section: 'akis', visible: false },
]

// --- Yol yardımcıları (doğrulama hatasında alanı eski değerine döndürmek için) -----------------------------------------------------------

/** `services.0.name` gibi bir yoldaki değer; yoksa undefined. */
export function yoldanOku(kok: unknown, yol: string): unknown {
  let d: unknown = kok
  for (const parca of yol.split('.')) {
    if (d === null || d === undefined || typeof d !== 'object') return undefined
    d = (d as Kayit)[parca]
  }
  return d
}

/** Yoldaki değeri yazar (ara nesneler varsa); `deger` undefined ise alan silinir. */
export function yolaYaz(kok: Kayit, yol: string, deger: unknown): void {
  const parcalar = yol.split('.')
  let d: unknown = kok
  for (const parca of parcalar.slice(0, -1)) {
    if (d === null || typeof d !== 'object') return
    d = (d as Kayit)[parca]
  }
  if (d === null || typeof d !== 'object') return
  const son = parcalar[parcalar.length - 1] as string
  if (deger === undefined) delete (d as Kayit)[son]
  else (d as Kayit)[son] = deger
}

/** Arayüz metni için hedef uzunluk ve metin: öntanımlı metin korunur, sonuna süs eklenir. */
export function arayuzZorlamaMetni(varsayilan: string, dil: ZorlamaDili): string {
  return metniUzat(varsayilan, arayuzMetniSiniri(varsayilan.length).enFazla, dil)
}
