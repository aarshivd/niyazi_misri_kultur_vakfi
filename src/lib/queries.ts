// Herkese açık TÜM okumalar buradan yapılır (docs/02 → "Veri erişimi"). Payload Local API erişim kurallarını ATLAR; bu yüzden:
//  - `publishedWhere()` ile yalnızca yayımlanmış kayıtlar gelir (taslak hiçbir yerde görünmez),
//  - `depth` en fazla 1, her sorguda AÇIK `select` (ilişkili kaydın gizli alanı sızmaz; medrese `location` istemci verisine girmez),
//  - sonuç `public-dto.ts` dönüştürücülerinden geçer; çağıran sayfa yalnızca DTO görür.
// Tek istisna panelin TASLAK kipidir (`taslak: true`): giriş yapmış panel kullanıcısı önizlemede taslak veriyi görür; çöp kutusundakiler
// yine gelmez. API uç noktaları (`/api/*`) hiçbir zaman `taslak` geçmez.
// Belgeler `locale: 'all'` ile okunur; DTO istenen dili ve Türkçe yedeği çözer (`{ text, lang }`).
import path from 'node:path'
import config from '@payload-config'
import { getPayload } from 'payload'
import type { CollectionSlug, GlobalSlug, Payload, Where } from 'payload'
import type { Dil } from './dil-kodlari'
import {
  toPublicAramaSonucu,
  toPublicAyarlar,
  toPublicDers,
  toPublicDiller,
  toPublicDuyuru,
  toPublicEser,
  toPublicGorunum,
  toPublicHaritaKaydi,
  toPublicHaritaTekili,
  toPublicIletisim,
  toPublicLogoDosyasi,
  toPublicMedrese,
  toPublicMedreseOzeti,
  toPublicProgram,
  toPublicRisale,
  toPublicSayfa,
  toPublicSoz,
  toPublicTakvimNotu,
  toPublicUye,
  toPublicVakit,
  toPublicVakfimiz,
  toPublicYasal,
  type AramaTuru,
  type PublicAramaSonucu,
  type PublicIletisim,
  type PublicLogoDosyasi,
  type PublicMedreseOzeti,
  type PublicVakitGunu,
} from './public-dto'
import type { SiteHaritasiVerisi } from './site-haritasi'
import { istanbulAni } from './tarih'
import { yerelCoz, type Yerel } from './yerel'
import type { MesajAgaci } from './mesajlar'

type Kayit = Record<string, unknown>

export type OkumaSecenegi = { dil: Dil; taslak?: boolean }

// Yayımlanmış kayıt koşulu.
export function publishedWhere(): Where {
  return { _status: { equals: 'published' } }
}

// `url` dosya adından (`filename`) türetilir: `select`'te `filename` yoksa `url` null döner.
const MEDYA_POPULATE = {
  url: true,
  filename: true,
  mimeType: true,
  alt: true,
  width: true,
  height: true,
  focalX: true,
  focalY: true,
  blurDataURL: true,
  updatedAt: true,
  // Paylaşım görseli (og:image): `url` dosya adından türetildiği için `filename` de seçilir.
  sizes: { og: { url: true, filename: true } },
} as const

async function payloadAl(): Promise<Payload> {
  return getPayload({ config })
}

type BulSecenegi = {
  koleksiyon: string
  secenek: OkumaSecenegi
  where?: Where
  select: Record<string, unknown>
  sort?: string
  limit?: number
  depth?: 0 | 1
}

async function bul({ koleksiyon, secenek, where, select, sort, limit, depth = 0 }: BulSecenegi): Promise<Kayit[]> {
  const payload = await payloadAl()
  // Taslak kipinde `draft: true` okunur ve yayın koşulu kalkar; aksi hâlde yalnızca yayımlanmış kayıtlar gelir.
  const kosul: Where | undefined = secenek.taslak ? where : where ? { and: [publishedWhere(), where] } : publishedWhere()
  const sonuc = await payload.find({
    collection: koleksiyon as CollectionSlug,
    locale: 'all',
    fallbackLocale: false,
    draft: secenek.taslak === true,
    ...(kosul ? { where: kosul } : {}),
    depth,
    // Sayfalama kapalı: `limit` ile birlikte de toplam sayım sorgusu atılmaz (çağıranlar yalnızca `docs` kullanır).
    pagination: false,
    ...(limit ? { limit } : {}),
    ...(sort ? { sort } : {}),
    select: select as never,
    populate: { media: MEDYA_POPULATE } as never,
    overrideAccess: true,
  })
  return sonuc.docs as unknown as Kayit[]
}

