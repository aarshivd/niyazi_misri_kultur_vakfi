// Seed verisinin saf dönüşümleri (seed/README.md → "Biçim"): yerel alanları dillere bölme, okunur anahtarları kimliğe çevirme,
// satır kimliklerini kopyalama. Payload'a bağımlı değildir; birim testlidir.

export const SEED_DILLERI = ['tr', 'en', 'ar', 'ku', 'zza'] as const
export type SeedDili = (typeof SEED_DILLERI)[number]

type Kayit = Record<string, unknown>

const DIL_KUMESI: ReadonlySet<string> = new Set(SEED_DILLERI)

function nesneMi(d: unknown): d is Kayit {
  return typeof d === 'object' && d !== null && !Array.isArray(d)
}

// Yerel alan: anahtarlarının hepsi dil kodu olan, en az bir anahtarlı nesne (`{ "tr": "…", "ar": "…" }`). Değerleri doğru/yanlış olan nesne
// yerel değildir: `admin-settings.languages` (`{ en: true, ar: false … }`) dil anahtarlıdır ama yayındaki dilleri seçen bir gruptur; yerel sanılırsa
// seed boşuna ek dil güncellemeleri yapar ve Türkçe metin öteki dillerin satırlarına kopyalanır (çeviri yokken "çevrildi" görünür).
export function yerelMi(deger: unknown): deger is Kayit {
  if (!nesneMi(deger)) return false
  const anahtarlar = Object.keys(deger)
  return anahtarlar.length > 0 && anahtarlar.every((a) => DIL_KUMESI.has(a)) && Object.values(deger).every((d) => typeof d !== 'boolean')
}

// Veride kullanılan bütün diller.
export function veridekiDiller(veri: unknown, bulunan: Set<string> = new Set()): Set<string> {
  if (yerelMi(veri)) {
    for (const dil of Object.keys(veri)) bulunan.add(dil)
    return bulunan
  }
  if (Array.isArray(veri)) veri.forEach((d) => veridekiDiller(d, bulunan))
  else if (nesneMi(veri)) Object.values(veri).forEach((d) => veridekiDiller(d, bulunan))
  return bulunan
}

// Yerel alanları o dilin değerine indirger; o dilde değeri olmayan alan çıkarılır (Türkçeye düşer). Yerel olmayan her şey aynen kalır.
export function dilineBol(veri: unknown, dil: string): unknown {
  if (yerelMi(veri)) return dil in veri ? veri[dil] : undefined
  if (Array.isArray(veri)) return veri.map((d) => dilineBol(d, dil))
  if (nesneMi(veri)) {
    const sonuc: Kayit = {}
    for (const [ad, deger] of Object.entries(veri)) {
      const bolunmus = dilineBol(deger, dil)
      if (bolunmus !== undefined) sonuc[ad] = bolunmus
    }
    return sonuc
  }
  return veri
}

// Başka bir dilde yazarken dizi/blok satırları aynı kimliklerle gönderilmelidir; yoksa Payload yeni satır açar ve diğer dillerdeki
// değerler kaybolur. `hedef`in satırlarına `kaynak`taki (kaydedilmiş belge) satır kimlikleri sırayla kopyalanır.
export function idleriKopyala(hedef: unknown, kaynak: unknown): void {
  if (Array.isArray(hedef) && Array.isArray(kaynak)) {
    hedef.forEach((satir, i) => {
      const k = kaynak[i]
      if (nesneMi(satir) && nesneMi(k)) {
        if ('id' in k && k.id !== undefined) satir.id = k.id
        idleriKopyala(satir, k)
      }
    })
    return
  }
  if (nesneMi(hedef) && nesneMi(kaynak)) {
    for (const [ad, deger] of Object.entries(hedef)) {
      if (ad in kaynak) idleriKopyala(deger, kaynak[ad])
    }
  }
}

// Seed dosyalarına özgü, şemada olmayan üst düzey anahtarlar.
const SEED_ANAHTARLARI = ['_not', 'dosya', 'klasor', 'kullanim'] as const
export function seedAnahtarlariniAyikla(kayit: Kayit): Kayit {
  const kopya = { ...kayit }
  for (const a of SEED_ANAHTARLARI) delete kopya[a]
  return kopya
}

