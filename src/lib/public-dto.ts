// Herkese açık veri dönüştürücüleri (docs/06 → "Herkese açık veri dönüştürücüleri"). Sayfalara ve istemci bileşenlerine YALNIZCA bu
// fonksiyonların çıktısı gider. Dönüştürücüler İZİN LİSTESİYLE çalışır (yalnızca sayılan alanlar kopyalanır; `...doc` yasak) ve çıktı zod
// şemasıyla doğrulanır: bozuk veri öntanımlıya düşer (site çökmez) ve hata günlüğe yazılır.
//
// KONUM GİZLİLİĞİ: medrese koordinatı (`location`) hiçbir DTO'da yoktur; yalnızca `hasLocation: boolean` vardır (docs/00 → karar 13).
// `contactConsent` / `publishConsent` işaretli değilse ad ve numaralar boş döner. Yerel metinler `{ text, lang }` biçimindedir
// (`lang`: gösterilen metnin dili; Türkçeye düşmüşse 'tr').
import { z } from '@/lib/zod'
import { otomatikYazi, type OtomatikYazi } from './adresler'
import { DILLER, type Dil } from './dil-kodlari'
import { tamamDiller } from './ceviri-durumu'
import { ilceAdi } from './ilceler'
import { normallestir, type Bolum } from './ana-sayfa-bolumleri'
import { gunKismi } from './tarih'
import { ONIZLEME_EN_FAZLA, ONIZLEME_ONEKI } from './gorsel-onizleme'
import { diziSiniri, sayiSiniri } from './icerik-sinirlari'
import { dilHaritasiMi, yerelCoz, yerelKati, type Yerel } from './yerel'
import { yerTutucuMu } from './normalize'
import { icAdres } from './yerel-gosterim'
import { zenginMetinDonustur, type ZenginMetin } from './zengin-metin'
import { ICON_ADLARI } from '@/components/ui/icon-adlari'
import { SIMGE_SECENEKLERI } from '@/lib/simgeler'
import { GORUNUM_VARSAYILANI, varsayilanGorselYolu, type Gorunum } from './varsayilanlar'

type Kayit = Record<string, unknown>

// --- Ortak şemalar ve yardımcılar ----------------------------------------------------------------------------------------------

const dilSemasi = z.enum(DILLER)
const metinSemasi = z.object({ text: z.string(), lang: dilSemasi })
const icerikSemasi = z.object({ text: z.unknown(), lang: dilSemasi })

export const gorselSemasi = z.object({
  url: z.string().min(1),
  alt: z.string(),
  width: z.number().nullable(),
  height: z.number().nullable(),
  // Odak noktası yüzdeleri tam sayıya yuvarlanır: ondalıklı değerler (38.4 gibi) konum taramasında yanlış alarm verebilirdi.
  focalX: z.number().int().min(0).max(100),
  focalY: z.number().int().min(0).max(100),
  // Medyanın `og` boyutu (1200 × 630 JPEG): paylaşım görseli. Boyut oluşmadıysa (SVG, küçük kaynak) alan yoktur.
  ogUrl: z.string().min(1).optional(),
  // Bulanık ön izleme (yüklemede üretilen ~16 px WebP `data:` adresi): görsel gelene kadar koyu kutu yerine görünür. Yalnızca beklenen önekle ve boyutla kabul edilir.
  blurDataURL: z.string().startsWith(ONIZLEME_ONEKI).max(ONIZLEME_EN_FAZLA).optional(),
})
export type PublicGorsel = z.infer<typeof gorselSemasi>

function guvenli<T>(ad: string, sema: z.ZodType<T>, deger: unknown, varsayilan: T): T {
  const sonuc = sema.safeParse(deger)
  if (sonuc.success) return sonuc.data
  // Günlüğe yalnızca alan yolları yazılır; değer (kişisel veri/konum olabilir) yazılmaz.
  console.error(`[public-dto] ${ad} doğrulanamadı: ${sonuc.error.issues.map((i) => i.path.join('.')).join(', ')}`)
  return varsayilan
}

const dizge = (d: unknown): string => (typeof d === 'string' ? d : '')
const bos = (d: unknown): string | null => (typeof d === 'string' && d.trim() !== '' ? d : null)
const sayi = (d: unknown): number | null => (typeof d === 'number' && Number.isFinite(d) ? d : null)
const kayit = (d: unknown): Kayit | null => (typeof d === 'object' && d !== null && !Array.isArray(d) ? (d as Kayit) : null)
const liste = (d: unknown): Kayit[] => (Array.isArray(d) ? d.map(kayit).filter((x): x is Kayit => x !== null) : [])
// Yalnızca dizge değerler metindir: bozuk bir satır (örn. `{ tr: 123 }`) tüm DTO'yu düşürmez, ilgili alan boş sayılır.
const metin = (d: unknown, dil: Dil): Yerel<string> | null => {
  const r = yerelCoz<unknown>(d, dil)
  return r && typeof r.text === 'string' ? { text: r.text, lang: r.lang } : null
}

// Medya belgesi (populate edilmiş) → görsel nesnesi. Kimlik (populate edilmemiş) veya url'siz belge null döner.
export function gorselDto(medya: unknown, dil: Dil): PublicGorsel | null {
  const m = kayit(medya)
  if (!m || typeof m.url !== 'string' || m.url === '') return null
  const alt = metin(m.alt, dil)?.text ?? dizge(m.alt)
  const yuvarla = (d: unknown) => Math.min(100, Math.max(0, Math.round(sayi(d) ?? 50)))
  const ogUrl = bos(kayit(kayit(m.sizes)?.og)?.url)
  const onizleme = bos(m.blurDataURL)
  return guvenli(
    'görsel',
    gorselSemasi.nullable(),
    { url: m.url, alt, width: sayi(m.width), height: sayi(m.height), focalX: yuvarla(m.focalX), focalY: yuvarla(m.focalY), ...(ogUrl ? { ogUrl } : {}), ...(onizleme && onizleme.startsWith(ONIZLEME_ONEKI) && onizleme.length <= ONIZLEME_EN_FAZLA ? { blurDataURL: onizleme } : {}) },
    null,
  )
}

const gorseller = (d: unknown, dil: Dil): PublicGorsel[] =>
  (Array.isArray(d) ? d : []).map((x) => gorselDto(x, dil)).filter((x): x is PublicGorsel => x !== null)

const eskiAdlar = (d: unknown): string[] => liste(d).map((x) => dizge(x.slug)).filter(Boolean)

// --- Medrese -------------------------------------------------------------------------------------------------------------------

// Ders, duyuru ve Site ayarları'nda medrese yalnızca bu özetle görünür (`defaultPopulate` ile aynı alanlar).
const medreseOzetiSemasi = z.object({
  slug: z.string(),
  name: metinSemasi,
  district: z.string(),
  districtName: z.string(),
  neighborhood: z.string(),
  // İlk fotoğraf: ders kartında dersin kendi görseli yoksa yedek olarak kullanılır (yalnızca `photos` okunduğunda dolar).
  photo: gorselSemasi.nullable(),
})
export type PublicMedreseOzeti = z.infer<typeof medreseOzetiSemasi>

export function toPublicMedreseOzeti(doc: Kayit | null | undefined, dil: Dil): PublicMedreseOzeti | null {
  if (!doc) return null
  const ad = metin(doc.name, dil)
  if (!ad || typeof doc.slug !== 'string') return null
  const district = dizge(doc.district)
  return guvenli(
    'medrese özeti',
    medreseOzetiSemasi.nullable(),
    {
      slug: doc.slug,
      name: ad,
      district,
      districtName: ilceAdi(district) ?? district,
      neighborhood: dizge(doc.neighborhood),
      photo: gorseller(doc.photos, dil)[0] ?? null,
    },
    null,
  )
}

