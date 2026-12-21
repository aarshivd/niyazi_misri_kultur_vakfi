// "Hangi kayıt kimi kullanıyor?" haritası (docs/12 → "Kullanılan kayıt korunur"). Panelin "Nerede kullanılıyor?" kutusu, çöpe atma / yayından kaldırma / kalıcı silme
// engelleri ve Acil kaldır aynı işlevi kullanır.
//
// Kullanım, kayıtların YAYINDAKİ hâlinden (taslaksız kayıtlarda kendisinden) ve çöp kutusu dışındakilerden bulunur: yayında olmayan bir taslağın bağlantısı sitede
// kullanılmıyor sayılır. Site küçük olduğundan Payload yapılandırmasındaki alanlar dolaşılıp belgeler taranır. Üç tür kullanım aranır:
//  1. ilişki ve görsel alanları (`relationship`, `upload`; çok biçimli ilişkiler dahil),
//  2. zengin metin iç bağlantıları (Lexical `link` düğümü, kayda bağlı),
//  3. iç adres alanları ve zengin metin adresleri (`/kisa-ad`, `/duyurular/kisa-ad`; alt bilgi bağlantıları, blok düğmeleri, üst şerit…): yalnızca Sayfalar ve Duyurular için.
import type { CollectionSlug, GlobalSlug, Payload, PayloadRequest } from 'payload'
import { ayristir } from './adresler'
import { gez, type GezginAlan, type Ziyaret } from './denetim/alan-gezgini'
import { baglantilariTopla } from './denetim/lexical'
import { DILLER } from './dil-kodlari'
import { altIstek } from './yayindaki'

type Belge = Record<string, unknown>

export type Kullanim = {
  tur: 'koleksiyon' | 'tekil'
  slug: string
  id?: string | number
  // Kullanan kaydın adı (Türkçe başlık) ve türü.
  baslik: string
  tur_etiketi: string
  // Kullanımın bulunduğu alanın panel etiketi (örn. "Medrese", "Kapak görseli").
  alan?: string
  // Yalnızca `taslaklarDahil` kipinde: kullanım yayındaki sürümde mi, yalnızca bekleyen taslakta mı, çöp kutusundaki kayıtta mı?
  durum?: 'yayinda' | 'taslak' | 'copte'
}

export type KullanimHedefi = {
  koleksiyon: string
  id: string | number
  // Sayfalar ve Duyurular: adres eşleşmesi için güncel ve eski kısa adlar.
  adlar?: readonly string[]
}

function etiketMetni(etiket: unknown, yedek: string): string {
  if (typeof etiket === 'string' && etiket) return etiket
  if (etiket && typeof etiket === 'object') {
    const tr = (etiket as Record<string, unknown>).tr
    if (typeof tr === 'string' && tr) return tr
  }
  return yedek
}

function baslikOku(belge: Belge, baslikAlani: string | undefined, yedek: string): string {
  for (const alan of [baslikAlani, 'title', 'name', 'key', 'role']) {
    if (!alan) continue
    const d = belge[alan]
    if (typeof d === 'string' && d) return d
    if (d && typeof d === 'object') {
      const tr = (d as Record<string, unknown>).tr
      if (typeof tr === 'string' && tr) return tr
    }
  }
  return yedek
}

const esles = (deger: unknown, id: string | number): boolean => {
  const k = typeof deger === 'object' && deger !== null ? (deger as { id?: string | number }).id : (deger as string | number | undefined)
  return k !== undefined && k !== null && String(k) === String(id)
}

function ilgiliMi(alan: GezginAlan, koleksiyon: string): boolean {
  if (alan.type !== 'relationship' && alan.type !== 'upload') return false
  const hedef = alan.relationTo
  return Array.isArray(hedef) ? hedef.includes(koleksiyon) : hedef === koleksiyon
}

