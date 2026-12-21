// Başlangıç verisi yükleyici (seed/README.md). `pnpm seed` ve bütünleşik testler AYNI işlevi çağırır.
// Kurallar: tekrar çalıştırılabilir (kayıtlar `slug` / `key` / `seedKey` / dosya adıyla bulunup güncellenir, yinelenmez); yerel alanlar önce
// `tr`, sonra diğer diller ayrı `locale` ile yazılır; `…Markdown` alanları Lexical'e çevrilir; taslaklı kayıtlar yayımlanmış yazılır
// (`sayfalar.json`'daki örnek sayfa taslak kalır); kancalar `{ disableRevalidate, seed }` bağlamıyla çalışır (yenileme ve bildirim yok,
// yayın engelleri atlanır ama sınır dışı değerler raporlanır).
import config from '@payload-config'
import { convertMarkdownToLexical, editorConfigFactory } from '@payloadcms/richtext-lexical'
import { readFile } from 'node:fs/promises'
import path from 'node:path'
import { createLocalReq, getPayload } from 'payload'
import type { CollectionSlug, GlobalSlug, Payload } from 'payload'
import { duzenleyici } from '@/payload/editor'
import { bulanikOnizleme } from '@/lib/gorsel'
import { panelTestKullanicilariniKur } from './panel-test'
import { zorlamaUygula } from './zorlama-yaz'
import {
  anahtarlariCoz,
  derinBirlestir,
  dilineBol,
  idleriKopyala,
  markdownCevir,
  SEED_DILLERI,
  seedAnahtarlariniAyikla,
  veridekiDiller,
  type Cozumleyiciler,
} from './donusum'

type Kayit = Record<string, unknown>
type Kimlik = string | number

export type SeedSecenekleri = {
  // Koleksiyonları boşaltıp baştan yükler (yalnızca APP_ENV=development). Kullanıcılar korunur.
  reset?: boolean
  // Normal seed + gorsel-test.json katmanı (yalnızca APP_ENV=development).
  gorselTest?: boolean
  // Normal seed'in üstüne sınır değerlerini yazar (dayanıklılık testleri; yalnızca APP_ENV=development; `seed/zorlama.ts`).
  zorlama?: boolean
  // Panel uçtan uca testlerinin rol kullanıcıları (yalnızca _test veritabanı; `seed/panel-test.ts`).
  panelTest?: boolean
  // Konsola yazma.
  sessiz?: boolean
}

export type SeedSonucu = {
  sayilar: Record<string, number>
  // Sınır dışı değer ve küçük görsel raporu (seed engelleri atlar ama raporlar).
  rapor: string[]
}

const KOK = process.cwd()
const SEED_KLASORU = path.join(KOK, 'seed')

async function jsonOku<T = Kayit>(dosya: string): Promise<T> {
  return JSON.parse(await readFile(path.join(SEED_KLASORU, dosya), 'utf8')) as T
}

type Baglam = {
  payload: Payload
  context: Record<string, unknown>
  rapor: string[]
  log: (mesaj: string) => void
  markdown: (md: string) => Promise<unknown>
}

// --- Medya -----------------------------------------------------------------------------------------------------------------

