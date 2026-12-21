// Zorlama verisinin yazılması (`seed/zorlama.ts` üretir, burası Local API ile yazar): `seedYukle({ zorlama: true })` normal seed'den SONRA çağırır (yalnızca APP_ENV=development ve test veritabanı).
// Belgeler yayındaki hâlleriyle Türkçe ve Arapça okunur, sınırlara zorlanır ve geri yazılır; doğrulama hatası veren alan (ör. telefon biçimi) eski değerine döndürülüp yeniden denenir.
import type { CollectionSlug, GlobalSlug, Payload } from 'payload'
import type { GezginAlan } from '../lib/denetim/alan-gezgini'
import { tumAnahtarlar, varsayilanMetin } from '../lib/arayuz-varsayilanlari'
import { DIZI_SINIRLARI } from '../lib/icerik-sinirlari'
import { ZORLAMA_BOLUM_SIRASI, arayuzZorlamaMetni, sinirlaraZorla, yoldanOku, yolaYaz, type ZorlamaDili } from './zorlama'

type Kayit = Record<string, unknown>
type Kimlik = string | number

export type ZorlamaBaglami = { payload: Payload; context: Record<string, unknown>; rapor: string[]; log: (mesaj: string) => void }

const DILLER: ZorlamaDili[] = ['tr', 'ar']
const KOLEKSIYONLAR: CollectionSlug[] = ['announcements', 'lessons', 'calendar-notes', 'daily-quotes', 'works', 'madrasas', 'registration-programs', 'contact-points', 'board-members', 'pages']
const TEKILLER: GlobalSlug[] = ['site-settings', 'appearance', 'admin-settings', 'about-page', 'risale-page']
// Yazılırken gönderilmeyen sistem alanları (kancalar kendisi üretir).
const SISTEM_ALANLARI = ['id', 'createdAt', 'updatedAt', 'deletedAt', 'reviewStatus', 'searchText', 'translationStatus', 'globalType']

function hazirla(belge: Kayit): Kayit {
  const veri = structuredClone(belge)
  for (const a of SISTEM_ALANLARI) delete veri[a]
  veri._status = 'published'
  return veri
}

function dogrulamaYollari(hata: unknown): string[] {
  const liste = (hata as { data?: { errors?: { path?: string }[] } }).data?.errors ?? []
  return liste.map((e) => e.path).filter((p): p is string => typeof p === 'string' && p !== '')
}

// Yazar; doğrulama hatası veren yolları `orijinal` değerlerine döndürüp yeniden dener (en çok 6 tur). Başarısızlık seed'i durdurmaz, rapora yazılır.
async function guvenliYaz(b: ZorlamaBaglami, ad: string, veri: Kayit, orijinal: Kayit, yaz: (veri: Kayit) => Promise<unknown>): Promise<boolean> {
  for (let deneme = 0; deneme < 6; deneme++) {
    try {
      await yaz(veri)
      return true
    } catch (hata) {
      const yollar = dogrulamaYollari(hata)
      if (yollar.length === 0 || deneme === 5) {
        b.rapor.push(`zorlama: ${ad} yazılamadı (${hata instanceof Error ? hata.message.slice(0, 120) : 'bilinmeyen hata'})`)
        return false
      }
      for (const yol of yollar) {
        const eski = yoldanOku(orijinal, yol) ?? yoldanOku(orijinal, yol.replace(/\.\d+(?=\.|$)/g, '.0'))
        yolaYaz(veri, yol, eski)
      }
    }
  }
  return false
}