// Alan ağacında hedefe bağlanabilecek bir alan var mı? (Boşuna belge taramamak için.)
function tararMi(alanlar: readonly GezginAlan[], h: KullanimHedefi): boolean {
  const adresHedefi = h.adlar !== undefined && (h.koleksiyon === 'pages' || h.koleksiyon === 'announcements')
  let var_ = false
  const bak = (liste: readonly GezginAlan[]) => {
    for (const a of liste) {
      if (ilgiliMi(a, h.koleksiyon)) var_ = true
      if (a.type === 'richText') var_ = true
      if (adresHedefi && a.admin?.custom?.icAdres !== undefined) var_ = true
      if (a.fields) bak(a.fields)
      if (a.blocks) a.blocks.forEach((b) => bak(b.fields))
      if (a.tabs) a.tabs.forEach((t) => bak(t.fields))
    }
  }
  bak(alanlar)
  return var_
}

// Adres, hedef kaydın sayfasına gidiyor mu? (Dil öneksiz iç adres; sorgu ve çapa yok sayılır.)
function adresEslesir(adres: unknown, h: KullanimHedefi): boolean {
  if (typeof adres !== 'string' || !adres.startsWith('/') || !h.adlar || h.adlar.length === 0) return false
  const yol = ayristir(adres)?.yol
  if (!yol) return false
  if (h.koleksiyon === 'pages') return h.adlar.some((ad) => yol === `/${ad}`)
  if (h.koleksiyon === 'announcements') return h.adlar.some((ad) => yol === `/duyurular/${ad}`)
  return false
}

function belgedeBul(alanlar: readonly GezginAlan[], belge: Belge, h: KullanimHedefi): string | null {
  let alanEtiketi: string | null = null
  const isaretle = (a: GezginAlan) => {
    alanEtiketi ??= etiketMetni(a.label, a.name ?? '')
  }
  const ziyaret = (z: Ziyaret) => {
    if (z.tur !== 'yaprak') return
    const a = z.alan
    if (ilgiliMi(a, h.koleksiyon)) {
      const degerler = Array.isArray(z.deger) ? z.deger : [z.deger]
      for (const d of degerler) {
        // Çok biçimli ilişki: { relationTo, value }.
        if (d && typeof d === 'object' && 'relationTo' in d && 'value' in d) {
          if ((d as { relationTo: string }).relationTo === h.koleksiyon && esles((d as { value: unknown }).value, h.id)) isaretle(a)
        } else if (esles(d, h.id)) isaretle(a)
      }
    }
    if (a.type === 'richText' && z.deger) {
      for (const b of baglantilariTopla(z.deger)) {
        if (b.tur === 'ic' && b.koleksiyon === h.koleksiyon && esles(b.kimlik, h.id)) isaretle(a)
        if (b.tur === 'ozel' && adresEslesir(b.url, h)) isaretle(a)
      }
    }
    if (a.admin?.custom?.icAdres !== undefined && adresEslesir(z.deger, h)) isaretle(a)
  }
  // `locale: 'all'` ile okunan kayıtta yerelleştirilmemiş alanlar düz değerdir (düz kip); yerelleştirilmiş olanlar (SEO paylaşım görseli `meta.image`, zengin metinler)
  // dil haritasıdır ({ tr: 5, en: 5 }) ve yalnızca "tüm diller" kipinde dolaşılır.
  gez(alanlar, belge, { tur: 'duz' }, ziyaret)
  gez(alanlar, belge, { tur: 'tum', diller: DILLER }, ziyaret)
  return alanEtiketi
}

/**
 * Hedef kaydı kullanan, SİTEDE GÖRÜNEN kayıtlar (yayındaki ve çöp kutusunda olmayan). Kaydın kendisi sayılmaz.
 * Okuma hatası fırlatır: çağıran (koruma kancası) güvenli tarafta kalıp işlemi reddedebilsin.
 *
 * `taslaklarDahil` (Acil kaldır onay penceresi): bekleyen taslaklardaki ve çöp kutusundaki kayıtlar da bulunur; her kullanımın `durum`u yazılır.
 * Silme/kaldırma korumaları bu kipi KULLANMAZ (yayında görünmeyen kullanım engel değildir).
 */
