// Site durumu verisinin yüklenmesi (yalnızca sunucu): Local API ile yayındaki kayıtları, işleri, çöp ve taslak sayılarını okur ve `SiteVerisi` kurar. Kontroller saf işlevlerdir (`kontroller/`);
// Payload'a dokunan her şey burada. Yayındaki hâl okunur (`_status: 'published'`, çöp dışı); yerelleştirilmiş alanlar `locale: 'all'` + `fallbackLocale: false` biçimindedir.
//
// KONUM: medrese koordinatı hiçbir yerde saklanmaz. Okunur okunmaz yalnızca "konum var mı" bilgisine çevrilir ve kayıttan silinir; bulgularda, günlükte ve istemci yanıtında yer almaz.
import { createLocalReq } from 'payload'
import type { CollectionSlug, GlobalSlug, Payload } from 'payload'
import durumDosyasi from '@/messages/durum.json'
import { sunucuCozucusu } from '@/hooks/denetim-sunucu'
import type { GezginAlan } from '../denetim/alan-gezgini'
import { denetle } from '../denetim/motor'
import type { Cozucu } from '../denetim/tipler'
import { ARAYUZ_ANAHTARLARI } from '../arayuz-anahtarlari'
import { appEnv } from '../config'
import { varsayilanMetin } from '../arayuz-varsayilanlari'
import { DILLER } from '../dil-kodlari'
import { VAKIT_YERLERI } from '../ilceler'
import { sistemDurumuOku } from '../sistem-durumu'
import { gunEkle, istanbulGunu } from '../tarih'
import type { Belge, BekleyenTaslak, DenetimOzeti, IsHatasi, MotorBulgusu, SiteVerisi, ZamanliIs } from './tipler'
import { zamanliIsCozuldu, type KayitBilgisi } from './is-durumu'
import { TEKIL_ADLARI, kayitAdi, metin, nesne } from './yardimci'

type Kimlik = string | number

const GUN_MS = 24 * 60 * 60 * 1000
const BEKLEYEN_TASLAK_GUN = 7

const KOLEKSIYONLAR = {
  duyurular: 'announcements',
  dersler: 'lessons',
  takvimNotlari: 'calendar-notes',
  sayfalar: 'pages',
  sozler: 'daily-quotes',
  eserler: 'works',
  medreseler: 'madrasas',
  programlar: 'registration-programs',
  noktalar: 'contact-points',
  kurul: 'board-members',
} as const

const COP_ETIKETLERI: [string, string][] = [
  ['announcements', 'Duyurular'],
  ['lessons', 'Dersler'],
  ['calendar-notes', 'Takvim notları'],
  ['pages', 'Sayfalar'],
  ['daily-quotes', 'Günün sözleri'],
  ['works', 'Eser tanıtımları'],
  ['madrasas', 'Medreseler'],
  ['registration-programs', 'Kayıt programları'],
  ['contact-points', 'İletişim noktaları'],
  ['board-members', 'Yönetim kurulu'],
  ['media', 'Medya'],
  ['ui-texts', 'Arayüz metinleri'],
]

const TEKILLER: GlobalSlug[] = ['site-settings', 'appearance', 'admin-settings', 'about-page', 'risale-page']

const okuyucu = async <T>(is: () => Promise<T>, yedek: T, ad: string): Promise<T> => {
  try {
    return await is()
  } catch (hata) {
    console.error(`[site-durumu] ${ad} okunamadı`, hata instanceof Error ? hata.message : '')
    return yedek
  }
}

async function yayindakiler(payload: Payload, koleksiyon: CollectionSlug): Promise<Belge[]> {
  const sonuc = await payload.find({
    collection: koleksiyon,
    where: { _status: { equals: 'published' } },
    depth: 0,
    locale: 'all',
    fallbackLocale: false,
    pagination: false,
    overrideAccess: true,
  })
  return sonuc.docs as unknown as Belge[]
}

async function yayindakiTekil(payload: Payload, slug: GlobalSlug, locale: 'all' | 'tr' = 'all'): Promise<Belge | null> {
  const belge = (await payload.findGlobal({ slug, draft: false, depth: 0, locale, fallbackLocale: locale === 'all' ? false : undefined, overrideAccess: true })) as unknown as Belge | null
  return belge && belge._status === 'published' ? belge : null
}