const medreseSemasi = z.object({
  slug: z.string(),
  previousSlugs: z.array(z.string()),
  name: metinSemasi,
  district: z.string(),
  districtName: z.string(),
  neighborhood: z.string(),
  photos: z.array(gorselSemasi),
  about: metinSemasi.nullable(),
  cardTag: metinSemasi.nullable(),
  cardTime: metinSemasi.nullable(),
  services: z.array(z.object({ name: metinSemasi, time: metinSemasi.nullable() })),
  contactName: z.string(),
  phone: z.string(),
  whatsapp: z.string(),
  visitingHours: metinSemasi.nullable(),
  hasLocation: z.boolean(),
  order: z.number(),
})
export type PublicMedrese = z.infer<typeof medreseSemasi>

export function toPublicMedrese(doc: Kayit, dil: Dil): PublicMedrese | null {
  const ad = metin(doc.name, dil)
  if (!ad || typeof doc.slug !== 'string') return null
  const district = dizge(doc.district)
  const konum = kayit(doc.location)
  // Sorumlunun adı ve numarası yayın onayı yoksa boş döner (docs/06 `contactConsent`).
  const onayli = doc.contactConsent === true
  return guvenli<PublicMedrese | null>(
    'medrese',
    medreseSemasi.nullable(),
    {
      slug: doc.slug,
      previousSlugs: eskiAdlar(doc.previousSlugs),
      name: ad,
      district,
      districtName: ilceAdi(district) ?? district,
      neighborhood: dizge(doc.neighborhood),
      photos: gorseller(doc.photos, dil),
      about: metin(doc.about, dil),
      cardTag: metin(doc.cardTag, dil),
      cardTime: metin(doc.cardTime, dil),
      services: liste(doc.services)
        .map((s) => ({ name: metin(s.name, dil), time: metin(s.time, dil) }))
        .filter((s): s is { name: Yerel<string>; time: Yerel<string> | null } => s.name !== null),
      contactName: onayli ? dizge(doc.contactName) : '',
      phone: onayli ? dizge(doc.phone) : '',
      whatsapp: onayli ? dizge(doc.whatsapp) : '',
      visitingHours: metin(doc.visitingHours, dil),
      // Koordinatın kendisi asla çıkmaz; yalnızca var olup olmadığı.
      hasLocation: sayi(konum?.lat) !== null && sayi(konum?.lng) !== null,
      order: sayi(doc.order) ?? 0,
    },
    null,
  )
}

// --- Ders ----------------------------------------------------------------------------------------------------------------------

const dersSemasi = z.object({
  // Kalıcı kimlik: yalnızca sunucuda `.ics` `UID` için (kısa ad değişebilir). İstemci DTO'larına (`DersKartiVerisi`, `ProgramDersi`) girmez.
  id: z.string(),
  slug: z.string(),
  previousSlugs: z.array(z.string()),
  title: metinSemasi,
  type: z.string(),
  period: z.string(),
  day: z.string().nullable(),
  time: z.string().nullable(),
  date: z.string().nullable(),
  startDate: z.string().nullable(),
  endDate: z.string().nullable(),
  timeText: metinSemasi.nullable(),
  durationText: metinSemasi.nullable(),
  madrasa: medreseOzetiSemasi.nullable(),
  placeText: metinSemasi.nullable(),
  book: metinSemasi.nullable(),
  teacher: z.string().nullable(),
  exceptions: z.array(
    z.object({
      date: z.string(),
      status: z.enum(['cancelled', 'moved']),
      newDate: z.string().nullable(),
      newTime: z.string().nullable(),
      note: metinSemasi.nullable(),
    }),
  ),
  image: gorselSemasi.nullable(),
  featuredEvent: z.boolean(),
})
export type PublicDers = z.infer<typeof dersSemasi>

export function toPublicDers(doc: Kayit, dil: Dil, medrese: PublicMedreseOzeti | null): PublicDers | null {
  const baslik = metin(doc.title, dil)
  if (!baslik || typeof doc.slug !== 'string') return null
  return guvenli<PublicDers | null>(
    'ders',
    dersSemasi.nullable(),
    {
      id: String(doc.id),
      slug: doc.slug,
      previousSlugs: eskiAdlar(doc.previousSlugs),
      title: baslik,
      type: dizge(doc.type),
      period: dizge(doc.period),
      day: bos(doc.day),
      time: bos(doc.time),
      date: bos(doc.date),
      startDate: bos(doc.startDate),
      endDate: bos(doc.endDate),
      timeText: metin(doc.timeText, dil),
      durationText: metin(doc.durationText, dil),
      madrasa: medrese,
      placeText: metin(doc.placeText, dil),
      book: metin(doc.book, dil),
      teacher: bos(doc.teacher),
      exceptions: liste(doc.exceptions)
        .filter((e) => typeof e.date === 'string' && (e.status === 'cancelled' || e.status === 'moved'))
        .map((e) => ({ date: e.date as string, status: e.status as 'cancelled' | 'moved', newDate: bos(e.newDate), newTime: bos(e.newTime), note: metin(e.note, dil) })),
      image: gorselDto(doc.image, dil),
      featuredEvent: doc.featuredEvent === true,
    },
    null,
  )
}

// --- Takvim notu ---------------------------------------------------------------------------------------------------------------

const takvimNotuSemasi = z.object({ date: z.string(), title: metinSemasi, description: metinSemasi.nullable() })
export type PublicTakvimNotu = z.infer<typeof takvimNotuSemasi>

export function toPublicTakvimNotu(doc: Kayit, dil: Dil): PublicTakvimNotu | null {
  const baslik = metin(doc.title, dil)
  if (!baslik || typeof doc.date !== 'string') return null
  return guvenli<PublicTakvimNotu | null>('takvim notu', takvimNotuSemasi.nullable(), { date: doc.date, title: baslik, description: metin(doc.description, dil) }, null)
}

// --- Logo dosyası (/simge/logo) -------------------------------------------------------------------------------------------------

const logoDosyasiSemasi = z.object({ filename: z.string(), mimeType: z.string(), version: z.string() })
export type PublicLogoDosyasi = z.infer<typeof logoDosyasiSemasi>

// Yalnızca dosya adı, tür ve sürüm (medyanın `updatedAt`'i; Görünüm DTO'sundaki `logo.version` / `appIconVersion` ile aynı değer). Adres ve alt metin
// gitmez. `alan`: `logo` (`/simge/logo`) veya `appIcon` (`/simge/<boyut>.png`, manifest).
export function toPublicLogoDosyasi(doc: Kayit | null, alan: 'logo' | 'appIcon' = 'logo'): PublicLogoDosyasi | null {
  const logo = kayit(doc?.[alan])
  if (!logo || typeof logo.filename !== 'string' || logo.filename === '') return null
  const sonuc = logoDosyasiSemasi.safeParse({
    filename: logo.filename,
    mimeType: dizge(logo.mimeType),
    version: typeof logo.updatedAt === 'string' ? String(Date.parse(logo.updatedAt) || 0) : '0',
  })
  return sonuc.success ? sonuc.data : null
}

// --- Namaz vakti ---------------------------------------------------------------------------------------------------------------

const VAKIT_SAATI = /^([01]\d|2[0-3]):[0-5]\d$/
const vakitSaatiSemasi = z.string().regex(VAKIT_SAATI)
const vakitGunuSemasi = z.object({
  place: z.string(),
  date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  // Kaynak satırı için ("Diyanet İşleri Başkanlığı" · "hesaplanmış vakitler"); kayıt kimliği gitmez.
  source: z.enum(['diyanet', 'aladhan']),
  times: z.object({
    imsak: vakitSaatiSemasi,
    gunes: vakitSaatiSemasi,
    ogle: vakitSaatiSemasi,
    ikindi: vakitSaatiSemasi,
    aksam: vakitSaatiSemasi,
    yatsi: vakitSaatiSemasi,
  }),
})
export type PublicVakitGunu = z.infer<typeof vakitGunuSemasi>