export type Cozumleyiciler = {
  medya: (dosyaAdi: string) => string | number
  medrese: (slug: string) => string | number
  program: (anahtar: string) => string | number
  iletisim: (seedKey: string) => string | number
}

const MEDYA_ANAHTARLARI = new Set(['image', 'coverImage', 'photo', 'photos', 'gallery', 'logo', 'appIcon', 'shareImage'])
const MEDRESE_ANAHTARLARI = new Set(['madrasa', 'headquarters'])
const PROGRAM_ANAHTARLARI = new Set(['program', 'programs'])

function coz(deger: unknown, f: (anahtar: string) => string | number): unknown {
  if (deger === null || deger === undefined || deger === '') return null
  if (Array.isArray(deger)) return deger.map((d) => coz(d, f))
  if (typeof deger === 'string') return f(deger)
  return deger
}

// Okunur anahtarları (medya dosya adı, medrese slug'ı, program anahtarı, iletişim noktası seedKey'i) kimliğe çevirir.
// Çözülemeyen anahtar seed'i durdurur: sessizce boş bırakılmaz.
export function anahtarlariCoz(veri: unknown, c: Cozumleyiciler): unknown {
  if (Array.isArray(veri)) return veri.map((d) => anahtarlariCoz(d, c))
  if (!nesneMi(veri)) return veri
  const sonuc: Kayit = {}
  for (const [ad, deger] of Object.entries(veri)) {
    if (MEDYA_ANAHTARLARI.has(ad) && (typeof deger === 'string' || Array.isArray(deger) || deger === null)) sonuc[ad] = coz(deger, c.medya)
    else if (MEDRESE_ANAHTARLARI.has(ad) && (typeof deger === 'string' || deger === null)) sonuc[ad] = coz(deger, c.medrese)
    else if (PROGRAM_ANAHTARLARI.has(ad) && (typeof deger === 'string' || Array.isArray(deger) || deger === null)) sonuc[ad] = coz(deger, c.program)
    else if (ad === 'defaultContact' && (typeof deger === 'string' || deger === null)) sonuc[ad] = coz(deger, c.iletisim)
    else sonuc[ad] = anahtarlariCoz(deger, c)
  }
  return sonuc
}

// `…Markdown` ile biten alanlar Lexical'e çevrilip son eki olmayan alana yazılır (`contentMarkdown` → `content`, `legal.kvkkMarkdown` →
// `legal.kvkk`). Her seviyede (diziler, bloklar, gruplar) uygulanır; dönüşüm dile göre yapılır.
export type MarkdownCevirici = (markdown: string) => Promise<unknown>

export async function markdownCevir(veri: unknown, cevir: MarkdownCevirici): Promise<unknown> {
  if (Array.isArray(veri)) return Promise.all(veri.map((d) => markdownCevir(d, cevir)))
  if (!nesneMi(veri)) return veri
  const sonuc: Kayit = {}
  for (const [ad, deger] of Object.entries(veri)) {
    if (ad.endsWith('Markdown') && ad.length > 'Markdown'.length) {
      const hedef = ad.slice(0, -'Markdown'.length)
      if (yerelMi(deger)) {
        const diller: Kayit = {}
        for (const [dil, metin] of Object.entries(deger)) diller[dil] = await cevir(String(metin))
        sonuc[hedef] = diller
      } else if (typeof deger === 'string') {
        sonuc[hedef] = await cevir(deger)
      }
    } else {
      sonuc[ad] = await markdownCevir(deger, cevir)
    }
  }
  return sonuc
}

// İki nesneyi derinlemesine birleştirir (`ust` kazanır). Diziler ve yerel alanlar bütün olarak değiştirilir.
export function derinBirlestir(taban: unknown, ust: unknown): unknown {
  if (nesneMi(taban) && nesneMi(ust) && !yerelMi(ust)) {
    const sonuc: Kayit = { ...taban }
    for (const [ad, deger] of Object.entries(ust)) sonuc[ad] = ad in taban ? derinBirlestir(taban[ad], deger) : deger
    return sonuc
  }
  return ust
}
