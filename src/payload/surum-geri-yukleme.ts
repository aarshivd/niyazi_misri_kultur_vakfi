// Sürüm geri yükleme (docs/12 → "Sürümler"): Payload 3.92'nin sürüm ekranındaki "Geri yükle" düğmesi
//  - koleksiyonda ana satırı sürümle EZER; taslak bir sürüm geri yüklenince kayıt fiilen yayından kalkar,
//  - tekil kayıtta (Görünüm ve düzen, Site ayarları…) "taslak olarak geri yükle" seçeneği hiç sunulmaz ve geri yükleme ana satırı yine ezer;
//    yayımlanmamış ana satır sitede "yok" sayılır (`queries.ts` null döner, site varsayılana düşer).
// Bu yüzden iki POST `/versions/:id` uç noktası Payload'ınkinin ÖNÜNE geçer (özel uç noktalar önce eşleşir):
//  - koleksiyon: yayımlanmış sürümün düz geri yüklemesi `surumGeriYuklemeKancasi` ile reddedilir (400); taslak sürümün düz geri yüklemesi "taslak olarak geri yükleme"ye çevrilir
//    (ana satıra dokunulmaz, yeni taslak sürüm yazılır),
//  - tekil kayıt: ana satıra dokunulmaz; sürümün içeriği (yayımlanmış olsa da) yeni bir TASLAK sürüm olarak yazılır. Tekil kayıtta "taslak olarak geri yükle" düğmesi
//    olmadığından düz isteği reddetmek hiçbir sürümün geri getirilememesi demek olurdu.
// Önizleyip "Yayınla" demeden hiçbir geri yükleme sitede görünmez.
import { APIError, Forbidden, restoreVersionOperation } from 'payload'
import type { CollectionSlug, Endpoint, GlobalSlug, PayloadRequest } from 'payload'
import { cevirmenMi, editorVeyaYoneticiMi } from '@/access/roller'
import { gunlukYaz } from '@/hooks/gunluk'
import { altIstek } from '@/lib/yayindaki'
import { PANEL_METINLERI } from '@/panel/metinler'
import { yayinYetkisiVarMi } from './is-kuyrugu'
import { hedefKur, kimlikGecerli } from './panel-uc-noktalari'

const yanit = (govde: unknown) => Response.json(govde, { status: 200, headers: { 'Cache-Control': 'no-store' } })

export const koleksiyonSurumGeriYuklemeUcNoktasi: Endpoint = {
  path: '/versions/:id',
  method: 'post',
  handler: async (req) => {
    const slug = String(req.routeParams?.collection ?? '')
    const id = String(req.routeParams?.id ?? '')
    const koleksiyon = req.payload.collections[slug as CollectionSlug]
    if (!koleksiyon || !id || !kimlikGecerli(id)) throw new APIError(PANEL_METINLERI.uc.hedefGecersiz, 400)
    const sorgu = req.searchParams
    let taslak = sorgu.get('draft') === 'true'
    let cevrildi = false
    if (!taslak) {
      const surum = (await req.payload.findVersionByID({ collection: slug as CollectionSlug, id, depth: 0, overrideAccess: true, req: altIstek(req) }).catch(() => null)) as { version?: { _status?: string } } | null
      // Yayımlanmış sürümün düz geri yüklemesi reddedilir (kanca); taslak sürümünki taslak olarak geri yüklenir.
      if (surum?.version?._status === 'draft') {
        taslak = true
        cevrildi = true
      }
    }
    // Çöp kutusundaki kaydın sürümü, kayıt geri yüklenmeden geri yüklenemez (docs/12 → "Geri alma").
    const surumKaydi = (await req.payload.findVersionByID({ collection: slug as CollectionSlug, id, depth: 0, overrideAccess: true, req: altIstek(req) }).catch(() => null)) as { parent?: string | number | { id: string | number } } | null
    if (!surumKaydi) throw new APIError(PANEL_METINLERI.uc.bulunamadi, 404)
    const ustId = typeof surumKaydi.parent === 'object' && surumKaydi.parent !== null ? surumKaydi.parent.id : surumKaydi.parent
    if (ustId !== undefined) {
      const ust = (await req.payload.findByID({ collection: slug as CollectionSlug, id: ustId, depth: 0, trash: true, overrideAccess: true, req: altIstek(req) }).catch(() => null)) as { deletedAt?: string | null } | null
      if (ust?.deletedAt) throw new APIError(PANEL_METINLERI.surumGeriYukleme.copteki, 400)
    }
    const depth = sorgu.get('depth')
    const sonuc = await restoreVersionOperation({
      id,
      collection: koleksiyon,
      ...(depth !== null && Number.isFinite(Number(depth)) ? { depth: Number(depth) } : {}),
      draft: taslak,
      req,
    })
    return yanit({ ...sonuc, message: cevrildi || taslak ? PANEL_METINLERI.surumGeriYukleme.taslakOlarak : req.t('version:restoredSuccessfully') })
  },
}

export const tekilSurumGeriYuklemeUcNoktasi: Endpoint = {
  path: '/versions/:id',
  method: 'post',
  handler: async (req) => {
    const slug = String(req.routeParams?.global ?? '')
    const id = String(req.routeParams?.id ?? '')
    const hedef = hedefKur(req.payload, { global: slug })
    if (!hedef || !id || !kimlikGecerli(id)) throw new APIError(PANEL_METINLERI.uc.hedefGecersiz, 400)
    if (!req.user) throw new Forbidden(req.t)
    if (cevirmenMi(req) || !editorVeyaYoneticiMi(req)) throw new APIError(PANEL_METINLERI.surumGeriYukleme.cevirmen, 403)
    if (!(await yayinYetkisiVarMi(req.payload, req.user as never, hedef, 'unpublish'))) throw new Forbidden(req.t)

    const { docs } = await req.payload.db.findGlobalVersions({ global: slug as GlobalSlug, limit: 1, where: { id: { equals: id } }, req: altIstek(req) })
    const ham = docs?.[0] as { createdAt?: string; version: Record<string, unknown> } | undefined
    if (!ham) throw new APIError(PANEL_METINLERI.uc.bulunamadi, 404)
    // Yayımlanmış sürüm yalnızca "Taslak olarak geri yükle" ile gelirdi; tekil kayıtta düğme olmadığından düz istek de taslak yazar. Düz istek reddedilmez,
    // çünkü aksi hâlde tekil kayıtta hiçbir sürüm geri getirilemezdi; ana satır hiçbir durumda ezilmez.
    const simdi = new Date().toISOString()
    const yeni = await req.payload.db.createGlobalVersion({
      autosave: false,
      createdAt: ham.createdAt ? new Date(ham.createdAt).toISOString() : simdi,
      globalSlug: slug as GlobalSlug,
      req: altIstek(req),
      updatedAt: simdi,
      versionData: { ...ham.version, _status: 'draft', globalType: slug, updatedAt: simdi },
    })
    await gunlukYaz(req, { action: 'restoreVersion', entityType: 'global', entity: slug, versionId: String((yeni as { id?: string | number }).id ?? '') })
    return yanit({ message: PANEL_METINLERI.surumGeriYukleme.taslakOlarak })
  },
}

export type { PayloadRequest }