async function tekil(slug: string, secenek: OkumaSecenegi, select?: Record<string, unknown>): Promise<Kayit | null> {
  const payload = await payloadAl()
  const belge = (await payload.findGlobal({
    slug: slug as GlobalSlug,
    locale: 'all',
    fallbackLocale: false,
    draft: secenek.taslak === true,
    depth: 1,
    ...(select ? { select: select as never } : {}),
    populate: { media: MEDYA_POPULATE } as never,
    overrideAccess: true,
  })) as unknown as Kayit | null
  // Yayımlanmamış tekil kayıt ziyaretçiye gösterilmez (taslak kipi hariç).
  if (!belge || (!secenek.taslak && belge._status !== 'published')) return null
  return belge
}

// --- Medreseler ----------------------------------------------------------------------------------------------------------------

// `location` yalnızca `hasLocation` hesabı için okunur; DTO koordinatı taşımaz.
const MEDRESE_SELECT = {
  slug: true,
  previousSlugs: true,
  name: true,
  district: true,
  neighborhood: true,
  location: true,
  photos: true,
  about: true,
  cardTag: true,
  cardTime: true,
  services: true,
  contactName: true,
  contactConsent: true,
  phone: true,
  whatsapp: true,
  visitingHours: true,
  order: true,
  _status: true,
} as const

export async function medreseler(secenek: OkumaSecenegi) {
  const belgeler = await bul({ koleksiyon: 'madrasas', secenek, select: MEDRESE_SELECT, sort: 'order', depth: 1 })
  return belgeler.map((d) => toPublicMedrese(d, secenek.dil)).filter((m): m is NonNullable<typeof m> => m !== null)
}

export async function medrese(slug: string, secenek: OkumaSecenegi) {
  const [belge] = await bul({ koleksiyon: 'madrasas', secenek, where: { slug: { equals: slug } }, select: MEDRESE_SELECT, limit: 1, depth: 1 })
  return belge ? toPublicMedrese(belge, secenek.dil) : null
}

// --- Medrese konumu (YALNIZCA API rotaları) -------------------------------------------------------------------------------------
//
// !!! YALNIZCA `src/app/api/` rotaları kullanır (`/api/harita/<kısa-ad>`, `/api/en-yakin`). Konum sayfaya, RSC verisine, istemci props'una,
// !!! DTO'ya ve herkese açık API yanıt gövdesine GİRMEZ; `tests/unit/kaynak-taramasi.test.ts` başka yerden içe aktarmayı yasaklar.
// Her ikisi de `publishedWhere()` + `depth: 0` + açık `select` kullanır; taslak okumaz (`taslak` parametresi yoktur).

export type MedreseKonumu = { slug: string; name: string; lat: number; lng: number }

export type MedreseKonumSonucu = ({ tur: 'bulundu' } & MedreseKonumu) | { tur: 'yonlendir'; slug: string } | null

// Sayı değilse, sonlu değilse veya enlem/boylam aralığı dışındaysa konumsuz sayılır.
function konumOku(konum: unknown): { lat: number; lng: number } | null {
  if (typeof konum !== 'object' || konum === null) return null
  const { lat, lng } = konum as { lat?: unknown; lng?: unknown }
  if (typeof lat !== 'number' || typeof lng !== 'number') return null
  if (!Number.isFinite(lat) || !Number.isFinite(lng) || Math.abs(lat) > 90 || Math.abs(lng) > 180) return null
  return { lat, lng }
}

// Medrese adı (Türkçe, ana dil): `name` yerelleştirilmiş okunur (`locale: 'all'`).
function turkceAd(ad: unknown, yedek: string): string {
  const deger = typeof ad === 'object' && ad !== null ? (ad as { tr?: unknown }).tr : ad
  return typeof deger === 'string' && deger.trim() !== '' ? deger : yedek
}

// Yayımlanmış ve konumlu medrese; eski bir kısa ad ise güncel kısa ada yönlendirme. Yok, taslak veya konumsuz → null.
export async function medreseKonumu(slug: string): Promise<MedreseKonumSonucu> {
  const secenek: OkumaSecenegi = { dil: 'tr' }
  const [guncel] = await bul({ koleksiyon: 'madrasas', secenek, where: { slug: { equals: slug } }, select: { slug: true, name: true, location: true }, limit: 1 })
  if (guncel) {
    const konum = konumOku(guncel.location)
    return konum ? { tur: 'bulundu', slug, name: turkceAd(guncel.name, slug), ...konum } : null
  }
  const [eski] = await bul({ koleksiyon: 'madrasas', secenek, where: { 'previousSlugs.slug': { equals: slug } }, select: { slug: true, location: true }, limit: 1 })
  return eski && typeof eski.slug === 'string' && konumOku(eski.location) ? { tur: 'yonlendir', slug: eski.slug } : null
}