// Yalnızca yer, gün, kaynak ve altı saat; kayıt kimliği gitmez.
export function toPublicVakit(doc: Kayit): PublicVakitGunu | null {
  const aday = {
    place: doc.place,
    date: doc.date,
    source: doc.source,
    times: { imsak: doc.imsak, gunes: doc.gunes, ogle: doc.ogle, ikindi: doc.ikindi, aksam: doc.aksam, yatsi: doc.yatsi },
  }
  const sonuc = vakitGunuSemasi.safeParse(aday)
  return sonuc.success ? sonuc.data : null
}

// --- Duyuru --------------------------------------------------------------------------------------------------------------------

const seoSemasi = z.object({ title: metinSemasi.nullable(), description: metinSemasi.nullable(), image: gorselSemasi.nullable() })

// Panelde seçilen simgeler (`lib/simgeler.ts`); geçersiz/boş değer çağıranın yedeğine düşer.
const SIMGELER = SIMGE_SECENEKLERI
const simgeSemasi = z.enum(SIMGELER)
const simgeCoz = (d: unknown, yedek: (typeof SIMGELER)[number]): (typeof SIMGELER)[number] =>
  (SIMGELER as readonly string[]).includes(d as string) && (ICON_ADLARI as readonly string[]).includes(d as string) ? (d as (typeof SIMGELER)[number]) : yedek
const seoDto = (meta: unknown, dil: Dil) => {
  const m = kayit(meta)
  return { title: metin(m?.title, dil), description: metin(m?.description, dil), image: gorselDto(m?.image, dil) }
}

const duyuruSemasi = z.object({
  slug: z.string(),
  previousSlugs: z.array(z.string()),
  title: metinSemasi,
  category: z.string(),
  publishedAt: z.string().nullable(),
  /** Son değişiklik (ISO); yalnızca duyuru ayrıntısında okunur (`dateModified`), kartlarda null. */
  updatedAt: z.string().nullable(),
  coverImage: gorselSemasi.nullable(),
  excerpt: metinSemasi.nullable(),
  content: icerikSemasi.nullable(),
  pinned: z.boolean(),
  summary: z.object({
    deadline: z.string().nullable(),
    term: metinSemasi.nullable(),
    place: metinSemasi.nullable(),
    phone: z.string().nullable(),
  }),
  programKey: z.string().nullable(),
  madrasa: medreseOzetiSemasi.nullable(),
  gallery: z.array(gorselSemasi),
  seo: seoSemasi,
  /** Dil Türkçe değil ve bu dildeki çeviri `tamam` değilse gövdenin başında "Bu içerik henüz çevrilmedi." notu gösterilir (docs/07). */
  ceviriNotu: z.boolean(),
  /** İçeriği `tamam` olan diller (hreflang ve site haritası; Türkçe dahil olabilir). Kart okumalarında `translationStatus` seçilmediğinden boştur. */
  ceviriTamam: z.array(dilSemasi),
})
// Gövde ham Lexical değil, izin listeli ağaçtır (`zengin-metin.ts`); şema `content.text`'i gevşek doğrular.
export type PublicDuyuru = Omit<z.infer<typeof duyuruSemasi>, 'content'> & { content: Yerel<ZenginMetin> | null }

export function toPublicDuyuru(doc: Kayit, dil: Dil, ctx: { medrese: PublicMedreseOzeti | null; programKey: string | null }): PublicDuyuru | null {
  const baslik = metin(doc.title, dil)
  if (!baslik || typeof doc.slug !== 'string') return null
  const ozet = kayit(doc.summary)
  return guvenli<PublicDuyuru | null>(
    'duyuru',
    duyuruSemasi.nullable() as unknown as z.ZodType<PublicDuyuru | null>,
    {
      slug: doc.slug,
      previousSlugs: eskiAdlar(doc.previousSlugs),
      title: baslik,
      category: dizge(doc.category),
      publishedAt: bos(doc.publishedAt),
      updatedAt: bos(doc.updatedAt),
      coverImage: gorselDto(doc.coverImage, dil),
      excerpt: metin(doc.excerpt, dil),
      content: zenginCoz(doc.content, dil),
      pinned: doc.pinned === true,
      summary: { deadline: bos(ozet?.deadline), term: metin(ozet?.term, dil), place: metin(ozet?.place, dil), phone: bos(ozet?.phone) },
      programKey: ctx.programKey,
      madrasa: ctx.medrese,
      gallery: gorseller(doc.gallery, dil),
      seo: seoDto(doc.meta, dil),
      ceviriNotu: dil !== 'tr' && yerelKati<string>(doc.translationStatus, dil) !== 'tamam',
      ceviriTamam: tamamDiller(doc.translationStatus),
    },
    null,
  )
}

// --- Kayıt programı ve iletişim noktası ----------------------------------------------------------------------------------------

const iletisimSemasi = z.object({
  role: metinSemasi,
  personName: z.string(),
  programs: z.array(z.string()),
  regions: z.array(z.string()),
  areaText: metinSemasi.nullable(),
  phone: z.string(),
  whatsapp: z.string(),
  hours: metinSemasi.nullable(),
  messageTemplate: metinSemasi.nullable(),
  order: z.number(),
})
export type PublicIletisim = z.infer<typeof iletisimSemasi>

export function toPublicIletisim(doc: Kayit, dil: Dil, programAnahtarlari: ReadonlyMap<string | number, string>): PublicIletisim | null {
  const rol = metin(doc.role, dil)
  if (!rol) return null
  // Yayın onayı yoksa ad ve kişisel numara boş döner; genel hat kullanılır (docs/06 `publishConsent`).
  const onayli = doc.publishConsent === true
  const programlar = (Array.isArray(doc.programs) ? doc.programs : [])
    .map((p) => programAnahtarlari.get((kayit(p)?.id ?? p) as string | number))
    .filter((p): p is string => typeof p === 'string')
  return guvenli<PublicIletisim | null>(
    'iletişim noktası',
    iletisimSemasi.nullable(),
    {
      role: rol,
      personName: onayli ? dizge(doc.personName) : '',
      programs: programlar,
      regions: (Array.isArray(doc.regions) ? doc.regions : []).filter((r): r is string => typeof r === 'string'),
      areaText: metin(doc.areaText, dil),
      phone: onayli ? dizge(doc.phone) : '',
      whatsapp: onayli ? dizge(doc.whatsapp) : '',
      hours: metin(doc.hours, dil),
      messageTemplate: metin(doc.messageTemplate, dil),
      order: sayi(doc.order) ?? 0,
    },
    null,
  )
}

const programSemasi = z.object({
  key: z.enum(['kuran', 'universite', 'lise']),
  tabLabel: metinSemasi,
  title: metinSemasi,
  subtitle: metinSemasi.nullable(),
  status: z.enum(['open', 'closed']),
  statusText: metinSemasi.nullable(),
  statusTone: z.enum(['green', 'warm']),
  deadline: z.string().nullable(),
  stamp: metinSemasi.nullable(),
  image: gorselSemasi.nullable(),
  showHousingItem: z.boolean(),
  showParentItem: z.boolean(),
  registrationNote: metinSemasi.nullable(),
  defaultContact: iletisimSemasi.nullable(),
  order: z.number(),
})
export type PublicProgram = z.infer<typeof programSemasi>