// Medya: yalnızca denetimlerin kullandığı alanlar (boyutlar, dosya yolları taşınmaz).
async function medyaOku(payload: Payload): Promise<Belge[]> {
  const sonuc = await payload.find({ collection: 'media', depth: 0, locale: 'all', fallbackLocale: false, pagination: false, overrideAccess: true })
  return (sonuc.docs as unknown as Belge[]).map((m) => ({
    id: m.id,
    filename: m.filename,
    alt: m.alt,
    decorative: m.decorative,
    packageDefault: m.packageDefault,
    width: m.width,
    height: m.height,
    luminance: m.luminance,
  }))
}

// İşin hedef kaydı: adı ile yayın durumu ve son güncelleme zamanı. Kayıt silinmişse yalnızca kimlikle gösterilir.
async function kayitBilgisi(payload: Payload, koleksiyon: string | null, global: string | null, id: Kimlik | null): Promise<KayitBilgisi> {
  try {
    if (global) {
      const g = (await payload.findGlobal({ slug: global as GlobalSlug, draft: false, depth: 0, overrideAccess: true })) as unknown as Belge
      return { ad: TEKIL_ADLARI[global] ?? global, durum: metin(g._status) ?? null, guncellendi: metin(g.updatedAt) ?? null }
    }
    if (koleksiyon && id !== null) {
      const k = (await payload.findByID({ collection: koleksiyon as CollectionSlug, id, draft: false, depth: 0, trash: true, overrideAccess: true })) as unknown as Belge
      return { ad: kayitAdi(k), durum: metin(k._status) ?? null, guncellendi: metin(k.updatedAt) ?? null }
    }
  } catch {
    // Kayıt silinmiş olabilir; kimlikle gösterilir.
  }
  return { ad: koleksiyon && id !== null ? `${koleksiyon} #${String(id)}` : 'Bilinmeyen kayıt', durum: null, guncellendi: null }
}

type IsGirdisi = { type?: unknown; doc?: { relationTo?: unknown; value?: unknown }; global?: unknown }

function isKaydi(girdi: unknown): { tur: 'publish' | 'unpublish' | null; koleksiyon: string | null; global: string | null; id: Kimlik | null } {
  const g = nesne(girdi) as IsGirdisi
  const deger = nesne(g.doc).value
  const id = typeof deger === 'string' || typeof deger === 'number' ? deger : null
  return {
    tur: g.type === 'publish' || g.type === 'unpublish' ? g.type : null,
    koleksiyon: typeof nesne(g.doc).relationTo === 'string' ? (nesne(g.doc).relationTo as string) : null,
    global: typeof g.global === 'string' ? g.global : null,
    id,
  }
}

function hataMetni(hata: unknown): string | null {
  const m = typeof hata === 'string' ? hata : metin(nesne(hata).message)
  return m ? m.slice(0, 200) : null
}