// "Bana en yakın": yayımlanmış ve geçerli konumlu bütün medreseler.
export async function konumluMedreseler(): Promise<MedreseKonumu[]> {
  const belgeler = await bul({ koleksiyon: 'madrasas', secenek: { dil: 'tr' }, select: { slug: true, name: true, location: true } })
  return belgeler.flatMap((d) => {
    const konum = konumOku(d.location)
    return konum && typeof d.slug === 'string' ? [{ slug: d.slug, name: turkceAd(d.name, d.slug), ...konum }] : []
  })
}

// Medrese kimliği → özet (ders, duyuru ve program ilişkileri için). Yayında olmayan medrese haritada yoktur: ilişki boş görünür.
async function medreseOzetleri(secenek: OkumaSecenegi): Promise<Map<string | number, PublicMedreseOzeti>> {
  const belgeler = await bul({
    koleksiyon: 'madrasas',
    secenek,
    // `photos` yalnızca ilk görselin DTO'ya girmesi içindir (ders kartı yedek görseli); konum okunmaz.
    select: { slug: true, name: true, district: true, neighborhood: true, photos: true },
    depth: 1,
  })
  const harita = new Map<string | number, PublicMedreseOzeti>()
  for (const d of belgeler) {
    const ozet = toPublicMedreseOzeti(d, secenek.dil)
    if (ozet) harita.set(d.id as string | number, ozet)
  }
  return harita
}

const kimlik = (d: unknown): string | number | undefined => {
  const k = typeof d === 'object' && d !== null ? (d as { id?: string | number }).id : (d as string | number | undefined)
  return k === null ? undefined : k
}

// --- Dersler ve takvim ---------------------------------------------------------------------------------------------------------

export async function dersler(secenek: OkumaSecenegi) {
  const [belgeler, ozetler] = await Promise.all([
    bul({
      koleksiyon: 'lessons',
      secenek,
      where: { active: { equals: true } },
      select: {
        slug: true,
        previousSlugs: true,
        title: true,
        type: true,
        period: true,
        day: true,
        time: true,
        date: true,
        startDate: true,
        endDate: true,
        timeText: true,
        durationText: true,
        madrasa: true,
        placeText: true,
        book: true,
        teacher: true,
        exceptions: true,
        image: true,
        featuredEvent: true,
      },
      depth: 1,
    }),
    medreseOzetleri(secenek),
  ])
  return belgeler
    .map((d) => toPublicDers(d, secenek.dil, ozetler.get(kimlik(d.madrasa) as string | number) ?? null))
    .filter((d): d is NonNullable<typeof d> => d !== null)
}

// `aralik` (İstanbul günleri, dahil): yalnızca bu aralıktaki notlar (Programlar: bu haftadan 8 hafta). Verilmezse hepsi.
export async function takvimNotlari(secenek: OkumaSecenegi, aralik?: { baslangic: string; bitis: string }) {
  const belgeler = await bul({
    koleksiyon: 'calendar-notes',
    secenek,
    ...(aralik
      ? {
          where: {
            and: [
              { date: { greater_than_equal: istanbulAni(aralik.baslangic, '00:00').toISOString() } },
              { date: { less_than_equal: istanbulAni(aralik.bitis, '23:59').toISOString() } },
            ],
          },
        }
      : {}),
    select: { date: true, title: true, description: true },
    sort: 'date',
  })
  return belgeler.map((d) => toPublicTakvimNotu(d, secenek.dil)).filter((n): n is NonNullable<typeof n> => n !== null)
}

// --- Kayıt programları ve iletişim noktaları -----------------------------------------------------------------------------------

async function programAnahtarlari(secenek: OkumaSecenegi): Promise<Map<string | number, string>> {
  const belgeler = await bul({ koleksiyon: 'registration-programs', secenek, select: { key: true } })
  return new Map(belgeler.map((d) => [d.id as string | number, String(d.key)]))
}

