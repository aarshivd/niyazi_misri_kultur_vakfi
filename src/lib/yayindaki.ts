// "Değişti" yayındaki sürüme göredir (docs/12 → "Taslak, sürüm ve otomatik kayıt"). Payload 3.92 kancalara `originalDoc` olarak
// son TASLAĞI verir; otomatik kayıt yeni değeri önceden yazar. Bu yüzden koşullu engeller, `previousSlugs` ve günlük kaydın
// yayındaki sürümüyle karşılaştırılır. Hiç yayınlanmamış (veya yayından kaldırılmış) kayıtta her alan değişmiş sayılır.
import type { CollectionSlug, GlobalSlug, Payload, PayloadRequest } from 'payload'

export type Belge = Record<string, unknown>

type Okuma = { payload: Pick<Payload, 'findByID' | 'findGlobal'>; req?: PayloadRequest }

// ÖNEMLİ: Local API, kendisine verilen `req` nesnesinin `locale` / `fallbackLocale` alanlarını OKUMA seçeneklerine göre DEĞİŞTİRİR.
// Bir kanca içinden `locale: 'all'` ile okurken işlemin kendi `req`'i verilirse sonraki kancalar ve kayıt `all` diliyle çalışır ve yazım
// kaybolur. Bu yüzden dili değişen okumalarda yalnızca işlem kimliğini (aynı veritabanı işlemi) taşıyan ayrı bir istek nesnesi verilir.
export function altIstek(req?: PayloadRequest): Partial<PayloadRequest> | undefined {
  return req ? { transactionID: req.transactionID } : undefined
}

// Yayındaki sürüm: `draft: false` ana satırı döndürür; `_status` 'published' değilse kayıt yayında değildir (null).
export async function yayindakiKayit(
  { payload, req }: Okuma,
  koleksiyon: string,
  id: string | number,
): Promise<Belge | null> {
  try {
    const belge = (await payload.findByID({
      collection: koleksiyon as CollectionSlug,
      id,
      draft: false,
      locale: 'all',
      fallbackLocale: false,
      depth: 0,
      trash: true,
      overrideAccess: true,
      disableErrors: true,
      ...(req ? { req: altIstek(req) } : {}),
    })) as unknown as Belge | null
    return belge && belge._status === 'published' ? belge : null
  } catch {
    return null
  }
}

export async function yayindakiTekil({ payload, req }: Okuma, tekil: string): Promise<Belge | null> {
  try {
    const belge = (await payload.findGlobal({
      slug: tekil as GlobalSlug,
      draft: false,
      locale: 'all',
      fallbackLocale: false,
      depth: 0,
      overrideAccess: true,
      ...(req ? { req: altIstek(req) } : {}),
    })) as unknown as Belge | null
    return belge && belge._status === 'published' ? belge : null
  } catch {
    return null
  }
}

// Derin eşitlik (anahtar sırasından bağımsız). Tarih dizgeleri ve sayılar olduğu gibi karşılaştırılır.
export function esit(a: unknown, b: unknown): boolean {
  if (a === b) return true
  if (a === null || b === null || a === undefined || b === undefined) return (a ?? null) === (b ?? null)
  if (typeof a !== typeof b) return false
  if (Array.isArray(a) || Array.isArray(b)) {
    if (!Array.isArray(a) || !Array.isArray(b) || a.length !== b.length) return false
    return a.every((x, i) => esit(x, b[i]))
  }
  if (typeof a === 'object' && typeof b === 'object') {
    const ao = a as Record<string, unknown>
    const bo = b as Record<string, unknown>
    const anahtarlar = new Set([...Object.keys(ao), ...Object.keys(bo)])
    for (const k of anahtarlar) if (!esit(ao[k], bo[k])) return false
    return true
  }
  return false
}

// Satır kimlikleri (`id`) her kaydedişte değişebilir; "değişti" karşılaştırmasında yok sayılır.
export function kimliksiz(deger: unknown): unknown {
  if (Array.isArray(deger)) return deger.map(kimliksiz)
  if (deger && typeof deger === 'object') {
    return Object.fromEntries(
      Object.entries(deger as Record<string, unknown>)
        .filter(([k]) => k !== 'id')
        .map(([k, v]) => [k, kimliksiz(v)]),
    )
  }
  return deger
}

// Alan yayındaki sürüme göre değişti mi? `yayindaki` null ise (hiç yayınlanmamış) her alan değişmiş sayılır.
export function degistiMi(alan: string, yeni: Belge, yayindaki: Belge | null): boolean {
  if (!yayindaki) return true
  return !esit(kimliksiz(yeni[alan]), kimliksiz(yayindaki[alan]))
}

export function degisenAlanlar(yeni: Belge, yayindaki: Belge | null, alanlar: readonly string[]): string[] {
  return alanlar.filter((alan) => degistiMi(alan, yeni, yayindaki))
}