export function toPublicProgram(doc: Kayit, dil: Dil, varsayilanIletisim: PublicIletisim | null): PublicProgram | null {
  const sekme = metin(doc.tabLabel, dil)
  const baslik = metin(doc.title, dil)
  if (!sekme || !baslik) return null
  return guvenli<PublicProgram | null>(
    'kayıt programı',
    programSemasi.nullable(),
    {
      key: doc.key,
      tabLabel: sekme,
      title: baslik,
      subtitle: metin(doc.subtitle, dil),
      status: doc.status,
      statusText: metin(doc.statusText, dil),
      statusTone: doc.statusTone === 'warm' ? 'warm' : 'green',
      deadline: bos(doc.deadline),
      stamp: metin(doc.stamp, dil),
      image: gorselDto(doc.image, dil),
      showHousingItem: doc.showHousingItem === true,
      showParentItem: doc.showParentItem === true,
      registrationNote: metin(doc.registrationNote, dil),
      defaultContact: varsayilanIletisim,
      order: sayi(doc.order) ?? 0,
    },
    null,
  )
}

// --- Eser, söz, yönetim kurulu -------------------------------------------------------------------------------------------------

const eserSemasi = z.object({
  name: metinSemasi,
  kind: z.enum(['eser', 'baslangic']),
  placeInCollection: metinSemasi.nullable(),
  description: metinSemasi.nullable(),
  audience: metinSemasi.nullable(),
  audienceIcon: simgeSemasi.nullable(),
  coverColor: z.string(),
  highlight: z.boolean(),
  showOnHome: z.boolean(),
  order: z.number(),
})
export type PublicEser = z.infer<typeof eserSemasi>

export function toPublicEser(doc: Kayit, dil: Dil): PublicEser | null {
  const ad = metin(doc.name, dil)
  if (!ad) return null
  return guvenli<PublicEser | null>(
    'eser',
    eserSemasi.nullable(),
    {
      name: ad,
      kind: doc.kind === 'baslangic' ? 'baslangic' : 'eser',
      placeInCollection: metin(doc.placeInCollection, dil),
      description: metin(doc.description, dil),
      audience: metin(doc.audience, dil),
      audienceIcon: (SIMGELER as readonly string[]).includes(doc.audienceIcon as string) ? simgeCoz(doc.audienceIcon, 'book') : null,
      coverColor: dizge(doc.coverColor) || 'c1',
      highlight: doc.highlight === true,
      showOnHome: doc.showOnHome === true,
      order: sayi(doc.order) ?? 0,
    },
    null,
  )
}

const sozSemasi = z.object({
  kind: z.enum(['ayet', 'hadis', 'vecize']),
  arabicText: z.string().nullable(),
  text: metinSemasi,
  source: metinSemasi.nullable(),
  translationSource: z.string().nullable(),
  date: z.string().nullable(),
  showInHero: z.boolean(),
})
export type PublicSoz = z.infer<typeof sozSemasi>

export function toPublicSoz(doc: Kayit, dil: Dil): PublicSoz | null {
  const metni = metin(doc.text, dil)
  if (!metni) return null
  return guvenli<PublicSoz | null>(
    'söz',
    sozSemasi.nullable(),
    {
      kind: doc.kind,
      arabicText: bos(doc.arabicText),
      text: metni,
      source: metin(doc.source, dil),
      translationSource: bos(doc.translationSource),
      date: bos(doc.date),
      showInHero: doc.showInHero === true,
    },
    null,
  )
}

const uyeSemasi = z.object({ name: z.string(), role: metinSemasi.nullable(), photo: gorselSemasi.nullable(), order: z.number() })
export type PublicUye = z.infer<typeof uyeSemasi>

export function toPublicUye(doc: Kayit, dil: Dil): PublicUye | null {
  if (typeof doc.name !== 'string') return null
  return guvenli<PublicUye | null>('yönetim kurulu', uyeSemasi.nullable(), { name: doc.name, role: metin(doc.role, dil), photo: gorselDto(doc.photo, dil), order: sayi(doc.order) ?? 0 }, null)
}

// --- Site ayarları, diller, yasal metinler -------------------------------------------------------------------------------------

const ayarSemasi = z.object({
  contact: z.object({ phone: z.string(), whatsapp: z.string(), email: z.string() }),
  // Vakıf merkezi medresesinin konumu GELMEZ: yalnızca ilçe, mahalle ve haritada açma olanağı.
  headquarters: medreseOzetiSemasi.extend({ hasLocation: z.boolean() }).nullable(),
  visitingHours: z.array(z.object({ label: metinSemasi, hours: metinSemasi })),
  social: z.object({ youtube: z.string(), instagram: z.string(), x: z.string(), facebook: z.string() }),
  whatsappChannel: z.string(),
  topStrip: z.object({ active: z.boolean(), text: metinSemasi.nullable(), linkText: metinSemasi.nullable(), link: z.string(), endDate: z.string().nullable() }),
  promoVideo: z.string(),
  educationTerm: z.string(),
  faq: z.array(z.object({ question: metinSemasi, answer: metinSemasi })),
  description: metinSemasi.nullable(),
})
export type PublicAyarlar = z.infer<typeof ayarSemasi>

export function toPublicAyarlar(doc: Kayit, dil: Dil, merkez: Kayit | null): PublicAyarlar {
  const iletisim = kayit(doc.contact)
  const sosyal = kayit(doc.social)
  const serit = kayit(doc.topStrip)
  const merkezOzeti = toPublicMedreseOzeti(merkez, dil)
  const konum = kayit(merkez?.location)
  const varsayilan: PublicAyarlar = {
    contact: { phone: '', whatsapp: '', email: '' },
    headquarters: null,
    visitingHours: [],
    social: { youtube: '', instagram: '', x: '', facebook: '' },
    whatsappChannel: '',
    topStrip: { active: false, text: null, linkText: null, link: '', endDate: null },
    promoVideo: '',
    educationTerm: '',
    faq: [],
    description: null,
  }
  return guvenli(
    'site ayarları',
    ayarSemasi,
    {
      contact: { phone: dizge(iletisim?.phone), whatsapp: dizge(iletisim?.whatsapp), email: dizge(iletisim?.email) },
      headquarters: merkezOzeti ? { ...merkezOzeti, hasLocation: sayi(konum?.lat) !== null && sayi(konum?.lng) !== null } : null,
      visitingHours: liste(doc.visitingHours)
        .map((g) => ({ label: metin(g.label, dil), hours: metin(g.hours, dil) }))
        .filter((g): g is { label: Yerel<string>; hours: Yerel<string> } => g.label !== null && g.hours !== null),
      social: { youtube: dizge(sosyal?.youtube), instagram: dizge(sosyal?.instagram), x: dizge(sosyal?.x), facebook: dizge(sosyal?.facebook) },
      whatsappChannel: dizge(doc.whatsappChannel),
      topStrip: {
        active: serit?.active === true,
        text: metin(serit?.text, dil),
        linkText: metin(serit?.linkText, dil),
        link: dizge(serit?.link),
        endDate: bos(serit?.endDate),
      },
      promoVideo: dizge(doc.promoVideo),
      educationTerm: dizge(doc.educationTerm),
      faq: liste(doc.faq)
        .map((s) => ({ question: metin(s.question, dil), answer: metin(s.answer, dil) }))
        .filter((s): s is { question: Yerel<string>; answer: Yerel<string> } => s.question !== null && s.answer !== null),
      description: metin(kayit(doc.meta)?.description, dil),
    },
    varsayilan,
  )
}

// Yayındaki diller: Türkçe her zaman açıktır; `admin-settings.languages` diğerlerini belirler (docs/07).
export function toPublicDiller(doc: Kayit | null): Dil[] {
  const l = kayit(doc?.languages)
  return DILLER.filter((d) => d === 'tr' || l?.[d] !== false)
}

