// Acil kaldır (docs/12 → "Görsel kuralları"; yalnızca yönetici): kuralı çiğneyen bir görseli bekletmeden her yerden kaldırır.
//
// Medya satırı SİLİNİR; görseli kullanan kayıtlar yeniden yazılmaz: kullanan bütün sütunlar boş olabilir ve veritabanı bağı `SET NULL` / `CASCADE` olduğundan
// yayındaki sürüm, bekleyen taslaklar ve eski sürümler tek işlemde temizlenir. Bekleyen taslağın durumu ve sürüm sayısı değişmez; hiçbir taslak yayına girmez.
// Sıra: kullananları topla → dosya adlarını sakla → medya kaydını sil → dosyaların gittiğini doğrula (depolama eklentisi R2 hatasını yutar) → isteğe bağlı Cloudflare
// temizliği → Next görsel önbelleği → bütün sayfaları yenile → etkilenen kayıtların `reviewStatus`'unu sürüm üretmeden yenile → günlük satırı.
import { rm, access } from 'node:fs/promises'
import path from 'node:path'
import { APIError } from 'payload'
import type { CollectionSlug, Endpoint, GlobalSlug, PayloadRequest } from 'payload'
import { yoneticiMi } from '@/access/roller'
import { gunlukYaz } from '@/hooks/gunluk'
import { cloudflareAyari, r2Ayari } from '@/lib/config'
import { kullanimlariBul, type Kullanim } from '@/lib/iliskiler'
import { altIstek } from '@/lib/yayindaki'
import { yenile } from '@/lib/yenile'
import { PANEL_METINLERI } from '@/panel/metinler'
import { hedefKur, kimlikGecerli, yanit, yayinOzetiHesapla } from './panel-uc-noktalari'

type Belge = Record<string, unknown>

export type AcilKaldirSonucu = {
  dosya: string
  kullanan: number
  // Depolamadan kalkmadığı görülen dosyalar (boşsa hepsi gitti).
  kalanDosyalar: string[]
  cloudflare: 'temizlendi' | 'yapilandirilmadi' | 'hata'
  // Bütün sayfaların yenilenmesi başarılı oldu mu? (Başarısızsa sayfalar en geç saatlik yenilemede güncellenir.)
  sayfalarYenilendi: boolean
  // Durumu yenilenemeyen kayıtlar (boşsa hepsi yenilendi).
  durumYenilenemeyen: string[]
}

const GECIKMELI_TEMIZLIK_MS = 4_000

// Next görsel önbelleği: üretim ve geliştirme sunucusunun dizinleri. Silinen görselin `/_next/image` kopyası buradan sunulmaya devam ederdi.
export async function gorselOnbellegiTemizle(kok: string = process.cwd(), env: Readonly<Record<string, string | undefined>> = process.env): Promise<void> {
  const dist = env.NEXT_DIST_DIR?.trim() || '.next'
  for (const alt of [path.join('cache', 'images'), path.join('dev', 'cache', 'images')]) {
    await rm(path.join(kok, dist, alt), { recursive: true, force: true })
  }
}

function dosyaAdlari(medya: Belge): string[] {
  const adlar = new Set<string>()
  if (typeof medya.filename === 'string' && medya.filename) adlar.add(medya.filename)
  const boyutlar = (medya.sizes ?? {}) as Record<string, { filename?: string | null } | undefined>
  for (const b of Object.values(boyutlar)) if (b?.filename) adlar.add(b.filename)
  return [...adlar]
}