async function isleriOku(payload: Payload, simdi: Date): Promise<{ isHatalari: IsHatasi[]; zamanliIsler: ZamanliIs[] }> {
  const hatali = await okuyucu(
    () => payload.find({ collection: 'payload-jobs', where: { hasError: { equals: true } }, depth: 0, limit: 50, sort: '-updatedAt', overrideAccess: true }),
    null,
    'hatalı işler',
  )
  const bekleyen = await okuyucu(
    () =>
      payload.find({
        collection: 'payload-jobs',
        where: { and: [{ taskSlug: { equals: 'schedulePublish' } }, { waitUntil: { greater_than: simdi.toISOString() } }, { hasError: { not_equals: true } }] },
        depth: 0,
        limit: 50,
        sort: 'waitUntil',
        overrideAccess: true,
      }),
    null,
    'zamanlanmış işler',
  )
  const isHatalari: IsHatasi[] = []
  for (const j of (hatali?.docs ?? []) as unknown as Belge[]) {
    const k = isKaydi(j.input)
    const bilgi = await kayitBilgisi(payload, k.koleksiyon, k.global, k.id)
    const zaman = metin(j.waitUntil) ?? metin(j.updatedAt) ?? null
    if (j.taskSlug === 'schedulePublish' && zamanliIsCozuldu(k.tur, bilgi, zaman)) continue
    isHatalari.push({
      id: j.id as Kimlik,
      taskSlug: String(j.taskSlug ?? ''),
      tur: k.tur,
      koleksiyon: k.koleksiyon,
      global: k.global,
      kayitKimligi: k.id,
      ad: bilgi.ad,
      hata: hataMetni(j.error),
      zaman,
    })
  }
  const zamanliIsler: ZamanliIs[] = []
  for (const j of (bekleyen?.docs ?? []) as unknown as Belge[]) {
    const k = isKaydi(j.input)
    if (!k.tur) continue
    zamanliIsler.push({ tur: k.tur, koleksiyon: k.koleksiyon, global: k.global, kayitKimligi: k.id, ad: (await kayitBilgisi(payload, k.koleksiyon, k.global, k.id)).ad, zaman: metin(j.waitUntil) ?? null })
  }
  return { isHatalari, zamanliIsler }
}

async function bekleyenTaslaklar(payload: Payload, simdi: Date): Promise<BekleyenTaslak[]> {
  const sinir = new Date(simdi.getTime() - BEKLEYEN_TASLAK_GUN * GUN_MS).toISOString()
  const where = { and: [{ latest: { equals: true } }, { 'version._status': { equals: 'draft' } }, { 'version.updatedAt': { less_than: sinir } }] }
  const sonuc: BekleyenTaslak[] = []
  for (const slug of Object.values(KOLEKSIYONLAR)) {
    const r = await okuyucu(() => payload.findVersions({ collection: slug, where: where as never, depth: 0, limit: 30, overrideAccess: true }), null, `${slug} taslakları`)
    for (const s of (r?.docs ?? []) as unknown as Belge[]) {
      const surum = nesne(s.version)
      if (surum.deletedAt) continue
      sonuc.push({ koleksiyon: slug, global: null, id: (s.parent as Kimlik) ?? null, baslik: kayitAdi({ ...surum, id: s.parent }), guncellendi: String(surum.updatedAt ?? '') })
    }
  }
  for (const slug of TEKILLER) {
    const r = await okuyucu(() => payload.findGlobalVersions({ slug, where: where as never, depth: 0, limit: 1, overrideAccess: true }), null, `${slug} taslakları`)
    if ((r?.docs ?? []).length > 0) sonuc.push({ koleksiyon: null, global: slug, id: null, baslik: TEKIL_ADLARI[slug] ?? slug, guncellendi: String(nesne((r!.docs[0] as unknown as Belge).version).updatedAt ?? '') })
  }
  return sonuc
}

// Kural motoru: yayındaki her kaydın iç adresleri, zengin metin bağlantıları ve görsel ölçüleri. Yayındaki kayıt kendi yayındaki hâliyle karşılaştırılır (hiçbiri "değişmiş" sayılmaz).
const MOTOR_KODLARI = /^(adres-|baglanti-yayinda-degil|gorsel-)/