export async function iletisimNoktalari(secenek: OkumaSecenegi) {
  const [belgeler, anahtarlar] = await Promise.all([
    bul({
      koleksiyon: 'contact-points',
      secenek,
      select: { role: true, personName: true, publishConsent: true, programs: true, regions: true, areaText: true, phone: true, whatsapp: true, hours: true, messageTemplate: true, order: true },
      sort: 'order',
    }),
    programAnahtarlari(secenek),
  ])
  return belgeler.map((d) => toPublicIletisim(d, secenek.dil, anahtarlar)).filter((i): i is PublicIletisim => i !== null)
}

export async function programlar(secenek: OkumaSecenegi) {
  const payload = await payloadAl()
  const [belgeler, anahtarlar] = await Promise.all([
    bul({
      koleksiyon: 'registration-programs',
      secenek,
      select: {
        key: true,
        tabLabel: true,
        title: true,
        subtitle: true,
        status: true,
        statusText: true,
        statusTone: true,
        deadline: true,
        stamp: true,
        image: true,
        showHousingItem: true,
        showParentItem: true,
        registrationNote: true,
        defaultContact: true,
        order: true,
      },
      sort: 'order',
      depth: 1,
    }),
    programAnahtarlari(secenek),
  ])
  // Varsayılan iletişim noktası ayrıca okunup DTO'ya çevrilir (depth 1 doldurması yayın onayını bilmez).
  const iletisimler = await bul({
    koleksiyon: 'contact-points',
    secenek,
    select: { role: true, personName: true, publishConsent: true, programs: true, regions: true, areaText: true, phone: true, whatsapp: true, hours: true, messageTemplate: true, order: true },
  })
  const iletisimHaritasi = new Map<string | number, PublicIletisim>()
  for (const i of iletisimler) {
    const dto = toPublicIletisim(i, secenek.dil, anahtarlar)
    if (dto) iletisimHaritasi.set(i.id as string | number, dto)
  }
  void payload
  return belgeler
    .map((d) => toPublicProgram(d, secenek.dil, iletisimHaritasi.get(kimlik(d.defaultContact) as string | number) ?? null))
    .filter((p): p is NonNullable<typeof p> => p !== null)
}

// --- Duyurular -----------------------------------------------------------------------------------------------------------------

const DUYURU_SELECT = {
  slug: true,
  previousSlugs: true,
  title: true,
  category: true,
  publishedAt: true,
  updatedAt: true,
  coverImage: true,
  excerpt: true,
  content: true,
  pinned: true,
  summary: true,
  program: true,
  madrasa: true,
  gallery: true,
  meta: true,
  translationStatus: true,
} as const

async function duyuruDonustur(belgeler: Kayit[], secenek: OkumaSecenegi) {
  const [ozetler, anahtarlar] = await Promise.all([medreseOzetleri(secenek), programAnahtarlari(secenek)])
  return belgeler
    .map((d) =>
      toPublicDuyuru(d, secenek.dil, {
        medrese: ozetler.get(kimlik(d.madrasa) as string | number) ?? null,
        programKey: anahtarlar.get(kimlik(d.program) as string | number) ?? null,
      }),
    )
    .filter((d): d is NonNullable<typeof d> => d !== null)
}

export async function duyurular(secenek: OkumaSecenegi, secimler: { kategori?: string; limit?: number } = {}) {
  const belgeler = await bul({
    koleksiyon: 'announcements',
    secenek,
    ...(secimler.kategori ? { where: { category: { equals: secimler.kategori } } } : {}),
    select: DUYURU_SELECT,
    sort: '-publishedAt',
    ...(secimler.limit ? { limit: secimler.limit } : {}),
    depth: 1,
  })
  return duyuruDonustur(belgeler, secenek)
}

// Duyurular sayfası ve "Diğer duyurular": yalnızca kartın çizdiği alanlar (gövde, özet bilgi kutusu, program ve medrese okunmaz).
const DUYURU_KART_SELECT = { slug: true, title: true, category: true, publishedAt: true, coverImage: true, excerpt: true, pinned: true } as const

function duyuruKartlari(belgeler: Kayit[], secenek: OkumaSecenegi) {
  return belgeler
    .map((d) => toPublicDuyuru(d, secenek.dil, { medrese: null, programKey: null }))
    .filter((d): d is NonNullable<typeof d> => d !== null)
}

