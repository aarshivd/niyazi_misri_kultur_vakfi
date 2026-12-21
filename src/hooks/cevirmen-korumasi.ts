// Çevirmen korumaları (docs/12 → "Roller", "Geri alma"). Erişim fonksiyonları (`access/icerik.ts`) çevirmene yayını kapatır; bu kancalar
// erişimin yetmediği durumları ikinci kez denetler:
//  - çevirmen `_status: 'published'` yazamaz (tekil kayıtta form yetkisi `_status`'a bakmadığı için asıl denetim burasıdır),
//  - çöpe atamaz, çöpten geri yükleyemez (`deletedAt` değişimi),
//  - dizi/blok satırı ekleyip çıkaramaz (yapı yerelleştirilmemiştir; çeviri yalnızca mevcut satırların metnidir),
//  - sürüm geri yükleyemez.
import { APIError } from 'payload'
import type {
  CollectionBeforeChangeHook,
  CollectionBeforeOperationHook,
  GlobalBeforeChangeHook,
  GlobalBeforeOperationHook,
} from 'payload'
import { cevirmenMi } from '@/access/roller'

type Veri = Record<string, unknown>

function yasak(mesaj: string): APIError {
  return new APIError(mesaj, 403)
}

function yapiKorumasi(alanlar: readonly { name?: string; type: string }[], veri: Veri, onceki: Veri | undefined): void {
  for (const alan of alanlar) {
    if (!alan.name || (alan.type !== 'array' && alan.type !== 'blocks')) continue
    const yeni = veri[alan.name]
    if (!Array.isArray(yeni)) continue
    const eski = onceki?.[alan.name]
    const eskiSayi = Array.isArray(eski) ? eski.length : 0
    if (yeni.length !== eskiSayi) {
      throw yasak('Çevirmen satır ekleyemez veya silemez; yalnızca mevcut satırların metnini çevirebilir.')
    }
  }
}

export const cevirmenKorumasiKancasi: CollectionBeforeChangeHook = ({ collection, data, originalDoc, req }) => {
  if (!cevirmenMi(req)) return data
  const veri = data as Veri
  const onceki = originalDoc as Veri | undefined
  if (veri._status === 'published') throw yasak('Çevirmen yayınlayamaz; çeviriyi taslak olarak kaydedin, editör yayınlar.')
  if (veri.deletedAt !== undefined && (veri.deletedAt ?? null) !== (onceki?.deletedAt ?? null)) {
    throw yasak('Çevirmen kaydı çöp kutusuna atamaz veya çöp kutusundan geri yükleyemez.')
  }
  yapiKorumasi(collection.fields as never, veri, onceki)
  return data
}

export const cevirmenKorumasiTekilKancasi: GlobalBeforeChangeHook = ({ global, data, originalDoc, req }) => {
  if (!cevirmenMi(req)) return data
  const veri = data as Veri
  if (veri._status === 'published') throw yasak('Çevirmen yayınlayamaz; çeviriyi taslak olarak kaydedin, editör yayınlar.')
  yapiKorumasi(global.fields as never, veri, originalDoc as Veri | undefined)
  return data
}

// Sürüm geri yükleme (`beforeOperation`, `operation: 'restoreVersion'`): kanca `draft` değerini değiştiremez, yalnızca reddedebilir.
// Payload 3.92'nin "Geri yükle" düğmesi öntanımlı olarak YAYINLAR; yayımlanmış bir sürüm yalnızca "Taslak olarak geri yükle" ile gelir.
const GERI_YUKLEME_MESAJI = "Sürümü 'Taslak olarak geri yükle' ile geri getirin; önizleyip yayınlayın."

export const surumGeriYuklemeKancasi: CollectionBeforeOperationHook = async ({ args, operation, req, collection }) => {
  if (operation !== 'restoreVersion') return args
  if (cevirmenMi(req)) throw yasak('Çevirmen sürüm geri yükleyemez.')
  const a = args as { id?: string | number; draft?: boolean }
  if (a.draft !== true && a.id !== undefined) {
    const surum = (await req.payload.findVersionByID({
      collection: collection.slug as never,
      id: String(a.id),
      depth: 0,
      overrideAccess: true,
      req,
    })) as { version?: { _status?: string } } | null
    if (surum?.version?._status === 'published') throw new APIError(GERI_YUKLEME_MESAJI, 400)
  }
  return args
}

export const surumGeriYuklemeTekilKancasi: GlobalBeforeOperationHook = async ({ args, operation, req, global }) => {
  if (operation !== 'restoreVersion') return args
  if (cevirmenMi(req)) throw yasak('Çevirmen sürüm geri yükleyemez.')
  const a = args as { id?: string | number; draft?: boolean }
  if (a.draft !== true && a.id !== undefined) {
    const surum = (await req.payload.findGlobalVersionByID({
      slug: global.slug as never,
      id: String(a.id),
      depth: 0,
      overrideAccess: true,
      req,
    })) as { version?: { _status?: string } } | null
    if (surum?.version?._status === 'published') throw new APIError(GERI_YUKLEME_MESAJI, 400)
  }
  return args
}