async function medyaYukle(b: Baglam): Promise<Map<string, Kimlik>> {
  const harita = new Map<string, Kimlik>()
  const { kayitlar } = await jsonOku<{ kayitlar: Kayit[] }>('medya.json')
  for (const kayit of kayitlar) {
    const dosyaAdi = String(kayit.dosya)
    const klasor = kayit.klasor === 'logo' ? 'assets/logo' : 'assets/images'
    const alt = (kayit.alt ?? {}) as Record<string, string>
    const veri = {
      alt: alt.tr ?? '',
      decorative: kayit.decorative === true,
      rulesConfirmed: true,
      packageDefault: true,
      seedKey: dosyaAdi,
    }
    const mevcut = (
      await b.payload.find({
        collection: 'media',
        where: { or: [{ seedKey: { equals: dosyaAdi } }, { filename: { equals: dosyaAdi } }] },
        trash: true,
        limit: 1,
        depth: 0,
        overrideAccess: true,
        context: b.context,
      })
    ).docs[0] as { id: Kimlik } | undefined

    let id: Kimlik
    if (mevcut) {
      // Dosya yeniden yüklenmediği için yükleme kancası çalışmaz: bulanık ön izleme (alan korumalı) bağlamla geçirilir ve `korumaKancasi` yazar.
      const onizleme = await bulanikOnizleme(await readFile(path.join(KOK, klasor, dosyaAdi)))
      await b.payload.update({
        collection: 'media',
        id: mevcut.id,
        data: { ...veri, deletedAt: null },
        locale: 'tr',
        context: { ...b.context, ...(onizleme ? { bulanikOnizleme: onizleme } : {}) },
        overrideAccess: true,
      })
      id = mevcut.id
    } else {
      const yeni = await b.payload.create({
        collection: 'media',
        data: veri,
        filePath: path.join(KOK, klasor, dosyaAdi),
        locale: 'tr',
        context: b.context,
        overrideAccess: true,
      })
      id = yeni.id
    }
    for (const [dil, metin] of Object.entries(alt)) {
      if (dil === 'tr') continue
      await b.payload.update({ collection: 'media', id, data: { alt: metin }, locale: dil as never, context: b.context, overrideAccess: true })
    }
    harita.set(dosyaAdi, id)
  }
  return harita
}

// --- Koleksiyonlar ---------------------------------------------------------------------------------------------------------

function cozumleyiciler(haritalar: {
  medya: Map<string, Kimlik>
  medrese: Map<string, Kimlik>
  program: Map<string, Kimlik>
  iletisim: Map<string, Kimlik>
}): Cozumleyiciler {
  const al = (harita: Map<string, Kimlik>, tur: string) => (anahtar: string) => {
    const id = harita.get(anahtar)
    if (id === undefined) throw new Error(`Seed başvurusu çözülemedi: ${tur} "${anahtar}" yüklenmemiş.`)
    return id
  }
  return {
    medya: al(haritalar.medya, 'medya'),
    medrese: al(haritalar.medrese, 'medrese'),
    program: al(haritalar.program, 'kayıt programı'),
    iletisim: al(haritalar.iletisim, 'iletişim noktası'),
  }
}

type YazimAyari = {
  b: Baglam
  koleksiyon: string
  // Kaydı bulmak için doğal anahtar alanı.
  anahtarAlani: 'slug' | 'key' | 'seedKey'
  kayit: Kayit
  c: Cozumleyiciler
  // Bu alanlar ilk geçişte yazılmaz (sonradan güncellenecek: kayıt programlarının `defaultContact` alanı).
  ertele?: string[]
}

async function kayitYaz({ b, koleksiyon, anahtarAlani, kayit, c, ertele = [] }: YazimAyari): Promise<Kimlik> {
  const { payload, context } = b
  const taslakMi = kayit._status === 'draft'
  const temel = seedAnahtarlariniAyikla(kayit)
  delete temel._status
  for (const a of ertele) delete temel[a]
  const veri = (await markdownCevir(anahtarlariCoz(temel, c), b.markdown)) as Kayit

  const anahtar = veri[anahtarAlani]
  if (typeof anahtar !== 'string' || anahtar === '') throw new Error(`Seed kaydında "${anahtarAlani}" yok (${koleksiyon}).`)
  const mevcut = (
    await payload.find({
      collection: koleksiyon as CollectionSlug,
      where: { [anahtarAlani]: { equals: anahtar } } as never,
      trash: true,
      limit: 1,
      depth: 0,
      draft: taslakMi,
      overrideAccess: true,
      context,
    })
  ).docs[0] as { id: Kimlik; deletedAt?: string | null } | undefined

  const durum = { _status: taslakMi ? 'draft' : 'published' }
  const taslakBayragi = taslakMi ? { draft: true } : {}

  let id: Kimlik
  if (mevcut) {
    // Satır kimlikleri korunur: kimliksiz gönderilen dizi/blok satırları yeni satır sayılır ve dil verileri sürüm kaydında bozulur.
    const trVerisi = dilineBol(veri, 'tr') as Kayit
    const onceki = await payload.findByID({ collection: koleksiyon as CollectionSlug, id: mevcut.id, depth: 0, locale: 'tr', draft: taslakMi, trash: true, overrideAccess: true })
    idleriKopyala(trVerisi, onceki)
    await payload.update({
      collection: koleksiyon as CollectionSlug,
      id: mevcut.id,
      data: { ...trVerisi, ...durum, ...(mevcut.deletedAt ? { deletedAt: null } : {}) } as never,
      locale: 'tr',
      context,
      overrideAccess: true,
      ...taslakBayragi,
    })
    id = mevcut.id
  } else {
    const yeni = await payload.create({
      collection: koleksiyon as CollectionSlug,
      data: { ...(dilineBol(veri, 'tr') as Kayit), ...durum } as never,
      locale: 'tr',
      context,
      overrideAccess: true,
      ...taslakBayragi,
    })
    id = (yeni as { id: Kimlik }).id
  }

  const digerDiller = [...veridekiDiller(veri)].filter((d) => d !== 'tr')
  if (digerDiller.length > 0) {
    // Dizi satırları aynı kimliklerle gönderilmeli; yoksa diğer dillerdeki değerler kaybolur.
    const kaydedilmis = await payload.findByID({ collection: koleksiyon as CollectionSlug, id, depth: 0, locale: 'tr', draft: taslakMi, trash: true, overrideAccess: true })
    for (const dil of digerDiller) {
      const dilVerisi = dilineBol(veri, dil) as Kayit
      idleriKopyala(dilVerisi, kaydedilmis)
      await payload.update({
        collection: koleksiyon as CollectionSlug,
        id,
        data: { ...dilVerisi, ...durum } as never,
        locale: dil as never,
        context,
        overrideAccess: true,
        ...taslakBayragi,
      })
    }
  }
  return id
}