// Duyurular sayfası: son `limit` duyuru (docs/04: en fazla 60), yeniden eskiye; süzgeç ve sayfalama istemcide. Sayfalar duyuru listesi bloğu
// kategoriyi sunucuda süzer.
export async function duyuruListesi(secenek: OkumaSecenegi, limit = 60, kategori?: string) {
  const belgeler = await bul({
    koleksiyon: 'announcements',
    secenek,
    ...(kategori ? { where: { category: { equals: kategori } } } : {}),
    select: DUYURU_KART_SELECT,
    sort: '-publishedAt',
    limit,
    depth: 1,
  })
  return duyuruKartlari(belgeler, secenek)
}

// Duyuru ayrıntısındaki "Diğer duyurular": bu duyuru hariç en yeni `adet` duyuru.
export async function digerDuyurular(slug: string, secenek: OkumaSecenegi, adet = 3) {
  const belgeler = await bul({
    koleksiyon: 'announcements',
    secenek,
    where: { slug: { not_equals: slug } },
    select: DUYURU_KART_SELECT,
    sort: '-publishedAt',
    limit: adet,
    depth: 1,
  })
  return duyuruKartlari(belgeler, secenek)
}

// Ana sayfa "Faaliyet akışı": kategorisi faaliyet veya haber olan, kapak görseli bulunan son duyurular (içerik gövdesi okunmaz).
export async function faaliyetAkisi(secenek: OkumaSecenegi, adet = 4) {
  const belgeler = await bul({
    koleksiyon: 'announcements',
    secenek,
    where: { and: [{ category: { in: ['faaliyet', 'haber'] } }, { coverImage: { exists: true } }] },
    select: { slug: true, title: true, category: true, publishedAt: true, coverImage: true, excerpt: true, pinned: true },
    sort: '-publishedAt',
    limit: adet,
    depth: 1,
  })
  return duyuruDonustur(belgeler, secenek)
}

export type DuyuruSonucu =
  | { tur: 'bulundu'; duyuru: NonNullable<Awaited<ReturnType<typeof duyuruDonustur>>[number]> }
  | { tur: 'yonlendir'; slug: string }
  | null

// Duyuru ayrıntısı: kısa ad güncel ise duyuru, eski bir adres ise yeni adrese yönlendirme (308).
export async function duyuru(slug: string, secenek: OkumaSecenegi): Promise<DuyuruSonucu> {
  const [guncel] = await bul({ koleksiyon: 'announcements', secenek, where: { slug: { equals: slug } }, select: DUYURU_SELECT, limit: 1, depth: 1 })
  if (guncel) {
    const [dto] = await duyuruDonustur([guncel], secenek)
    return dto ? { tur: 'bulundu', duyuru: dto } : null
  }
  const [eski] = await bul({ koleksiyon: 'announcements', secenek, where: { 'previousSlugs.slug': { equals: slug } }, select: { slug: true }, limit: 1 })
  return eski && typeof eski.slug === 'string' ? { tur: 'yonlendir', slug: eski.slug } : null
}

// --- Site haritası (YALNIZCA `app/sitemap.ts`) ---------------------------------------------------------------------------------
//
// Yalnızca yayımlanmış kayıtlar (taslak kipi yoktur, çöp kutusu gelmez); açık `select`: kısa ad, güncelleme ve çeviri durumu. Çeviri durumu
// `locale: 'all'` + yedek kapalı okunur (`bul`/`tekil`), aksi hâlde çevrilmemiş dil bitmiş görünürdü. Tekil kayıtlarda `_status` seçilir:
// seçilmezse `tekil` kaydı yayımsız sayıp null verir. Okuma hatası YUTULMAZ: sitemap 500 verir (boş 200 "site boşaldı" demek olurdu).
export async function siteHaritasiVerisi(): Promise<SiteHaritasiVerisi> {
  const secenek: OkumaSecenegi = { dil: 'tr' }
  const kayitSecimi = { slug: true, updatedAt: true, translationStatus: true } as const
  const tekilSecimi = { updatedAt: true, translationStatus: true, _status: true } as const
  const [ayarlar, vakfimiz, risale, duyurular, sayfalar] = await Promise.all([
    tekil('admin-settings', secenek, { ...tekilSecimi, languages: true }),
    tekil('about-page', secenek, tekilSecimi),
    tekil('risale-page', secenek, tekilSecimi),
    bul({ koleksiyon: 'announcements', secenek, select: kayitSecimi }),
    bul({ koleksiyon: 'pages', secenek, select: kayitSecimi }),
  ])
  const kayitlar = (belgeler: Kayit[]) => belgeler.map(toPublicHaritaKaydi).filter((k): k is NonNullable<typeof k> => k !== null)
  return {
    // Site hangi dilleri sunuyorsa harita da onları listeler (`yayindakiDillerOku` ile aynı kural).
    yayindaDiller: toPublicDiller(ayarlar),
    duyurular: kayitlar(duyurular),
    sayfalar: kayitlar(sayfalar),
    vakfimiz: toPublicHaritaTekili(vakfimiz),
    risale: toPublicHaritaTekili(risale),
    yasal: toPublicHaritaTekili(ayarlar),
  }
}