async function koleksiyonuZorla(b: ZorlamaBaglami, slug: CollectionSlug): Promise<number> {
  const ayar = b.payload.config.collections.find((c) => c.slug === slug)
  if (!ayar) return 0
  const alanlar = ayar.fields as unknown as GezginAlan[]
  const trBelgeler = (await b.payload.find({ collection: slug, where: { _status: { equals: 'published' } }, locale: 'tr', depth: 0, pagination: false, overrideAccess: true })).docs as unknown as Kayit[]
  for (const belge of trBelgeler) {
    for (const dil of DILLER) {
      const kaynak = dil === 'tr' ? belge : ((await b.payload.findByID({ collection: slug, id: belge.id as Kimlik, locale: dil, fallbackLocale: false, depth: 0, overrideAccess: true })) as unknown as Kayit)
      const veri = hazirla(kaynak)
      const orijinal = structuredClone(veri)
      sinirlaraZorla(alanlar, veri, dil)
      await guvenliYaz(b, `${slug} #${String(belge.id)} (${dil})`, veri, orijinal, (d) =>
        b.payload.update({ collection: slug, id: belge.id as Kimlik, data: d as never, locale: dil, context: b.context, overrideAccess: true }),
      )
    }
  }
  return trBelgeler.length
}

async function tekiliZorla(b: ZorlamaBaglami, slug: GlobalSlug): Promise<void> {
  const ayar = b.payload.config.globals.find((g) => g.slug === slug)
  if (!ayar) return
  const alanlar = ayar.fields as unknown as GezginAlan[]
  for (const dil of DILLER) {
    const kaynak = (await b.payload.findGlobal({ slug, locale: dil, fallbackLocale: dil === 'tr' ? undefined : false, draft: false, depth: 0, overrideAccess: true })) as unknown as Kayit
    const veri = hazirla(kaynak)
    const orijinal = structuredClone(veri)
    sinirlaraZorla(alanlar, veri, dil)
    // Ana sayfa bölümleri: öntanımlı olmayan geçerli sıra, biri kapalı (satır kimlikleri yeni; bölüm kimlikleri sıradan bağımsız).
    if (slug === 'appearance' && dil === 'tr') veri.homeSections = ZORLAMA_BOLUM_SIRASI.map((s) => ({ ...s }))
    await guvenliYaz(b, `${slug} (${dil})`, veri, orijinal, (d) => b.payload.updateGlobal({ slug, data: d as never, locale: dil, context: b.context, overrideAccess: true }))
  }
}

// Bütün blok türlerini taşıyan sayfa (`/tr/zorlama`): iskelet burada, uç değerler `sinirlaraZorla` ile (diziler en fazla satıra, metinler en fazla uzunluğa) yazılır.
function sayfaIskeleti(gorseller: { yan: Kimlik | null }): Kayit[] {
  const paragraf = (metin: string) => ({ type: 'paragraph', version: 1, direction: 'ltr', format: '', indent: 0, textFormat: 0, children: [{ type: 'text', text: metin, version: 1, format: 0, detail: 0, mode: 'normal', style: '' }] })
  const kok = (...cocuklar: Kayit[]) => ({ root: { type: 'root', version: 1, direction: 'ltr', format: '', indent: 0, children: cocuklar } })
  return [
    { blockType: 'pageHero', eyebrow: 'Zorlama', title: 'Sayfa başlığı', lead: 'Giriş metni', background: 'pattern', buttons: [{ label: 'Programlar', href: '/programlar' }, { label: 'Medreseler', href: '/medreseler' }] },
    { blockType: 'richText', content: kok(paragraf('Metin')) },
    { blockType: 'imageText', title: 'Görsel ve metin', content: kok(paragraf('Metin')), ...(gorseller.yan ? { image: gorseller.yan } : {}), imageSide: 'start' },
    { blockType: 'cards', title: 'Kartlar', lead: 'Kart girişi', items: [{ title: 'Kart bir', text: 'Metin', href: '/programlar' }, { title: 'Kart iki', text: 'Metin' }] },
    { blockType: 'steps', title: 'Adımlar', items: [{ title: 'Adım bir', text: 'Metin' }, { title: 'Adım iki', text: 'Metin' }] },
    { blockType: 'faq', title: 'Sık sorulanlar', items: [{ question: 'Soru?', answer: 'Cevap' }] },
    { blockType: 'quote', text: 'Söz', source: 'Kaynak' },
    { blockType: 'contactBox', title: 'İletişim' },
    { blockType: 'lessonList', title: 'Dersler', limit: 9 },
    { blockType: 'announcementList', title: 'Duyurular', limit: 8 },
    { blockType: 'callToAction', title: 'Çağrı', text: 'Metin', action: 'whatsapp', buttonLabel: 'Yazın' },
  ]
}