// Yasal metinler ham Lexical olarak sayfaya gitmez: izin listeli `ZenginMetin` ağacına çevrilir (Vakfımız kalıbı).
const zenginIcerikSemasi = z.object({ text: z.array(z.looseObject({ tur: z.string() })), lang: dilSemasi })
const yasalSemasi = z.object({
  kvkk: zenginIcerikSemasi.nullable(),
  cookies: zenginIcerikSemasi.nullable(),
  imprint: zenginIcerikSemasi.nullable(),
  /** İstanbul günü, `YYYY-MM-DD`. */
  updatedAt: z.string().nullable(),
  /** Dil Türkçe değil ve bu dildeki çeviri `tamam` değilse gövdenin başında "Bu içerik henüz çevrilmedi." notu gösterilir (docs/07). */
  ceviriNotu: z.boolean(),
  /** İçeriği `tamam` olan diller (hreflang ve site haritası; Türkçe dahil olabilir). Kart okumalarında `translationStatus` seçilmediğinden boştur. */
  ceviriTamam: z.array(dilSemasi),
})
export type PublicYasal = Omit<z.infer<typeof yasalSemasi>, 'kvkk' | 'cookies' | 'imprint'> & {
  kvkk: Yerel<ZenginMetin> | null
  cookies: Yerel<ZenginMetin> | null
  imprint: Yerel<ZenginMetin> | null
}

const YASAL_BOS: PublicYasal = { kvkk: null, cookies: null, imprint: null, updatedAt: null, ceviriNotu: false, ceviriTamam: [] }

export function toPublicYasal(doc: Kayit | null, dil: Dil): PublicYasal {
  const y = kayit(doc?.legal)
  const guncelleme = bos(y?.updatedAt)
  return guvenli<PublicYasal>(
    'yasal metinler',
    yasalSemasi as unknown as z.ZodType<PublicYasal>,
    {
      kvkk: zenginCoz(y?.kvkk, dil),
      cookies: zenginCoz(y?.cookies, dil),
      imprint: zenginCoz(y?.imprint, dil),
      updatedAt: guncelleme === null ? null : gunKismi(guncelleme),
      ceviriNotu: dil !== 'tr' && yerelKati<string>(doc?.translationStatus, dil) !== 'tamam',
      ceviriTamam: tamamDiller(doc?.translationStatus),
    },
    YASAL_BOS,
  )
}

// --- Vakfımız ve Risale-i Nur sayfaları ----------------------------------------------------------------------------------------

const vakfimizSemasi = z.object({
  history: z.object({ text: z.array(z.looseObject({ tur: z.string() })), lang: dilSemasi }).nullable(),
  milestones: z.array(z.object({ yearLabel: metinSemasi.nullable(), text: metinSemasi })),
  principles: z.array(z.object({ icon: simgeSemasi, title: metinSemasi, text: metinSemasi.nullable() })),
  services: z.array(
    z.object({
      title: metinSemasi,
      shortTitle: metinSemasi.nullable(),
      description: metinSemasi.nullable(),
      shortDescription: metinSemasi.nullable(),
      image: gorselSemasi.nullable(),
      linkLabel: metinSemasi.nullable(),
      href: z.string().nullable(),
      showOnHome: z.boolean(),
    }),
  ),
  seo: seoSemasi,
  /** Dil Türkçe değil ve bu dildeki çeviri `tamam` değilse gövdenin başında "Bu içerik henüz çevrilmedi." notu gösterilir (docs/07). */
  ceviriNotu: z.boolean(),
  /** İçeriği `tamam` olan diller (hreflang ve site haritası; Türkçe dahil olabilir). Kart okumalarında `translationStatus` seçilmediğinden boştur. */
  ceviriTamam: z.array(dilSemasi),
})
export type PublicVakfimiz = Omit<z.infer<typeof vakfimizSemasi>, 'history'> & { history: Yerel<ZenginMetin> | null }

const VAKFIMIZ_BOS: PublicVakfimiz = { history: null, milestones: [], principles: [], services: [], seo: { title: null, description: null, image: null }, ceviriNotu: false, ceviriTamam: [] }

// Zengin metinde "boş" ağaca göre belirlenir: yalnızca boş paragraf içeren bir dil Türkçe yedeğe düşer (yerelCoz yalnızca boş dizgeyi boş sayar).
function zenginCoz(ham: unknown, dil: Dil): Yerel<ZenginMetin> | null {
  const harita = dilHaritasiMi(ham) ? ham : null
  for (const aday of dil === 'tr' ? (['tr'] as const) : ([dil, 'tr'] as const)) {
    const agac = zenginMetinDonustur(harita?.[aday])
    if (agac.length > 0) return { text: agac, lang: aday }
  }
  return null
}

export function toPublicVakfimiz(doc: Kayit | null, dil: Dil): PublicVakfimiz {
  if (!doc) return VAKFIMIZ_BOS
  const ham = {
    history: zenginCoz(doc.history, dil),
    milestones: liste(doc.milestones)
      .map((m) => ({ yearLabel: metin(m.yearLabel, dil), text: metin(m.text, dil) }))
      .filter((m) => m.text !== null),
    principles: liste(doc.principles)
      .map((p) => ({ icon: simgeCoz(p.icon, 'book'), title: metin(p.title, dil), text: metin(p.text, dil) }))
      .filter((p) => p.title !== null),
    services: liste(doc.services)
      .map((h) => ({
        title: metin(h.title, dil),
        shortTitle: metin(h.shortTitle, dil),
        description: metin(h.description, dil),
        shortDescription: metin(h.shortDescription, dil),
        image: gorselDto(h.image, dil),
        linkLabel: metin(h.linkLabel, dil),
        href: bos(h.href),
        showOnHome: h.showOnHome === true,
      }))
      .filter((h) => h.title !== null),
    seo: seoDto(doc.meta, dil),
    ceviriNotu: dil !== 'tr' && yerelKati<string>(doc.translationStatus, dil) !== 'tamam',
      ceviriTamam: tamamDiller(doc.translationStatus),
  }
  // Zod şeması `history.text`'i gevşek nesne dizisi olarak doğrular; çıktı tipi ZenginMetin'dir.
  return guvenli<PublicVakfimiz>('vakfımız sayfası', vakfimizSemasi as unknown as z.ZodType<PublicVakfimiz>, ham, VAKFIMIZ_BOS)
}

// Risale-i Nur sayfası: Vakfımız kalıbı (izin listeli, zod şemalı). Simge boş/geçersizse bileşenin öntanımlısı: bilgi kutusu sıraya göre
// kişi · takvim · kitap · kandil, tarihçe yer çipi konum.
const BILGI_SIMGELERI = ['user', 'cal', 'book', 'lamp'] as const

const risaleSemasi = z.object({
  heroLead: metinSemasi.nullable(),
  whatIs: z.object({ text: z.array(z.looseObject({ tur: z.string() })), lang: dilSemasi }).nullable(),
  facts: z.array(z.object({ icon: simgeSemasi, label: metinSemasi, value: metinSemasi })),
  topicsLead: metinSemasi.nullable(),
  topics: z.array(z.object({ icon: simgeSemasi, title: metinSemasi, text: metinSemasi.nullable() })),
  bio: z.object({ text: z.array(z.looseObject({ tur: z.string() })), lang: dilSemasi }).nullable(),
  lifeEvents: z.array(z.object({ year: z.string(), text: metinSemasi })),
  historyLead: metinSemasi.nullable(),
  history: z.array(z.object({ years: z.string(), place: metinSemasi.nullable(), icon: simgeSemasi, title: metinSemasi, text: metinSemasi.nullable() })),
  sourcesNote: metinSemasi.nullable(),
  startersTip: metinSemasi.nullable(),
  joinSteps: z.array(z.object({ title: metinSemasi, text: metinSemasi.nullable() })),
  seo: seoSemasi,
  /** Dil Türkçe değil ve bu dildeki çeviri `tamam` değilse gövdenin başında "Bu içerik henüz çevrilmedi." notu gösterilir (docs/07). */
  ceviriNotu: z.boolean(),
  /** İçeriği `tamam` olan diller (hreflang ve site haritası; Türkçe dahil olabilir). Kart okumalarında `translationStatus` seçilmediğinden boştur. */
  ceviriTamam: z.array(dilSemasi),
})
export type PublicRisale = Omit<z.infer<typeof risaleSemasi>, 'whatIs' | 'bio'> & { whatIs: Yerel<ZenginMetin> | null; bio: Yerel<ZenginMetin> | null }