// --- Eserler, sözler, yönetim kurulu -------------------------------------------------------------------------------------------

export async function eserler(secenek: OkumaSecenegi) {
  const belgeler = await bul({
    koleksiyon: 'works',
    secenek,
    select: { name: true, kind: true, placeInCollection: true, description: true, audience: true, audienceIcon: true, coverColor: true, highlight: true, showOnHome: true, order: true },
    sort: 'order',
  })
  return belgeler.map((d) => toPublicEser(d, secenek.dil)).filter((e): e is NonNullable<typeof e> => e !== null)
}

// --- Site içi arama (YALNIZCA `/api/ara`) --------------------------------------------------------------------------------------
//
// `searchText` yerel alandır; süzgeç dili yoldan alır (`searchText.tr`). `locale: 'all'` ile dil belirtmeden aranırsa herhangi bir dilin
// metni eşleşirdi. Türkçe dışı dilde hem o dilin hem Türkçe metin aranır: kısmi çevirilerde (örn. kitap adı) alan Türkçeye düşer.
// Taslak kipi yoktur; çöp kutusu ve pasif ders gelmez. Her tür için en çok 5 kayıt, açık `select` (medrese `location` okunmaz).
const ARAMA_TURU_SINIRI = 5

function aramaKosulu(q: string, dil: Dil): Where {
  return dil === 'tr'
    ? { 'searchText.tr': { like: q } }
    : { or: [{ [`searchText.${dil}`]: { like: q } }, { 'searchText.tr': { like: q } }] }
}

// `q` `aramaMetni()`'nden geçmiş olmalı (çağıran: `/api/ara`).
export async function aramaYap(q: string, dil: Dil): Promise<PublicAramaSonucu[]> {
  const secenek: OkumaSecenegi = { dil }
  const where = aramaKosulu(q, dil)
  const oku = (koleksiyon: string, select: Record<string, unknown>, sort: string, ek?: Where) =>
    bul({ koleksiyon, secenek, where: ek ? { and: [where, ek] } : where, select, sort, limit: ARAMA_TURU_SINIRI })
  const [duyurular, dersler, medreseler, eserler, sayfalar] = await Promise.all([
    oku('announcements', { slug: true, title: true, excerpt: true, publishedAt: true }, '-publishedAt'),
    oku('lessons', { slug: true, title: true, book: true }, 'slug', { active: { equals: true } }),
    oku('madrasas', { slug: true, name: true, district: true, neighborhood: true, order: true }, 'order'),
    oku('works', { name: true, placeInCollection: true, order: true }, 'order'),
    oku('pages', { slug: true, title: true }, 'slug'),
  ])
  const donustur = (tur: AramaTuru, belgeler: Kayit[]) =>
    belgeler.map((d) => toPublicAramaSonucu(tur, d, dil)).filter((s): s is PublicAramaSonucu => s !== null)
  return [
    ...donustur('duyuru', duyurular),
    ...donustur('ders', dersler),
    ...donustur('medrese', medreseler),
    ...donustur('eser', eserler),
    ...donustur('sayfa', sayfalar),
  ]
}

export async function gununSozleri(secenek: OkumaSecenegi) {
  const belgeler = await bul({
    koleksiyon: 'daily-quotes',
    secenek,
    select: { kind: true, arabicText: true, text: true, source: true, translationSource: true, date: true, showInHero: true },
    sort: '-createdAt',
  })
  return belgeler.map((d) => toPublicSoz(d, secenek.dil)).filter((s): s is NonNullable<typeof s> => s !== null)
}

export async function yonetimKurulu(secenek: OkumaSecenegi) {
  const belgeler = await bul({ koleksiyon: 'board-members', secenek, select: { name: true, role: true, photo: true, order: true }, sort: 'order', depth: 1 })
  return belgeler.map((d) => toPublicUye(d, secenek.dil)).filter((u): u is NonNullable<typeof u> => u !== null)
}