async function zorlamaSayfasiniKur(b: ZorlamaBaglami): Promise<void> {
  const yan = (await b.payload.find({ collection: 'media', where: { seedKey: { equals: 'kutuphane.webp' } }, limit: 1, depth: 0, overrideAccess: true })).docs[0] as { id: Kimlik } | undefined
  const veri = { title: 'Zorlama', slug: 'zorlama', layout: sayfaIskeleti({ yan: yan?.id ?? null }), _status: 'published' }
  const mevcut = (await b.payload.find({ collection: 'pages', where: { slug: { equals: 'zorlama' } }, limit: 1, depth: 0, trash: true, overrideAccess: true })).docs[0] as { id: Kimlik } | undefined
  if (mevcut) await b.payload.update({ collection: 'pages', id: mevcut.id, data: { ...veri, deletedAt: null } as never, locale: 'tr', context: b.context, overrideAccess: true })
  else await b.payload.create({ collection: 'pages', data: veri as never, locale: 'tr', context: b.context, overrideAccess: true })
}

// Her arayüz metni için en fazla uzunlukta değişiklik: öntanımlı metin korunur (yer tutucular ve etiketler bozulmaz), sonuna süs eklenir.
async function arayuzMetinleriniYaz(b: ZorlamaBaglami): Promise<number> {
  const baglam = { ...b.context, fromJob: true }
  let adet = 0
  for (const anahtar of tumAnahtarlar()) {
    const tr = varsayilanMetin(anahtar, 'tr')
    if (!tr) continue
    const ar = varsayilanMetin(anahtar, 'ar') ?? tr
    const mevcut = (await b.payload.find({ collection: 'ui-texts', where: { key: { equals: anahtar } }, limit: 1, depth: 0, trash: true, overrideAccess: true })).docs[0] as { id: Kimlik } | undefined
    let id: Kimlik
    if (mevcut) {
      await b.payload.update({ collection: 'ui-texts', id: mevcut.id, data: { value: arayuzZorlamaMetni(tr, 'tr'), deletedAt: null, _status: 'published' } as never, locale: 'tr', context: baglam, overrideAccess: true })
      id = mevcut.id
    } else {
      id = ((await b.payload.create({ collection: 'ui-texts', data: { key: anahtar, value: arayuzZorlamaMetni(tr, 'tr'), _status: 'published' } as never, locale: 'tr', context: baglam, overrideAccess: true })) as { id: Kimlik }).id
    }
    await b.payload.update({ collection: 'ui-texts', id, data: { value: arayuzZorlamaMetni(ar, 'ar'), _status: 'published' } as never, locale: 'ar', context: baglam, overrideAccess: true })
    adet++
  }
  return adet
}

export async function zorlamaUygula(b: ZorlamaBaglami): Promise<void> {
  b.log('  zorlama: sayfa kuruluyor')
  await zorlamaSayfasiniKur(b)
  let toplam = 0
  for (const slug of KOLEKSIYONLAR) toplam += await koleksiyonuZorla(b, slug)
  b.log(`  zorlama: ${toplam} kayıt sınırlara zorlandı`)
  for (const slug of TEKILLER) await tekiliZorla(b, slug)
  b.log(`  zorlama: ${TEKILLER.length} tekil kayıt sınırlara zorlandı`)
  const adet = await arayuzMetinleriniYaz(b)
  b.log(`  zorlama: ${adet} arayüz metni en fazla uzunlukta`)
  // Dizi sınırları tablosunun kullanıldığını raporda göster (sınır değişince veri de değişir).
  b.log(`  zorlama: dizi sınırı tablosu ${Object.keys(DIZI_SINIRLARI).length} satır`)
}