async function dosyaYukle(
  b: Baglam,
  dosya: string,
  koleksiyon: string,
  anahtarAlani: 'slug' | 'key' | 'seedKey',
  c: Cozumleyiciler,
  harita?: Map<string, Kimlik>,
  duzelt?: (kayit: Kayit) => Kayit,
  ertele: string[] = [],
): Promise<void> {
  const { kayitlar } = await jsonOku<{ kayitlar: Kayit[] }>(dosya)
  for (const ham of kayitlar) {
    const kayit = duzelt ? duzelt(ham) : ham
    const id = await kayitYaz({ b, koleksiyon, anahtarAlani, kayit, c, ertele })
    harita?.set(String(kayit[anahtarAlani]), id)
  }
  b.log(`  ${koleksiyon}: ${kayitlar.length} kayıt`)
}

// --- Tekil kayıtlar --------------------------------------------------------------------------------------------------------

// Payload 3.92: bir dilin yerel satırı ilk kez eklenirken (`…_locales` tablosu) yerelleştirilmiş NESNE değerleri (zengin metin) dil haritası
// sanılır (`_locale = 'root'` hatası); satır varsa aynı değer sorunsuz yazılır. Tekil kayıt, beş dilin yerel satırlarıyla (dil haritalı
// `translationStatus` ile) önceden oluşturulur; asıl yazımlar böylece mevcut satırı günceller.
async function tekilSatiriniOlustur(payload: Payload, slug: string): Promise<void> {
  const req = await createLocalReq({}, payload)
  const mevcut = (await payload.db.findGlobal({ slug, req })) as { id?: Kimlik } | null
  if (mevcut?.id) return
  const eksik = Object.fromEntries(SEED_DILLERI.map((dil) => [dil, 'eksik']))
  await payload.db.createGlobal({ slug, data: { translationStatus: eksik }, req })
}

async function tekilYaz(b: Baglam, slug: string, veriDosyasi: string, c: Cozumleyiciler, katman?: Kayit): Promise<void> {
  const { veri: ham } = await jsonOku<{ veri: Kayit }>(veriDosyasi)
  const birlesik = katman ? (derinBirlestir(ham, katman) as Kayit) : ham
  const veri = (await markdownCevir(anahtarlariCoz(seedAnahtarlariniAyikla(birlesik), c), b.markdown)) as Kayit
  delete veri._status
  await tekilSatiriniOlustur(b.payload, slug)

  const diller = ['tr', ...[...veridekiDiller(veri)].filter((d) => d !== 'tr')]
  for (const dil of diller) {
    const data = dilineBol(veri, dil) as Kayit
    // Satır kimlikleri korunur (bkz. kayitYaz).
    const kaydedilmis = await b.payload.findGlobal({ slug: slug as GlobalSlug, depth: 0, locale: 'tr', draft: false, overrideAccess: true })
    idleriKopyala(data, kaydedilmis)
    await b.payload.updateGlobal({
      slug: slug as GlobalSlug,
      data: { ...data, _status: 'published' } as never,
      locale: dil as never,
      context: b.context,
      overrideAccess: true,
    })
  }
  b.log(`  ${slug}: yayımlandı`)
}