const RISALE_BOS: PublicRisale = {
  heroLead: null,
  whatIs: null,
  facts: [],
  topicsLead: null,
  topics: [],
  bio: null,
  lifeEvents: [],
  historyLead: null,
  history: [],
  sourcesNote: null,
  startersTip: null,
  joinSteps: [],
  seo: { title: null, description: null, image: null },
  ceviriNotu: false,
  ceviriTamam: [],
}

export function toPublicRisale(doc: Kayit | null, dil: Dil): PublicRisale {
  if (!doc) return RISALE_BOS
  const ham = {
    heroLead: metin(doc.heroLead, dil),
    whatIs: zenginCoz(doc.whatIs, dil),
    facts: liste(doc.facts)
      .map((f, sira) => ({ icon: simgeCoz(f.icon, BILGI_SIMGELERI[sira % BILGI_SIMGELERI.length]!), label: metin(f.label, dil), value: metin(f.value, dil) }))
      .filter((f) => f.label !== null && f.value !== null),
    topicsLead: metin(doc.topicsLead, dil),
    topics: liste(doc.topics)
      .map((t) => ({ icon: simgeCoz(t.icon, 'book'), title: metin(t.title, dil), text: metin(t.text, dil) }))
      .filter((t) => t.title !== null),
    bio: zenginCoz(doc.bio, dil),
    lifeEvents: liste(doc.lifeEvents)
      .map((o) => ({ year: dizge(o.year).trim(), text: metin(o.text, dil) }))
      .filter((o) => o.text !== null),
    historyLead: metin(doc.historyLead, dil),
    history: liste(doc.history)
      .map((d) => ({ years: dizge(d.years).trim(), place: metin(d.place, dil), icon: simgeCoz(d.icon, 'pin'), title: metin(d.title, dil), text: metin(d.text, dil) }))
      .filter((d) => d.title !== null),
    sourcesNote: metin(doc.sourcesNote, dil),
    startersTip: metin(doc.startersTip, dil),
    joinSteps: liste(doc.joinSteps)
      .map((a) => ({ title: metin(a.title, dil), text: metin(a.text, dil) }))
      .filter((a) => a.title !== null),
    seo: seoDto(doc.meta, dil),
    ceviriNotu: dil !== 'tr' && yerelKati<string>(doc.translationStatus, dil) !== 'tamam',
      ceviriTamam: tamamDiller(doc.translationStatus),
  }
  return guvenli<PublicRisale>('Risale-i Nur sayfası', risaleSemasi as unknown as z.ZodType<PublicRisale>, ham, RISALE_BOS)
}

// --- Sayfalar (panelden kurulan sayfalar) --------------------------------------------------------------------------------------

// Her blok kendi izin listesiyle dönüşür ve kendi zod şemasından geçer: bozuk bir blok yalnızca kendisini düşürür, sayfa çizilmeye devam eder.
// Zengin metin ham Lexical olarak gitmez (`zenginCoz`: izin listeli düğüm ağacı); iç adresler `icAdres` ile süzülür (geçersiz adres → bağlantısız).
const dolu = (d: unknown, dil: Dil): Yerel<string> | null => {
  const m = metin(d, dil)
  return m && m.text.trim() !== '' ? m : null
}
// Zod gevşek nesne dizisini doğrular (düğümleri `zengin-metin.ts` zaten izin listesiyle üretti); çıktı tipi ZenginMetin'dir.
const zenginSemasi = z.object({ text: z.array(z.looseObject({ tur: z.string() })), lang: dilSemasi }).nullable() as unknown as z.ZodType<Yerel<ZenginMetin> | null>

const metinOpt = metinSemasi.nullable()
const gorselOpt = gorselSemasi.nullable()

const SAYFA_DERS_TURLERI = ['umumi', 'mahalle', 'genclik', 'kuran'] as const
const SAYFA_DERS_DONEMLERI = ['haftalik', 'aylik', 'donemlik'] as const
const SAYFA_DUYURU_KATEGORILERI = ['duyuru', 'kayit', 'etkinlik', 'haber', 'faaliyet'] as const

const sayfaBloguSemasi = z.discriminatedUnion('blockType', [
  z.object({
    blockType: z.literal('pageHero'),
    eyebrow: metinOpt,
    title: metinOpt,
    lead: metinOpt,
    background: z.enum(['photo', 'pattern']),
    image: gorselOpt,
    buttons: z.array(z.object({ label: metinSemasi, href: z.string() })),
  }),
  z.object({ blockType: z.literal('richText'), content: zenginSemasi }),
  z.object({ blockType: z.literal('imageText'), title: metinOpt, content: zenginSemasi, image: gorselOpt, imageSide: z.enum(['start', 'end']) }),
  z.object({
    blockType: z.literal('cards'),
    title: metinOpt,
    lead: metinOpt,
    items: z.array(z.object({ image: gorselOpt, title: metinSemasi, text: metinOpt, href: z.string().nullable() })),
  }),
  z.object({ blockType: z.literal('steps'), title: metinOpt, items: z.array(z.object({ title: metinSemasi, text: metinOpt })) }),
  z.object({ blockType: z.literal('faq'), title: metinOpt, items: z.array(z.object({ question: metinSemasi, answer: metinSemasi })) }),
  z.object({
    blockType: z.literal('callToAction'),
    title: metinOpt,
    text: metinOpt,
    action: z.enum(['whatsapp', 'phone', 'link']),
    buttonLabel: metinOpt,
    href: z.string().nullable(),
  }),
  z.object({ blockType: z.literal('quote'), text: metinOpt, source: metinOpt }),
  z.object({ blockType: z.literal('contactBox'), title: metinOpt }),
  z.object({
    blockType: z.literal('lessonList'),
    title: metinOpt,
    type: z.enum(SAYFA_DERS_TURLERI).nullable(),
    period: z.enum(SAYFA_DERS_DONEMLERI).nullable(),
    limit: z.number().int(),
  }),
  z.object({
    blockType: z.literal('announcementList'),
    title: metinOpt,
    category: z.enum(SAYFA_DUYURU_KATEGORILERI).nullable(),
    limit: z.number().int(),
  }),
])
export type PublicSayfaBlogu = z.infer<typeof sayfaBloguSemasi>
type SayfaBloguTuru<T extends PublicSayfaBlogu['blockType']> = Extract<PublicSayfaBlogu, { blockType: T }>

function secim<T extends string>(d: unknown, secenekler: readonly T[]): T | null {
  return (secenekler as readonly string[]).includes(d as string) ? (d as T) : null
}

function sinirla(d: unknown, yol: 'pages.lessonList.limit' | 'pages.announcementList.limit'): number {
  const { enAz, enFazla } = sayiSiniri(yol)
  return Math.min(enFazla, Math.max(enAz, Math.round(sayi(d) ?? enAz)))
}