async function dosyalarKalanlar(req: PayloadRequest, adlar: string[]): Promise<string[]> {
  const kalan: string[] = []
  const r2 = r2Ayari()
  if (r2) {
    // R2: herkese açık adres 404/403 vermeli. Kenar önbelleği yüzünden 200 gelirse Cloudflare temizliği gerekir; yine de kalan olarak bildirilir.
    for (const ad of adlar) {
      try {
        const y = await fetch(`${r2.publicUrl}/${encodeURIComponent(ad)}`, { method: 'HEAD', cache: 'no-store', signal: AbortSignal.timeout(8_000) })
        if (y.ok) kalan.push(ad)
      } catch {
        // Ağ hatası "erişilemiyor" demektir; dosya kalmış sayılmaz.
      }
    }
    return kalan
  }
  const klasor = req.payload.collections.media?.config.upload?.staticDir
  if (!klasor) return kalan
  for (const ad of adlar) {
    try {
      await access(path.join(klasor, ad))
      kalan.push(ad)
    } catch {
      // yok = silindi
    }
  }
  return kalan
}

async function cloudflareTemizle(adlar: string[]): Promise<AcilKaldirSonucu['cloudflare']> {
  const cf = cloudflareAyari()
  const r2 = r2Ayari()
  if (!cf || !r2) return 'yapilandirilmadi'
  try {
    const y = await fetch(`https://api.cloudflare.com/client/v4/zones/${cf.zoneId}/purge_cache`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${cf.apiToken}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({ files: adlar.map((ad) => `${r2.publicUrl}/${encodeURIComponent(ad)}`) }),
      signal: AbortSignal.timeout(10_000),
    })
    return y.ok ? 'temizlendi' : 'hata'
  } catch {
    return 'hata'
  }
}

// Kaydın son taslağını yeniden denetleyip `reviewStatus`'u ana satıra ve son sürüm satırına yazar (sürüm üretmez, durum değişmez).
async function durumuYenile(req: PayloadRequest, k: Kullanim): Promise<boolean> {
  if (k.durum === 'copte') return true
  const hedef = k.tur === 'tekil' ? hedefKur(req.payload, { global: k.slug }) : hedefKur(req.payload, { koleksiyon: k.slug, id: k.id })
  if (!hedef) return true
  const ozet = await yayinOzetiHesapla(req, hedef, { tamErisim: true })
  if (!ozet) return false
  const durum = ozet.diller.some((d) => d.engel > 0) ? 'engel' : ozet.diller.some((d) => d.uyari > 0) ? 'uyari' : 'temiz'
  const ic = altIstek(req)
  if (hedef.tur === 'koleksiyon') {
    await req.payload.db.updateOne({ collection: hedef.slug as CollectionSlug, id: hedef.id, data: { reviewStatus: durum }, returning: false, ...(ic ? { req: ic } : {}) })
    const son = await req.payload.findVersions({
      collection: hedef.slug as CollectionSlug,
      where: { parent: { equals: hedef.id } },
      sort: '-updatedAt',
      limit: 1,
      depth: 0,
      overrideAccess: true,
      req: ic,
    })
    const surum = son.docs[0] as { id: string | number } | undefined
    if (surum) {
      await req.payload.db.updateVersion({ collection: hedef.slug as CollectionSlug, id: surum.id, versionData: { version: { reviewStatus: durum } }, returning: false, ...(ic ? { req: ic } : {}) })
    }
  } else {
    await req.payload.db.updateGlobal({ slug: hedef.slug as GlobalSlug, data: { reviewStatus: durum }, returning: false, ...(ic ? { req: ic } : {}) })
    const son = await req.payload.findGlobalVersions({ slug: hedef.slug as GlobalSlug, sort: '-updatedAt', limit: 1, depth: 0, overrideAccess: true, req: ic })
    const surum = son.docs[0] as { id: string | number } | undefined
    if (surum) {
      await req.payload.db.updateGlobalVersion({ global: hedef.slug as GlobalSlug, id: surum.id, versionData: { version: { reviewStatus: durum } } as never, returning: false, ...(ic ? { req: ic } : {}) })
    }
  }
  return true
}