// --- Sayfalar ------------------------------------------------------------------------------------------------------------------

const SAYFA_SELECT = { slug: true, previousSlugs: true, title: true, layout: true, meta: true, translationStatus: true } as const

export type SayfaSonucu = { tur: 'bulundu'; sayfa: NonNullable<ReturnType<typeof toPublicSayfa>> } | { tur: 'yonlendir'; slug: string } | null

export async function sayfa(slug: string, secenek: OkumaSecenegi): Promise<SayfaSonucu> {
  const [guncel] = await bul({ koleksiyon: 'pages', secenek, where: { slug: { equals: slug } }, select: SAYFA_SELECT, limit: 1, depth: 1 })
  if (guncel) {
    const dto = toPublicSayfa(guncel, secenek.dil)
    return dto ? { tur: 'bulundu', sayfa: dto } : null
  }
  const [eski] = await bul({ koleksiyon: 'pages', secenek, where: { 'previousSlugs.slug': { equals: slug } }, select: { slug: true }, limit: 1 })
  return eski && typeof eski.slug === 'string' ? { tur: 'yonlendir', slug: eski.slug } : null
}

// --- Tekil kayıtlar ------------------------------------------------------------------------------------------------------------

export async function siteAyarlari(secenek: OkumaSecenegi) {
  const belge = await tekil('site-settings', secenek)
  const merkezKimligi = kimlik(belge?.headquarters)
  let merkez: Kayit | null = null
  if (merkezKimligi !== undefined) {
    // Merkez medresenin konumu `hasLocation` için okunur, DTO'da yer almaz; yayında olmayan medrese gösterilmez.
    const [m] = await bul({
      koleksiyon: 'madrasas',
      secenek,
      where: { id: { equals: merkezKimligi } },
      select: { slug: true, name: true, district: true, neighborhood: true, location: true },
      limit: 1,
    })
    merkez = m ?? null
  }
  return toPublicAyarlar(belge ?? {}, secenek.dil, merkez)
}

export async function yayindakiDillerOku(): Promise<Dil[]> {
  try {
    const belge = await tekil('admin-settings', { dil: 'tr' }, { languages: true, _status: true })
    return toPublicDiller(belge)
  } catch (hata) {
    // Veritabanı okunamazsa site açılsın: beş dil açık sayılır.
    console.error('[queries] yayındaki diller okunamadı', hata instanceof Error ? hata.message : '')
    return toPublicDiller(null)
  }
}

export async function yasalMetinler(secenek: OkumaSecenegi) {
  const belge = await tekil('admin-settings', secenek)
  return toPublicYasal(belge, secenek.dil)
}

export async function gorunum(secenek: OkumaSecenegi) {
  const [belge, sayfaBasliklari] = await Promise.all([tekil('appearance', secenek), sayfaBasliklariOku(secenek)])
  // Alt bilgi bağlantı yazısı dil yedeği KAPALI okunur (docs/06): Türkçe özel yazı Arapça sayfaya düşmez.
  return toPublicGorunum(belge, secenek.dil, { sayfaBasliklari })
}

async function sayfaBasliklariOku(secenek: OkumaSecenegi): Promise<Map<string, Yerel<string>>> {
  const belgeler = await bul({ koleksiyon: 'pages', secenek, select: { slug: true, previousSlugs: true, title: true } })
  const harita = new Map<string, Yerel<string>>()
  for (const d of belgeler) {
    const baslik = yerelCoz<string>(d.title, secenek.dil)
    if (!baslik || typeof d.slug !== 'string') continue
    harita.set(d.slug, baslik)
    // Kısa adı değişen sayfaya eski adresle bağlı alt bilgi satırı da başlığını korur (adres 308 ile yeni adrese gider).
    const eskiler = Array.isArray(d.previousSlugs) ? (d.previousSlugs as { slug?: unknown }[]) : []
    for (const eski of eskiler) {
      if (typeof eski.slug === 'string' && eski.slug !== '' && !harita.has(eski.slug)) harita.set(eski.slug, baslik)
    }
  }
  return harita
}

export async function vakfimizSayfasi(secenek: OkumaSecenegi) {
  return toPublicVakfimiz(await tekil('about-page', secenek), secenek.dil)
}

export async function risaleSayfasi(secenek: OkumaSecenegi) {
  return toPublicRisale(await tekil('risale-page', secenek), secenek.dil)
}

// --- Arayüz metinleri ----------------------------------------------------------------------------------------------------------