// --- Sıfırlama, namaz vakitleri, yönetici ------------------------------------------------------------------------------------

const SIFIRLANACAKLAR = [
  'announcements',
  'lessons',
  'calendar-notes',
  'pages',
  'daily-quotes',
  'works',
  'madrasas',
  'registration-programs',
  'contact-points',
  'board-members',
  'ui-texts',
  'prayer-times',
  'media',
] as const

async function sifirla(b: Baglam): Promise<void> {
  for (const koleksiyon of SIFIRLANACAKLAR) {
    await b.payload.delete({
      collection: koleksiyon,
      where: { id: { exists: true } },
      trash: true,
      overrideAccess: true,
      context: b.context,
    })
  }
  b.log('  koleksiyonlar boşaltıldı (kullanıcılar korundu)')
}

async function namazVakitleriYukle(b: Baglam): Promise<void> {
  const { kayitlar } = await jsonOku<{ kayitlar: Kayit[] }>('namaz-vakitleri.json')
  for (const kayit of kayitlar) {
    const veri = seedAnahtarlariniAyikla(kayit)
    const mevcut = (
      await b.payload.find({
        collection: 'prayer-times',
        where: { and: [{ place: { equals: veri.place } }, { date: { equals: veri.date } }] } as never,
        limit: 1,
        depth: 0,
        overrideAccess: true,
        context: b.context,
      })
    ).docs[0] as { id: Kimlik } | undefined
    if (mevcut) await b.payload.update({ collection: 'prayer-times', id: mevcut.id, data: veri as never, context: b.context, overrideAccess: true })
    else await b.payload.create({ collection: 'prayer-times', data: veri as never, context: b.context, overrideAccess: true })
  }
  b.log(`  prayer-times: ${kayitlar.length} kayıt`)
}

async function yoneticiOlustur(b: Baglam): Promise<void> {
  const eposta = process.env.SEED_ADMIN_EMAIL?.trim()
  const sifre = process.env.SEED_ADMIN_PASSWORD
  if (!eposta || !sifre) {
    b.log('  yönetici: SEED_ADMIN_EMAIL / SEED_ADMIN_PASSWORD tanımlı değil; /admin ilk kullanıcı ekranından oluşturun')
    return
  }
  const mevcut = (
    await b.payload.find({ collection: 'users', where: { email: { equals: eposta } }, limit: 1, depth: 0, overrideAccess: true })
  ).docs[0] as { id: Kimlik; role?: string } | undefined
  if (mevcut) {
    // Şifreye dokunulmaz; yalnızca rol yönetici yapılır.
    if (mevcut.role !== 'admin') await b.payload.update({ collection: 'users', id: mevcut.id, data: { role: 'admin' }, overrideAccess: true })
    b.log(`  yönetici: ${eposta} (var)`)
  } else {
    await b.payload.create({ collection: 'users', data: { email: eposta, password: sifre, name: 'Yönetici', role: 'admin' }, overrideAccess: true })
    b.log(`  yönetici: ${eposta} oluşturuldu`)
  }
}

// --- Ana akış --------------------------------------------------------------------------------------------------------------

