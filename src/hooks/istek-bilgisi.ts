// `beforeOperation`: istek bilgisini bağlama yazar (REST ve Local API'de aynı yerden okunur). Kanca okuma/sayma gibi işlemler ve
// kanca içinden yapılan iç içe çağrılar için de çalışır; bu yüzden yalnızca yazma işlemlerinde ve yalnızca ilk kez yazılır.
import type { CollectionBeforeOperationHook, GlobalBeforeOperationHook } from 'payload'
import { istekBilgisiYaz, type IstekBilgisi } from './baglam'

const YAZMA_ISLEMLERI = new Set(['create', 'update', 'autosave', 'restoreVersion'])

function bilgiOku(args: unknown, req: { query?: Record<string, unknown> }): IstekBilgisi {
  const a = (args ?? {}) as Record<string, unknown>
  const q = req.query ?? {}
  const dogruMu = (d: unknown) => d === true || d === 'true'
  const dil = a.publishSpecificLocale ?? q.publishSpecificLocale
  // Payload da aynısını yapar (`utilities/update.js`: `isSavingDraft = draft && data._status !== 'published'`): panelin toplu yayını
  // `?draft=true` ile `{ _status: 'published' }` gönderir ve GERÇEKTEN yayınlar; bu istek taslak kaydı sayılırsa yenileme ve bildirim atlanırdı.
  const yayinlaniyor = (a.data as { _status?: unknown } | undefined)?._status === 'published'
  return {
    draft: !yayinlaniyor && (dogruMu(a.draft) || dogruMu(q.draft)),
    autosave: dogruMu(a.autosave) || dogruMu(q.autosave),
    ...(typeof dil === 'string' && dil ? { publishSpecificLocale: dil } : {}),
    ...(dogruMu(a.unpublishAllLocales) || dogruMu(q.unpublishAllLocales) ? { unpublishAllLocales: true } : {}),
  }
}

export const istekBilgisiKancasi: CollectionBeforeOperationHook = ({ args, operation, req, context }) => {
  if (YAZMA_ISLEMLERI.has(operation)) istekBilgisiYaz(context, bilgiOku(args, req))
  return args
}

export const istekBilgisiTekilKancasi: GlobalBeforeOperationHook = ({ args, operation, req, context }) => {
  if (YAZMA_ISLEMLERI.has(operation)) istekBilgisiYaz(context, bilgiOku(args, req))
  return args
}