// Panelden DEĞİŞTİRİLEN arayüz metinleri (`ui-texts`), dil başına düz anahtar → metin. Okurken dil yedeği KAPALIDIR: İngilizce değişiklik
// yoksa İngilizce öntanımlı metin kullanılır, Türkçe değişiklik değil (birleştirme sırası `lib/mesajlar.ts`).
export async function arayuzDegisiklikleri(diller: readonly Dil[], secenek: { taslak: boolean }): Promise<Partial<Record<Dil, MesajAgaci>>> {
  const belgeler = await bul({
    koleksiyon: 'ui-texts',
    secenek: { dil: 'tr', taslak: secenek.taslak },
    select: { key: true, value: true },
  })
  const sonuc: Partial<Record<Dil, MesajAgaci>> = {}
  for (const dil of diller) {
    const agac: MesajAgaci = {}
    for (const d of belgeler) {
      const anahtar = typeof d.key === 'string' ? d.key : null
      const harita = d.value
      const deger = harita && typeof harita === 'object' ? (harita as Kayit)[dil] : undefined
      if (!anahtar || typeof deger !== 'string' || deger.trim() === '') continue
      anahtariYaz(agac, anahtar.split('.'), deger)
    }
    sonuc[dil] = agac
  }
  return sonuc
}

function anahtariYaz(agac: MesajAgaci, yol: string[], deger: string): void {
  let hedef = agac
  yol.forEach((parca, i) => {
    if (i === yol.length - 1) {
      hedef[parca] = deger
      return
    }
    const sonraki = hedef[parca]
    const yeni: MesajAgaci = typeof sonraki === 'object' && sonraki !== null ? sonraki : {}
    hedef[parca] = yeni
    hedef = yeni
  })
}

// --- Namaz vakitleri -----------------------------------------------------------------------------------------------------------

// `prayer-times` taslaksızdır (yalnızca işler yazar); bu yüzden `bul()` ve `publishedWhere()` kullanılmaz. Yalnızca verilen yer ve günler,
// açık `select` ile okunur (kayıt kimliği dışarı çıkmaz). `gunler` İstanbul günleridir (`YYYY-MM-DD`).
export async function namazVakitleri(yer: string, gunler: readonly string[]): Promise<PublicVakitGunu[]> {
  if (gunler.length === 0) return []
  const payload = await payloadAl()
  const sonuc = await payload.find({
    collection: 'prayer-times',
    where: { and: [{ place: { equals: yer } }, { date: { in: [...gunler] } }] },
    depth: 0,
    pagination: false,
    sort: 'date',
    select: { place: true, date: true, source: true, imsak: true, gunes: true, ogle: true, ikindi: true, aksam: true, yatsi: true },
    overrideAccess: true,
  })
  return (sonuc.docs as unknown as Kayit[]).map(toPublicVakit).filter((v): v is PublicVakitGunu => v !== null)
}

// --- Logo dosyası ------------------------------------------------------------------------------------------------------------

// `/simge/logo` rotası için: yayındaki Görünüm ve düzen'in logosu (dosya adı, tür, sürüm). Yüklenmemişse null (rota paket amblemini verir).
// `taslak`: yalnızca rota, taslak kipi ve panel oturumu birlikte varken `true` geçer (canlı önizlemede taslak logo görünsün; `lib/taslak.ts`).
export async function logoDosyasi(taslak = false): Promise<PublicLogoDosyasi | null> {
  return toPublicLogoDosyasi(await tekil('appearance', { dil: 'tr', taslak }, { logo: true, _status: true }))
}

// `/simge/<boyut>.png` rotası ve manifest için: yayındaki Görünüm ve düzen'in uygulama simgesi. Yüklenmemişse null (paket simgesi kullanılır).
export async function uygulamaSimgesiDosyasi(taslak = false): Promise<PublicLogoDosyasi | null> {
  return toPublicLogoDosyasi(await tekil('appearance', { dil: 'tr', taslak }, { appIcon: true, _status: true }), 'appIcon')
}

// Yerel disk kipinde (R2 yokken) medya dosyalarının klasörü; Payload yapılandırmasından okunur, yol koda yazılmaz.
export async function medyaYerelKlasoru(): Promise<string | null> {
  const payload = await payloadAl()
  const yukleme = payload.collections.media.config.upload
  return typeof yukleme === 'object' && typeof yukleme.staticDir === 'string' ? path.resolve(process.cwd(), yukleme.staticDir) : null
}