export async function kullanimlariBul(
  payload: Payload,
  hedef: KullanimHedefi,
  req?: PayloadRequest,
  secenek: { taslaklarDahil?: boolean } = {},
): Promise<Kullanim[]> {
  const tum = secenek.taslaklarDahil === true
  const sonuc: Kullanim[] = []
  const gorulen = new Set<string>()
  const ekle = (k: Kullanim) => {
    const anahtar = `${k.tur}:${k.slug}:${k.id ?? ''}`
    if (gorulen.has(anahtar)) return
    gorulen.add(anahtar)
    sonuc.push(k)
  }
  const config = payload.config
  for (const koleksiyon of config.collections) {
    const alanlar = koleksiyon.fields as unknown as GezginAlan[]
    if (!tararMi(alanlar, hedef)) continue
    // Taslak kipinde önce yayındaki hâl, sonra son taslak okunur; ikisinde de bulunan kayıt "yayında" sayılır.
    for (const taslak of tum && 'versions' in koleksiyon && koleksiyon.versions ? [false, true] : [false]) {
      const r = await payload.find({
        collection: koleksiyon.slug as CollectionSlug,
        depth: 0,
        pagination: false,
        locale: 'all',
        fallbackLocale: false,
        overrideAccess: true,
        ...(tum ? { trash: true, draft: taslak } : {}),
        ...(req ? { req: altIstek(req) } : {}),
      })
      for (const d of r.docs as unknown as Belge[]) {
        const copte = !!d.deletedAt
        if (!tum && copte) continue
        if (!tum && '_status' in d && d._status !== 'published') continue
        if (koleksiyon.slug === hedef.koleksiyon && String(d.id) === String(hedef.id)) continue
        const alan = belgedeBul(alanlar, d, hedef)
        if (alan !== null) {
          ekle({
            tur: 'koleksiyon',
            slug: koleksiyon.slug,
            id: d.id as string | number,
            baslik: baslikOku(d, koleksiyon.admin?.useAsTitle, koleksiyon.slug),
            tur_etiketi: etiketMetni(koleksiyon.labels?.singular, koleksiyon.slug),
            alan,
            ...(tum ? { durum: copte ? ('copte' as const) : '_status' in d && d._status !== 'published' ? ('taslak' as const) : ('yayinda' as const) } : {}),
          })
        }
      }
    }
  }
  for (const tekil of config.globals) {
    const alanlar = tekil.fields as unknown as GezginAlan[]
    if (!tararMi(alanlar, hedef)) continue
    for (const taslak of tum && tekil.versions ? [false, true] : [false]) {
      const d = (await payload.findGlobal({
        slug: tekil.slug as GlobalSlug,
        depth: 0,
        draft: taslak,
        locale: 'all',
        fallbackLocale: false,
        overrideAccess: true,
        ...(req ? { req: altIstek(req) } : {}),
      })) as unknown as Belge | null
      if (!d) continue
      if (!tum && '_status' in d && d._status !== 'published') continue
      const alan = belgedeBul(alanlar, d, hedef)
      if (alan !== null) {
        ekle({
          tur: 'tekil',
          slug: tekil.slug,
          baslik: etiketMetni(tekil.label, tekil.slug),
          tur_etiketi: 'Site ayarı',
          alan,
          ...(tum ? { durum: '_status' in d && d._status !== 'published' ? ('taslak' as const) : ('yayinda' as const) } : {}),
        })
      }
    }
  }
  return sonuc
}

// Görseli kullanan kayıtlar (kullanılan görselin dosyası değiştirilemez, çöpe atılamaz; Media kancaları).
export function medyaKullanimi(payload: Payload, medyaKimligi: string | number, req?: PayloadRequest): Promise<Kullanim[]> {
  return kullanimlariBul(payload, { koleksiyon: 'media', id: medyaKimligi }, req)
}
