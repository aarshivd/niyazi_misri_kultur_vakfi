// Değişiklik günlüğü yazımı (docs/12 → "Geri alma"; docs/06 → `audit-logs`): içerik koleksiyonları, tekil kayıtlar ve medya `afterChange` / `afterDelete` kancalarından yazar.
// Hangi eylem ve hangi alanlar: `lib/gunluk.ts` (saf, birim testli). Atlananlar: otomatik kayıt, seed ve işler (`context.seed` / `context.fromJob`). Zamanlanmış yayının
// kendisi (Payload işi `req.user` ile çalışır) yazılır; "zamanlandı" satırını iş kuyruğu kancası yazar (`payload/is-kuyrugu.ts`). Yazım, işlemin `req` işlem kimliğiyle yapılır:
// işlem geri alınırsa satır da gitmez. Günlük yazımı hatası kaydı engellemez, günlüğe yazılır.
import type { CollectionAfterChangeHook, CollectionAfterDeleteHook, CollectionSlug, GlobalAfterChangeHook, GlobalSlug, PayloadRequest } from 'payload'
import type { GezginAlan } from '@/lib/denetim/alan-gezgini'
import { degisenAlanAdlari, gunlukEylemi, type GunlukEylemi } from '@/lib/gunluk'
import { altIstek, esit, type Belge } from '@/lib/yayindaki'
import { istekBilgisiAl, kayitAnahtari, yayindakiOnceAl } from './baglam'

const GUNLUKLE_ATLA = (context: Record<string, unknown>) => !!(context.seed || context.fromJob || context.disableAudit)

function dilOku(req: PayloadRequest): string {
  return req.locale && req.locale !== 'all' ? req.locale : 'tr'
}

function baslikOku(doc: Belge, baslikAlani: string | undefined, yedek: string): string {
  for (const alan of [baslikAlani, 'title', 'name', 'key']) {
    if (!alan) continue
    const d = doc[alan]
    if (typeof d === 'string' && d) return d.slice(0, 200)
    if (d && typeof d === 'object' && typeof (d as Belge).tr === 'string') return String((d as Belge).tr).slice(0, 200)
  }
  return yedek
}

export type GunlukSatiri = {
  action: GunlukEylemi
  entityType: 'collection' | 'global'
  entity: string
  docId?: string
  docTitle?: string
  locale?: string
  changedFields?: string[]
  versionId?: string
}

// Kullanıcı bilgisi `req.user`'dan (zamanlanmış yayında işi kuyruğa alan kullanıcı, `input.user`), yoksa boş.
export async function gunlukYaz(req: PayloadRequest, satir: GunlukSatiri, kullanici?: { id: string | number; name?: string | null; email?: string | null }): Promise<void> {
  try {
    const k = kullanici ?? (req.user && req.user.collection === 'users' ? (req.user as unknown as { id: string | number; name?: string | null; email?: string | null }) : undefined)
    await req.payload.create({
      collection: 'audit-logs',
      data: {
        action: satir.action,
        entityType: satir.entityType,
        entity: satir.entity,
        ...(satir.docId !== undefined ? { docId: satir.docId } : {}),
        ...(satir.docTitle ? { docTitle: satir.docTitle } : {}),
        ...(satir.locale ? { locale: satir.locale } : {}),
        ...(satir.changedFields && satir.changedFields.length > 0 ? { changedFields: satir.changedFields } : {}),
        ...(satir.versionId ? { versionId: satir.versionId } : {}),
        ...(k ? { user: k.id as never, userName: k.name || k.email || String(k.id) } : {}),
      },
      overrideAccess: true,
      req: altIstek(req),
    })
  } catch (hata) {
    req.payload.logger.error(hata, 'Değişiklik günlüğü yazılamadı')
  }
}

async function enSonSurum(req: PayloadRequest, hedef: { koleksiyon: string; id: string | number } | { tekil: string }): Promise<string | undefined> {
  try {
    if ('koleksiyon' in hedef) {
      const r = await req.payload.findVersions({
        collection: hedef.koleksiyon as CollectionSlug,
        where: { parent: { equals: hedef.id } },
        sort: '-updatedAt',
        limit: 1,
        depth: 0,
        overrideAccess: true,
        req: altIstek(req),
      })
      return r.docs[0] ? String((r.docs[0] as { id: string | number }).id) : undefined
    }
    const r = await req.payload.findGlobalVersions({ slug: hedef.tekil as GlobalSlug, sort: '-updatedAt', limit: 1, depth: 0, overrideAccess: true, req: altIstek(req) })
    return r.docs[0] ? String((r.docs[0] as { id: string | number }).id) : undefined
  } catch {
    return undefined
  }
}

const DEGISIKLIK_EYLEMLERI = new Set<GunlukEylemi>(['create', 'update', 'publish', 'unpublish', 'restoreVersion'])