export async function seedYukle(secenek: SeedSecenekleri = {}): Promise<SeedSonucu> {
  const appEnv = process.env.APP_ENV?.trim() || 'development'
  if ((secenek.reset || secenek.gorselTest || secenek.zorlama) && appEnv !== 'development') {
    throw new Error(`--reset, --gorsel-test ve --zorlama yalnızca APP_ENV=development iken çalışır (şu an: ${appEnv}).`)
  }

  const payload = await getPayload({ config })
  const rapor: string[] = []
  const log = secenek.sessiz ? () => {} : (m: string) => console.log(m)
  const editorYapilandirmasi = await editorConfigFactory.fromEditor({ config: payload.config, editor: duzenleyici })
  const b: Baglam = {
    payload,
    rapor,
    log,
    context: { disableRevalidate: true, seed: true, seedRapor: rapor },
    markdown: async (markdown) => convertMarkdownToLexical({ editorConfig: editorYapilandirmasi, markdown }),
  }

  log('Seed başlıyor…')
  if (secenek.reset) await sifirla(b)

  const katman = secenek.gorselTest ? (await jsonOku<{ uygula: Record<string, Kayit> }>('gorsel-test.json')).uygula : {}

  const haritalar = {
    medya: await medyaYukle(b),
    medrese: new Map<string, Kimlik>(),
    program: new Map<string, Kimlik>(),
    iletisim: new Map<string, Kimlik>(),
  }
  log(`  media: ${haritalar.medya.size} dosya`)
  const c = cozumleyiciler(haritalar)

  await dosyaYukle(b, 'medreseler.json', 'madrasas', 'slug', c, haritalar.medrese)
  await dosyaYukle(b, 'kayit-programlari.json', 'registration-programs', 'key', c, haritalar.program, undefined, ['defaultContact'])
  await dosyaYukle(b, 'iletisim-noktalari.json', 'contact-points', 'seedKey', c, haritalar.iletisim)
  // Kayıt programlarının `defaultContact` alanı iletişim noktaları yüklendikten sonra bağlanır.
  const { kayitlar: programlar } = await jsonOku<{ kayitlar: Kayit[] }>('kayit-programlari.json')
  for (const program of programlar) {
    await b.payload.update({
      collection: 'registration-programs',
      id: haritalar.program.get(String(program.key)) as Kimlik,
      data: { defaultContact: c.iletisim(String(program.defaultContact)), _status: 'published' } as never,
      locale: 'tr',
      context: b.context,
      overrideAccess: true,
    })
  }

  const dersKatmani = katman.lessons
  await dosyaYukle(b, 'dersler.json', 'lessons', 'slug', c, undefined, dersKatmani ? (k) => ({ ...k, ...dersKatmani }) : undefined)
  await dosyaYukle(b, 'takvim-notlari.json', 'calendar-notes', 'seedKey', c)
  await dosyaYukle(b, 'duyurular.json', 'announcements', 'slug', c)
  await dosyaYukle(b, 'eser-tanitimlari.json', 'works', 'seedKey', c)
  await dosyaYukle(b, 'gunun-sozleri.json', 'daily-quotes', 'seedKey', c)
  await dosyaYukle(b, 'yonetim-kurulu.json', 'board-members', 'seedKey', c)

  await tekilYaz(b, 'site-settings', 'site-ayarlari.json', c, katman['site-settings'])
  await tekilYaz(b, 'admin-settings', 'diller-ve-yasal.json', c, katman['admin-settings'])
  await tekilYaz(b, 'appearance', 'gorunum.json', c)
  await tekilYaz(b, 'about-page', 'vakfimiz-sayfasi.json', c)
  await tekilYaz(b, 'risale-page', 'risale-sayfasi.json', c)

  await dosyaYukle(b, 'sayfalar.json', 'pages', 'slug', c)
  if (appEnv === 'development') await namazVakitleriYukle(b)
  if (secenek.zorlama) await zorlamaUygula(b)
  await yoneticiOlustur(b)
  if (secenek.panelTest) {
    for (const kullanici of await panelTestKullanicilariniKur(payload)) log(`  panel test kullanıcısı: ${kullanici}`)
  }

  const sayilar: Record<string, number> = {}
  for (const koleksiyon of [...SIFIRLANACAKLAR, 'users'] as const) {
    sayilar[koleksiyon] = (await payload.count({ collection: koleksiyon, trash: true, overrideAccess: true })).totalDocs
  }
  if (rapor.length > 0) {
    log(`  Sınır dışı değer raporu (${rapor.length}):`)
    for (const satir of rapor) log(`    - ${satir}`)
  }
  log('Seed tamam.')
  return { sayilar, rapor }
}