async function motorBulgulari(payload: Payload, simdi: Date): Promise<MotorBulgusu[]> {
  const req = await createLocalReq({}, payload)
  const temel = sunucuCozucusu(req)
  // Aynı medya ve adres kümeleri her kayıtta yeniden okunmasın.
  const medyaOnbellegi = new Map<string, ReturnType<NonNullable<Cozucu['medya']>>>()
  const kumeler = temel.adresKumeleri?.()
  const cozucu: Cozucu = {
    ...temel,
    // Paket görselleri (yer tutucular) panel denetiminde ölçü kuralından muaftır; Site durumu onları da değerlendirir ("yalnızca uyarı", docs/12 → "Görsel kuralları"):
    // yayındaki kayıt kendi yayındaki hâliyle karşılaştırıldığından engel zaten uyarıya iner.
    medya: (id) => {
      const anahtar = String(id)
      if (!medyaOnbellegi.has(anahtar)) medyaOnbellegi.set(anahtar, temel.medya!(id).then((m) => (m ? { ...m, paket: false } : m)))
      return medyaOnbellegi.get(anahtar)!
    },
    adresKumeleri: () => kumeler ?? Promise.resolve({}),
  }
  const sonuc: MotorBulgusu[] = []
  const calistir = async (kayit: string, belge: Belge, alanlar: GezginAlan[]) => {
    const bulgular = await okuyucu(
      () => denetle({ alanlar, veri: belge, baglam: { dil: 'tr', simdi: simdi.toISOString(), yayindaki: belge, cozucu } }),
      [],
      `${kayit} denetimi`,
    )
    for (const b of bulgular) {
      if (!MOTOR_KODLARI.test(b.kod)) continue
      sonuc.push({ koleksiyon: kayit, id: belge.id as Kimlik, baslik: TEKIL_ADLARI[kayit] ?? kayitAdi(belge), kod: b.kod, seviye: b.seviye, mesaj: b.mesaj, ...(b.alan ? { alan: b.alan } : {}) })
    }
  }
  for (const slug of Object.values(KOLEKSIYONLAR)) {
    const ayar = payload.config.collections.find((c) => c.slug === slug)
    if (!ayar) continue
    const docs = (
      await payload.find({ collection: slug, where: { _status: { equals: 'published' } }, depth: 0, locale: 'tr', pagination: false, overrideAccess: true })
    ).docs as unknown as Belge[]
    for (const d of docs) {
      // Koordinat motora girmez (konum alanında adres/görsel kuralı yok); yine de bellekte tutulmaz.
      if (slug === 'madrasas') delete d.location
      await calistir(slug, d, ayar.fields as unknown as GezginAlan[])
    }
  }
  for (const slug of TEKILLER) {
    const ayar = payload.config.globals.find((g) => g.slug === slug)
    const belge = await yayindakiTekil(payload, slug, 'tr')
    if (ayar && belge) await calistir(slug, { ...belge, id: slug }, ayar.fields as unknown as GezginAlan[])
  }
  return sonuc
}

