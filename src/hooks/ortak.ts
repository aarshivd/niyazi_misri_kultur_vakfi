// Ortak alan kancaları: arama metni, çeviri durumu, yayın tarihi (docs/06 → "Ortak kurallar").
import type { CollectionBeforeChangeHook, GlobalBeforeChangeHook } from 'payload'
import { now } from '@/lib/now'
import { taslakGeriYuklemeMi } from './baglam'
import { aramaMetni, yerTutucuMu } from '@/lib/normalize'
import { gunDegeri, istanbulGunu } from '@/lib/tarih'

type Veri = Record<string, unknown>

// `searchText` ("arama metni"): başlık/ad/özet alanlarından Türkçe duyarsız normalleştirilmiş metin. Kısmi güncellemede (örn. yalnızca
// `slug`) arama metni silinmesin diye mevcut belgeyle birleştirilir. Yalnızca tek dil yazılırken çalışır (`locale: 'all'` yazımında atlanır).
// `[Mahalle]` gibi yer tutucu parçalar aranmaz: yoksa "mahalle" sorgusu yer tutucusu dolmamış her medreseyi getirirdi.
export function aramaMetniKancasi(kaynaklar: (belge: Veri) => unknown[]): CollectionBeforeChangeHook {
  return ({ data, originalDoc, req }) => {
    if ((req.locale as string) === 'all') return data
    const birlesik: Veri = { ...(originalDoc as Veri | undefined), ...(data as Veri) }
    const parcalar = kaynaklar(birlesik).filter((p): p is string => typeof p === 'string' && p !== '' && !yerTutucuMu(p))
    ;(data as Veri).searchText = aramaMetni(parcalar.join(' '))
    return data
  }
}

// Türkçe kayıt oluşturulunca Türkçe için `tamam` yapılır (kaynak dil). Başka bir değer bilinçli verilmişse dokunulmaz.
function turkceTamamla(veri: Veri, dil: string | undefined): void {
  if (dil && dil !== 'tr') return
  if (veri.translationStatus === undefined || veri.translationStatus === null || veri.translationStatus === 'eksik') {
    veri.translationStatus = 'tamam'
  }
}

export const ceviriDurumuKancasi: CollectionBeforeChangeHook = ({ data, operation, req }) => {
  if (operation === 'create') turkceTamamla(data as Veri, req.locale ?? undefined)
  return data
}

export const ceviriDurumuTekilKancasi: GlobalBeforeChangeHook = ({ data, originalDoc, req }) => {
  const mevcut = (originalDoc as Veri | undefined)?.translationStatus
  const veri = data as Veri
  if (veri.translationStatus === undefined && mevcut && mevcut !== 'eksik') return data
  turkceTamamla(veri, req.locale ?? undefined)
  return data
}

// `publishedAt` ("Yayın tarihi"): yayınlanınca boşsa bugün (İstanbul günü).
export const yayinTarihiKancasi: CollectionBeforeChangeHook = ({ context, data, originalDoc }) => {
  const veri = data as Veri
  if (veri._status !== 'published' || taslakGeriYuklemeMi(context)) return data
  const var_ = veri.publishedAt ?? (originalDoc as Veri | undefined)?.publishedAt
  if (!var_) veri.publishedAt = gunDegeri(istanbulGunu(now()))
  return data
}