function sayfaBloguAday(b: Kayit, dil: Dil): Record<string, unknown> | null {
  const g = (d: unknown) => gorselDto(d, dil)
  switch (b.blockType) {
    case 'pageHero': {
      const image = g(b.image)
      return {
        blockType: 'pageHero',
        eyebrow: dolu(b.eyebrow, dil),
        title: dolu(b.title, dil),
        lead: dolu(b.lead, dil),
        // Fotoğraflı başlıkta görsel yoksa desenli başlık çizilir (docs/12: "görselsiz pageHero desenli başlık olur").
        background: b.background === 'photo' && image ? 'photo' : 'pattern',
        image,
        buttons: liste(b.buttons)
          .map((d) => ({ label: dolu(d.label, dil), href: icAdres(d.href) }))
          .filter((d): d is { label: Yerel<string>; href: string } => d.label !== null && d.href !== null)
          .slice(0, diziSiniri('pages.pageHero.buttons').enFazla),
      }
    }
    case 'richText':
      return { blockType: 'richText', content: zenginCoz(b.content, dil) }
    case 'imageText':
      return {
        blockType: 'imageText',
        title: dolu(b.title, dil),
        content: zenginCoz(b.content, dil),
        image: g(b.image),
        imageSide: b.imageSide === 'start' ? 'start' : 'end',
      }
    case 'cards':
      return {
        blockType: 'cards',
        title: dolu(b.title, dil),
        lead: dolu(b.lead, dil),
        items: liste(b.items)
          .map((d) => ({ image: g(d.image), title: dolu(d.title, dil), text: dolu(d.text, dil), href: icAdres(d.href) }))
          .filter((d) => d.title !== null)
          .slice(0, diziSiniri('pages.cards.items').enFazla),
      }
    case 'steps':
      return {
        blockType: 'steps',
        title: dolu(b.title, dil),
        items: liste(b.items)
          .map((d) => ({ title: dolu(d.title, dil), text: dolu(d.text, dil) }))
          .filter((d) => d.title !== null)
          .slice(0, diziSiniri('pages.steps.items').enFazla),
      }
    case 'faq':
      return {
        blockType: 'faq',
        title: dolu(b.title, dil),
        items: liste(b.items)
          .map((d) => ({ question: dolu(d.question, dil), answer: dolu(d.answer, dil) }))
          .filter((d) => d.question !== null && d.answer !== null)
          .slice(0, diziSiniri('pages.faq.items').enFazla),
      }
    case 'callToAction':
      return {
        blockType: 'callToAction',
        title: dolu(b.title, dil),
        text: dolu(b.text, dil),
        action: secim(b.action, ['whatsapp', 'phone', 'link'] as const) ?? 'whatsapp',
        buttonLabel: dolu(b.buttonLabel, dil),
        href: icAdres(b.href),
      }
    case 'quote':
      return { blockType: 'quote', text: dolu(b.text, dil), source: dolu(b.source, dil) }
    case 'contactBox':
      return { blockType: 'contactBox', title: dolu(b.title, dil) }
    case 'lessonList':
      return {
        blockType: 'lessonList',
        title: dolu(b.title, dil),
        type: secim(b.type, SAYFA_DERS_TURLERI),
        period: secim(b.period, SAYFA_DERS_DONEMLERI),
        limit: sinirla(b.limit, 'pages.lessonList.limit'),
      }
    case 'announcementList':
      return {
        blockType: 'announcementList',
        title: dolu(b.title, dil),
        category: secim(b.category, SAYFA_DUYURU_KATEGORILERI),
        limit: sinirla(b.limit, 'pages.announcementList.limit'),
      }
    default:
      return null
  }
}

export type PublicSayfa = {
  slug: string
  previousSlugs: string[]
  title: Yerel<string>
  layout: PublicSayfaBlogu[]
  seo: { title: Yerel<string> | null; description: Yerel<string> | null; image: PublicGorsel | null }
  ceviriNotu: boolean
  ceviriTamam: Dil[]
}
export type { SayfaBloguTuru }

export function toPublicSayfa(doc: Kayit, dil: Dil): PublicSayfa | null {
  const baslik = metin(doc.title, dil)
  if (!baslik || typeof doc.slug !== 'string') return null
  const bloklar: PublicSayfaBlogu[] = []
  for (const ham of liste(doc.layout)) {
    const aday = sayfaBloguAday(ham, dil)
    if (!aday) continue
    const sonuc = sayfaBloguSemasi.safeParse(aday)
    if (sonuc.success) bloklar.push(sonuc.data)
    // Günlüğe yalnızca blok türü ve alan yolları yazılır; değer yazılmaz.
    else console.error(`[public-dto] sayfa bloğu (${String(ham.blockType)}) doğrulanamadı: ${sonuc.error.issues.map((i) => i.path.join('.')).join(', ')}`)
  }
  return {
    slug: doc.slug,
    previousSlugs: eskiAdlar(doc.previousSlugs),
    title: baslik,
    layout: bloklar,
    seo: seoDto(doc.meta, dil),
    ceviriNotu: dil !== 'tr' && yerelKati<string>(doc.translationStatus, dil) !== 'tamam',
      ceviriTamam: tamamDiller(doc.translationStatus),
  }
}

// --- Görünüm ve düzen ----------------------------------------------------------------------------------------------------------

const konumSemasi = z.enum(['tasarim', 'odak'])
const yuvaDtoSemasi = z.object({ image: gorselSemasi, position: konumSemasi })
const altBilgiSatiriSemasi = z.object({ href: z.string(), label: z.string().nullable(), otomatik: z.custom<OtomatikYazi>().nullable() })

const gorunumSemasi = z.object({
  theme: z.enum(['zumrut', 'lacivert', 'komur']),
  heroTone: z.enum(['gunbatimi', 'mavisaat']),
  logo: z.object({ url: z.string(), version: z.string() }),
  showBrandText: z.boolean(),
  appIconVersion: z.string(),
  shareImage: gorselSemasi.nullable(),
  hero: yuvaDtoSemasi.extend({ overlay: z.number().int().min(40).max(80) }),
  pageImages: z.object({
    aboutHero: yuvaDtoSemasi,
    programsHero: yuvaDtoSemasi,
    madrasasHero: yuvaDtoSemasi,
    registrationHero: yuvaDtoSemasi,
    risaleImage: yuvaDtoSemasi,
    homeLessonsImage: yuvaDtoSemasi,
    filmImage: yuvaDtoSemasi,
    bandImage: yuvaDtoSemasi,
    registrationCtaImage: yuvaDtoSemasi,
  }),
  homeSections: z.array(z.object({ section: z.string(), visible: z.boolean() })),
  footerLinks: z.object({ about: z.array(altBilgiSatiriSemasi), programs: z.array(altBilgiSatiriSemasi) }),
})
export type PublicGorunum = z.infer<typeof gorunumSemasi>

// Paket görselinin kopyası (public/varsayilan): yuvanın görseli yoksa veya bulunamazsa "Varsayılana dön" her zaman çalışsın.
function varsayilanGorsel(dosya: string): PublicGorsel {
  return { url: varsayilanGorselYolu(dosya), alt: '', width: null, height: null, focalX: 50, focalY: 50 }
}

function yuvaDto(ham: unknown, varsayilanYuva: { image: string; position: 'tasarim' | 'odak' }, dil: Dil) {
  const y = kayit(ham)
  const gorsel = gorselDto(y?.image, dil)
  const konum = y?.position === 'odak' || y?.position === 'tasarim' ? y.position : varsayilanYuva.position
  // Görsel yoksa varsayılan görsel ve varsayılan konum (tasarımdaki kırpma) kullanılır.
  return gorsel ? { image: gorsel, position: konum } : { image: varsayilanGorsel(varsayilanYuva.image), position: varsayilanYuva.position }
}