export async function siteVerisiTopla(payload: Payload, simdi: Date): Promise<SiteVerisi> {
  const [yasal, siteAyarlari, gorunum, vakfimiz, risale] = await Promise.all([
    okuyucu(() => yayindakiTekil(payload, 'admin-settings'), null, 'diller ve yasal metinler'),
    okuyucu(() => yayindakiTekil(payload, 'site-settings'), null, 'site ayarları'),
    okuyucu(() => yayindakiTekil(payload, 'appearance'), null, 'görünüm ve düzen'),
    okuyucu(() => yayindakiTekil(payload, 'about-page'), null, 'Vakfımız sayfası'),
    okuyucu(() => yayindakiTekil(payload, 'risale-page'), null, 'Risale-i Nur sayfası'),
  ])
  const diller = nesne(yasal?.languages)
  const yayindakiDiller = DILLER.filter((d) => d === 'tr' || diller[d] === true)

  const icerik: Record<keyof typeof KOLEKSIYONLAR, Belge[]> = {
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
  }
  await Promise.all(
    (Object.keys(KOLEKSIYONLAR) as (keyof typeof KOLEKSIYONLAR)[]).map(async (anahtar) => {
      icerik[anahtar] = await okuyucu(() => yayindakiler(payload, KOLEKSIYONLAR[anahtar]), [], KOLEKSIYONLAR[anahtar])
    }),
  )

  // Konum: yalnızca "var mı" bilgisi; koordinat değeri kayıttan hemen çıkarılır.
  const konumGirilmis: Record<string, boolean> = {}
  for (const m of icerik.medreseler) {
    const konum = nesne(m.location)
    konumGirilmis[String(m.id)] = typeof konum.lat === 'number' && typeof konum.lng === 'number'
    delete m.location
  }

  const [medya, arayuz, sistem, sonDenetimYanit, isler, taslaklar, motor, degisiklikler] = await Promise.all([
    okuyucu(() => medyaOku(payload), [], 'medya'),
    okuyucu(
      async () => (await payload.find({ collection: 'ui-texts', trash: true, depth: 0, locale: 'all', fallbackLocale: false, pagination: false, overrideAccess: true })).docs as unknown as Belge[],
      [],
      'arayüz metinleri',
    ),
    sistemDurumuOku(payload),
    okuyucu(() => payload.find({ collection: 'site-checks', sort: '-startedAt', limit: 1, depth: 0, overrideAccess: true }), null, 'denetim sonuçları'),
    isleriOku(payload, simdi),
    okuyucu(() => bekleyenTaslaklar(payload, simdi), [], 'bekleyen taslaklar'),
    okuyucu(() => motorBulgulari(payload, simdi), [], 'bağlantı ve görsel denetimi'),
    okuyucu(async () => (await payload.find({ collection: 'audit-logs', sort: '-createdAt', limit: 10, depth: 0, overrideAccess: true })).docs as unknown as Belge[], [], 'değişiklik günlüğü'),
  ])

  const son = (sonDenetimYanit?.docs?.[0] as unknown as Belge | undefined) ?? null
  const sonDenetim: DenetimOzeti | null = son
    ? {
        id: son.id as Kimlik,
        baslangic: metin(son.startedAt) ?? null,
        bitis: metin(son.finishedAt) ?? null,
        sonuc: son.result === 'error' || son.result === 'warning' ? son.result : 'clean',
        bulgular: ((son.findings as Belge[] | undefined) ?? []).map((b) => ({
          check: String(b.check ?? ''),
          level: String(b.level ?? 'info'),
          message: String(b.message ?? ''),
          url: metin(b.url) ?? null,
          fix: metin(b.fix) ?? null,
          adminUrl: metin(b.adminUrl) ?? null,
        })),
      }
    : null

  const copSayilari = await Promise.all(
    COP_ETIKETLERI.map(async ([koleksiyon, etiket]) => {
      const r = await okuyucu(() => payload.count({ collection: koleksiyon as CollectionSlug, trash: true, where: { deletedAt: { exists: true } }, overrideAccess: true }), { totalDocs: 0 }, `${koleksiyon} çöp kutusu`)
      return { koleksiyon, etiket, adet: r.totalDocs }
    }),
  )

  const bugun = istanbulGunu(simdi)
  const yarin = gunEkle(bugun, 1)
  const vakitYanit = await okuyucu(
    () =>
      payload.find({
        collection: 'prayer-times',
        where: { date: { in: [bugun, yarin] } },
        depth: 0,
        pagination: false,
        select: { place: true, date: true, source: true } as never,
        overrideAccess: true,
      }),
    null,
    'namaz vakitleri',
  )
  const vakitler = (vakitYanit?.docs ?? []) as unknown as { place: string; date: string; source: string }[]
  const yarinVar = new Set(vakitler.filter((v) => v.date === yarin).map((v) => v.place))

  return {
    simdi: simdi.toISOString(),
    yayindakiDiller,
    ...icerik,
    medya,
    konumGirilmis,
    siteAyarlari,
    gorunum,
    yasal,
    vakfimiz,
    risale,
    arayuz,
    arayuzAnahtarlari: ARAYUZ_ANAHTARLARI,
    varsayilanMetin,
    dilKontrolu: durumDosyasi as Record<string, { durum: string }>,
    sistem,
    sonDenetim,
    isHatalari: isler.isHatalari,
    zamanliIsler: isler.zamanliIsler,
    copSayilari,
    bekleyenTaslaklar: taslaklar,
    vakitler: {
      // Namaz vakti verisi hiç yoksa (veritabanı henüz doldurulmamış) 12 yerin tamamı eksik sayılır.
      eksikYerler: VAKIT_YERLERI.filter((y) => !yarinVar.has(y)),
      yedekKaynak: vakitler.some((v) => v.date === bugun && v.source === 'aladhan'),
      // Geliştirme ortamında seed yalnızca Merkez'in örnek vakitlerini yükler; eksik yerler orada uyarıdır, yayın ortamlarında hatadır.
      ornekVeri: appEnv() === 'development',
    },
    motorBulgulari: motor,
    sonDegisiklikler: degisiklikler,
  }
}