export const gunlukKancasi: CollectionAfterChangeHook = async ({ collection, context, doc, operation, previousDoc, req }) => {
  if (GUNLUKLE_ATLA(context)) return doc
  const istek = istekBilgisiAl(context)
  const once = yayindakiOnceAl(context, kayitAnahtari(collection.slug, doc.id)) ?? yayindakiOnceAl(context, kayitAnahtari(collection.slug, undefined))
  const eylem = gunlukEylemi({
    olusturma: operation === 'create',
    otomatikKayit: istek?.autosave === true,
    taslakKaydi: istek?.draft === true,
    surumGeriYukleme: (context as { isRestoringVersion?: boolean }).isRestoringVersion === true,
    yeniCopte: !!doc.deletedAt,
    oncekiCopte: !!(previousDoc as Belge | undefined)?.deletedAt,
    yeniDurum: doc._status,
    yayindaydi: !!once?.belge && !once.copteydi,
    istenenDurum: doc._status,
  })
  if (!eylem) return doc
  const dil = dilOku(req)
  // Taban: yayındaki sürüm; kayıt hiç yayınlanmadıysa bir önceki sürüm (taslaktaki her kaydın tüm alanları "değişti" görünmesin). Oluşturmada alan listesi yazılmaz.
  const taban = once?.belge ?? (operation === 'update' ? ((previousDoc as Belge | undefined) ?? null) : null)
  const degisen = DEGISIKLIK_EYLEMLERI.has(eylem) && eylem !== 'create' ? degisenAlanAdlari(collection.fields as unknown as GezginAlan[], doc as Belge, taban, dil) : []
  await gunlukYaz(req, {
    action: eylem,
    entityType: 'collection',
    entity: collection.slug,
    docId: String(doc.id),
    docTitle: baslikOku(doc as Belge, collection.admin?.useAsTitle, collection.slug),
    locale: dil,
    changedFields: degisen,
    versionId: await enSonSurum(req, { koleksiyon: collection.slug, id: doc.id }),
  })
  return doc
}

export const tekilGunlukKancasi: GlobalAfterChangeHook = async ({ context, doc, global, previousDoc, req }) => {
  if (GUNLUKLE_ATLA(context)) return doc
  const istek = istekBilgisiAl(context)
  const once = yayindakiOnceAl(context, kayitAnahtari(global.slug, 'tekil'))
  const eylem = gunlukEylemi({
    olusturma: false,
    otomatikKayit: istek?.autosave === true,
    taslakKaydi: istek?.draft === true,
    surumGeriYukleme: (context as { isRestoringVersion?: boolean }).isRestoringVersion === true,
    yeniCopte: false,
    oncekiCopte: false,
    yeniDurum: doc._status,
    yayindaydi: !!once?.belge,
    istenenDurum: doc._status,
  })
  if (!eylem) return doc
  const dil = dilOku(req)
  await gunlukYaz(req, {
    action: eylem,
    entityType: 'global',
    entity: global.slug,
    docTitle: typeof global.label === 'string' ? global.label : global.slug,
    locale: dil,
    changedFields: DEGISIKLIK_EYLEMLERI.has(eylem) ? degisenAlanAdlari(global.fields as unknown as GezginAlan[], doc as Belge, once?.belge ?? ((previousDoc as Belge | undefined) ?? null), dil) : [],
    versionId: await enSonSurum(req, { tekil: global.slug }),
  })
  return doc
}

export const gunlukSilmeKancasi: CollectionAfterDeleteHook = async ({ collection, context, doc, id, req }) => {
  // Acil kaldır kendi `emergencyRemove` satırını yazar.
  if (GUNLUKLE_ATLA(context) || context.emergencyRemove) return doc
  await gunlukYaz(req, {
    action: 'delete',
    entityType: 'collection',
    entity: collection.slug,
    docId: String(id),
    docTitle: baslikOku(doc as Belge, collection.admin?.useAsTitle, collection.slug),
  })
  return doc
}

// Medya taslaksızdır: yükleme, alt metin / odak noktası / fotoğraf sahibi değişikliği, çöpe atma ve geri yükleme. Değişen alanlar önceki satırla karşılaştırılır.
const MEDYA_ALANLARI = ['alt', 'decorative', 'credit', 'focalX', 'focalY', 'filename'] as const

export const medyaGunlukKancasi: CollectionAfterChangeHook = async ({ collection, context, doc, operation, previousDoc, req }) => {
  if (GUNLUKLE_ATLA(context) || context.emergencyRemove) return doc
  const onceki = (previousDoc ?? {}) as Belge
  const eylem = gunlukEylemi({
    olusturma: operation === 'create',
    otomatikKayit: false,
    taslakKaydi: false,
    surumGeriYukleme: false,
    yeniCopte: !!doc.deletedAt,
    oncekiCopte: !!onceki.deletedAt,
    yeniDurum: undefined,
    yayindaydi: false,
    istenenDurum: undefined,
  })
  if (!eylem) return doc
  const degisen = operation === 'create' || eylem === 'update' ? MEDYA_ALANLARI.filter((a) => operation === 'create' || !esit(doc[a], onceki[a])) : []
  if (eylem === 'update' && degisen.length === 0) return doc
  await gunlukYaz(req, {
    action: eylem,
    entityType: 'collection',
    entity: collection.slug,
    docId: String(doc.id),
    docTitle: String(doc.filename ?? doc.id),
    changedFields: degisen.filter((a) => doc[a] !== undefined && doc[a] !== null && doc[a] !== ''),
  })
  return doc
}