export function toPublicGorunum(
  doc: Kayit | null,
  dil: Dil,
  ctx: { footerYerelEtiketler?: Kayit | null; sayfaBasliklari?: ReadonlyMap<string, Yerel<string>> } = {},
): PublicGorunum {
  const v: Gorunum = GORUNUM_VARSAYILANI
  const g = doc ?? {}
  const logoMedya = kayit(g.logo)
  const surum = (m: Kayit | null) => (m && typeof m.updatedAt === 'string' ? String(Date.parse(m.updatedAt) || 0) : '0')
  // Logo her zaman kendi alanımızdan sunulur (CSP `img-src 'self'`); yüklenmemişse rota paketteki amblemi verir (docs/12 → Marka).
  const logoUrl = '/simge/logo'
  const altBilgi = (ham: unknown, varsayilan: { href: string }[]) => {
    const satirlar = liste(ham)
    const kaynak = satirlar.length > 0 ? satirlar : varsayilan.map((s) => ({ ...s }) as Kayit)
    return kaynak
      .filter((s) => typeof s.href === 'string' && s.href !== '')
      .map((s) => {
        const href = s.href as string
        const ozel = yerelKati<string>(s.label, dil)
        const otomatik = ozel ? null : otomatikYazi(href)
        const sayfaBasligi = otomatik?.tur === 'sayfa' ? ctx.sayfaBasliklari?.get(otomatik.slug)?.text ?? null : null
        return { href, label: ozel ?? sayfaBasligi, otomatik }
      })
  }
  const OVERLAY = sayiSiniri('appearance.hero.overlay')
  const bolumler = normallestir(g.homeSections)
  const hero = kayit(g.hero)
  const adaylar = {
    theme: g.theme,
    heroTone: g.heroTone,
    logo: { url: logoUrl, version: surum(logoMedya) },
    showBrandText: g.showBrandText !== false,
    appIconVersion: surum(kayit(g.appIcon)),
    shareImage: gorselDto(g.shareImage, dil),
    hero: { ...yuvaDto(hero, v.hero, dil), overlay: Math.min(OVERLAY.enFazla, Math.max(OVERLAY.enAz, Math.round(sayi(hero?.overlay) ?? v.hero.overlay))) },
    pageImages: Object.fromEntries(
      Object.entries(v.pageImages).map(([ad, varsayilanYuva]) => [ad, yuvaDto(kayit(g.pageImages)?.[ad], varsayilanYuva, dil)]),
    ),
    homeSections: bolumler.map((b) => ({ section: b.section as Bolum, visible: b.visible })),
    footerLinks: {
      about: altBilgi(kayit(g.footerLinks)?.about, v.footerLinks.about),
      programs: altBilgi(kayit(g.footerLinks)?.programs, v.footerLinks.programs),
    },
  }
  // Bozuk (geçersiz tema, eksik alan…) veri alan alan öntanımlıya düşer; site çökmez. Tema ve ton ayrıca denetlenir.
  const tema = z.enum(['zumrut', 'lacivert', 'komur']).catch(v.theme).parse(adaylar.theme)
  const ton = z.enum(['gunbatimi', 'mavisaat']).catch(v.heroTone).parse(adaylar.heroTone)
  return guvenli<PublicGorunum>(
    'görünüm ve düzen',
    gorunumSemasi,
    { ...adaylar, theme: tema, heroTone: ton },
    {
      theme: v.theme,
      heroTone: v.heroTone,
      logo: { url: '/simge/logo', version: '0' },
      showBrandText: true,
      appIconVersion: '0',
      shareImage: null,
      hero: { image: varsayilanGorsel(v.hero.image), position: v.hero.position, overlay: v.hero.overlay },
      pageImages: Object.fromEntries(Object.entries(v.pageImages).map(([ad, y]) => [ad, { image: varsayilanGorsel(y.image), position: y.position }])) as PublicGorunum['pageImages'],
      homeSections: v.homeSections,
      footerLinks: { about: [], programs: [] },
    },
  )
}

// --- Arama sonucu --------------------------------------------------------------------------------------------------------------

// `/api/ara` yanıtı (docs/08 → "10. Site içi arama"). `href` dil öneksizdir: pencere dil önekli `Link` ile çizer (`lib/adresler.ts`).
// Konum ve iletişim alanı taşımaz; medrese için yalnızca ilçe adı ve mahalle gider.
export const ARAMA_TURLERI = ['duyuru', 'ders', 'medrese', 'eser', 'sayfa'] as const
export type AramaTuru = (typeof ARAMA_TURLERI)[number]

const aramaSonucuSemasi = z.object({
  tur: z.enum(ARAMA_TURLERI),
  baslik: metinSemasi,
  alt: metinSemasi.nullable(),
  href: z.string().startsWith('/'),
})
export type PublicAramaSonucu = z.infer<typeof aramaSonucuSemasi>

// `[Mahalle]` gibi yer tutucu satırın alt bilgisi olmaz.
function aramaAlti(deger: Yerel<string> | null): Yerel<string> | null {
  return deger && deger.text.trim() !== '' && !yerTutucuMu(deger.text) ? deger : null
}

export function toPublicAramaSonucu(tur: AramaTuru, doc: Kayit, dil: Dil): PublicAramaSonucu | null {
  const slug = typeof doc.slug === 'string' ? doc.slug : ''
  let baslik: Yerel<string> | null
  let alt: Yerel<string> | null = null
  let href: string
  switch (tur) {
    case 'duyuru':
      baslik = metin(doc.title, dil)
      alt = aramaAlti(metin(doc.excerpt, dil))
      href = `/duyurular/${slug}`
      break
    case 'ders':
      baslik = metin(doc.title, dil)
      alt = aramaAlti(metin(doc.book, dil))
      href = `/programlar?ders=${slug}`
      break
    case 'medrese': {
      baslik = metin(doc.name, dil)
      // `ilceAdi` Türkçe ad verir; mahalle yerel alandır. Karışık dil yerine tek parça Türkçe işaretlenir.
      const kod = dizge(doc.district)
      const mahalle = metin(doc.neighborhood, dil)?.text ?? ''
      const parcalar = [ilceAdi(kod) ?? kod, yerTutucuMu(mahalle) ? '' : mahalle].filter((p) => p.trim() !== '')
      alt = parcalar.length > 0 ? { text: parcalar.join(' · '), lang: 'tr' } : null
      href = `/medreseler?medrese=${slug}`
      break
    }
    case 'eser':
      baslik = metin(doc.name, dil)
      alt = aramaAlti(metin(doc.placeInCollection, dil))
      href = '/risale-i-nur#eserler'
      break
    case 'sayfa':
      baslik = metin(doc.title, dil)
      href = `/${slug}`
      break
  }
  // Kısa adı olmayan kayıt (eser hariç) açılamaz: sonuçtan düşer.
  if (!baslik || (tur !== 'eser' && slug === '')) return null
  return guvenli('arama sonucu', aramaSonucuSemasi.nullable(), { tur, baslik, alt, href }, null)
}

// --- Site haritası kaydı -------------------------------------------------------------------------------------------------------

// `sitemap.xml` için yalnızca kısa ad, son güncelleme ve çevirisi tamam olan diller (`locale: 'all'` + yedek kapalı okunmalı).
const haritaKaydiSemasi = z.object({ slug: z.string().min(1), guncelleme: z.string().nullable(), tamam: z.array(dilSemasi) })
export type PublicHaritaKaydi = z.infer<typeof haritaKaydiSemasi>

export function toPublicHaritaKaydi(doc: Kayit): PublicHaritaKaydi | null {
  if (typeof doc.slug !== 'string' || doc.slug === '') return null
  return guvenli('harita kaydı', haritaKaydiSemasi.nullable(), { slug: doc.slug, guncelleme: bos(doc.updatedAt), tamam: tamamDiller(doc.translationStatus) }, null)
}

// Tekil kayıt: yayımlanmamışsa (okuyucu null verir) çeviri tamam sayılmaz, yalnızca Türkçe listelenir.
export function toPublicHaritaTekili(doc: Kayit | null): { guncelleme: string | null; tamam: Dil[] } {
  return { guncelleme: bos(doc?.updatedAt), tamam: tamamDiller(doc?.translationStatus) }
}