export async function acilKaldirCalistir(req: PayloadRequest, id: string): Promise<AcilKaldirSonucu> {
  const payload = req.payload
  const medya = (await payload.findByID({ collection: 'media', id, depth: 0, trash: true, overrideAccess: true, req: altIstek(req) }).catch(() => null)) as Belge | null
  if (!medya) throw new APIError(PANEL_METINLERI.uc.bulunamadi, 404)
  if (medya.packageDefault === true) throw new APIError(PANEL_METINLERI.acilKaldir.paketGorseli, 400)

  const kullananlar = await kullanimlariBul(payload, { koleksiyon: 'media', id }, req, { taslaklarDahil: true })
  const adlar = dosyaAdlari(medya)
  const ad = typeof medya.filename === 'string' ? medya.filename : String(id)

  await payload.delete({
    collection: 'media',
    id,
    trash: true,
    overrideAccess: true,
    context: { emergencyRemove: true, disableRevalidate: true },
    req: altIstek(req),
  })

  // Cloudflare kenar önbelleği önce temizlenir; aksi hâlde depo doğrulaması önbellekten 200 görüp yanlışlıkla "dosya kaldı" derdi.
  const cloudflare = await cloudflareTemizle(adlar)
  const kalanDosyalar = await dosyalarKalanlar(req, adlar)
  await gorselOnbellegiTemizle().catch((h) => payload.logger.error(h, 'Görsel önbelleği temizlenemedi'))
  const sayfalarYenilendi = (await yenile({ payloadAPI: req.payloadAPI, context: {}, payload }, { yollar: [], tum: true })) !== 'hata'

  const durumYenilenemeyen: string[] = []
  for (const k of kullananlar) {
    try {
      if (!(await durumuYenile(req, k))) durumYenilenemeyen.push(`${k.tur_etiketi}: ${k.baslik}`)
    } catch (hata) {
      payload.logger.error(hata, 'Acil kaldır: kayıt durumu yenilenemedi')
      durumYenilenemeyen.push(`${k.tur_etiketi}: ${k.baslik}`)
    }
  }

  await gunlukYaz(req, { action: 'emergencyRemove', entityType: 'collection', entity: 'media', docId: String(id), docTitle: ad })

  // Yenileme sırasında oluşan eski görsel kopyaları için ikinci temizlik (yanıtı bekletmez). İstek bittikten sonra `revalidatePath` işlenmediğinden (bekleyen
  // geçersiz kılmalar yanıtla birlikte uygulanır) ikinci tur `'local'` yoldan, `/api/cron/yenile` iç isteğiyle yapılır.
  setTimeout(() => {
    void gorselOnbellegiTemizle().catch(() => undefined)
    void yenile({ payloadAPI: 'local', context: {}, payload }, { yollar: [], tum: true }).catch(() => undefined)
  }, GECIKMELI_TEMIZLIK_MS).unref?.()

  return { dosya: ad, kullanan: kullananlar.length, kalanDosyalar, cloudflare, sayfalarYenilendi, durumYenilenemeyen }
}

export const acilKaldirUcNoktasi: Endpoint = {
  path: '/panel/acil-kaldir',
  method: 'post',
  handler: async (req) => {
    if (!req.user) return yanit(401, { hata: PANEL_METINLERI.uc.girisGerekli })
    if (!yoneticiMi(req)) return yanit(403, { hata: PANEL_METINLERI.uc.yetkiYok })
    const govde = (await req.json?.().catch(() => null)) as { id?: string | number } | null
    const id = govde?.id === undefined || govde.id === null ? '' : String(govde.id)
    if (!id || !kimlikGecerli(id)) return yanit(400, { hata: PANEL_METINLERI.uc.hedefGecersiz })
    try {
      return yanit(200, await acilKaldirCalistir(req, id))
    } catch (hata) {
      if (hata instanceof APIError) return yanit(hata.status, { hata: hata.message })
      req.payload.logger.error(hata, 'Acil kaldır başarısız')
      return yanit(500, { hata: PANEL_METINLERI.acilKaldir.basarisiz })
    }
  },
}
