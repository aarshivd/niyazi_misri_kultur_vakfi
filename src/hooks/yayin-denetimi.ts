// Yayın denetimi (docs/12 → "Korumalar"): kural motoru (lib/denetim/motor.ts) `_status: 'published'` iken engel bulgularını ValidationError olarak fırlatır; taslak ve
// otomatik kayıtta doğrulama yoktur. Payload 3.92 yalnızca isteğin dilindeki alanları doğrular; bu yüzden motor son taslağı `locale: 'all'` ile okuyup kuralları HER DİL için
// uygular ("Yayınla" bütün dillerdeki taslakları birlikte yayınlar); hata dili adıyla verilir. "Yalnızca bu dilde yayınla" seçildiyse yalnızca o dil denetlenir.
//
// Her kayıtta (taslak ve otomatik kayıt dahil) en yüksek seviye `reviewStatus`'a yazılır: liste sütunu, "Sorun var" süzgeci ve Site durumu bunu kullanır.
// Engelin yayında olması gerekmez; yalnızca yayın reddedilir. Atlananlar:
//  - `context.seed`: engeller atlanır, sınır dışı değerler raporlanır.
//  - `context.fromJob`: işler (bildirim işareti gibi) yayındaki kaydı günceller; eski bir kural ihlali bunları düşürmesin (yayın reddi yalnızca panel/API yayınında).
//  - taslak geri yükleme: sonuç taslaktır; yayınlarken denetlenir.
import { ValidationError } from 'payload'
import type { CollectionBeforeChangeHook, GlobalBeforeChangeHook } from 'payload'
import type { GezginAlan } from '@/lib/denetim/alan-gezgini'
import { enYuksekSeviye } from '@/lib/denetim/motor'
import type { Belge, Bulgu } from '@/lib/denetim/tipler'
import { istekBilgisiAl, kayitAnahtari, taslakGeriYuklemeMi, yayindakiOnceAl } from './baglam'
import { kayitBulgulari } from './denetim-sunucu'

function etkinDil(req: { locale?: string | null }): string {
  return req.locale && req.locale !== 'all' ? req.locale : 'tr'
}

function raporla(req: { payload: { logger: { warn: (m: string) => void } } }, context: Record<string, unknown>, bulgular: Bulgu[], kayit: string): void {
  const rapor = context.seedRapor as string[] | undefined
  for (const b of bulgular) {
    const satir = `${kayit} · ${b.alan ?? ''}: ${b.mesaj}`
    if (rapor) rapor.push(satir)
    else req.payload.logger.warn(`Seed sınır dışı değer: ${satir}`)
  }
}

function sonuc(bulgular: Bulgu[]): { engeller: Bulgu[]; durum: 'temiz' | 'uyari' | 'engel' } {
  return { engeller: bulgular.filter((b) => b.seviye === 'engel'), durum: enYuksekSeviye(bulgular) }
}

export const yayinDenetimiKancasi = (): CollectionBeforeChangeHook =>
  async ({ collection, context, data, originalDoc, req }) => {
    const veri = data as Belge
    const id = (originalDoc as Belge | undefined)?.id as string | number | undefined
    const once = yayindakiOnceAl(context, kayitAnahtari(collection.slug, id))
    const yalnizcaBuDil = istekBilgisiAl(context)?.publishSpecificLocale !== undefined
    const bulgular = await kayitBulgulari({
      req,
      hedef: { tur: 'koleksiyon', slug: collection.slug, ...(id !== undefined ? { id } : {}) },
      alanlar: collection.fields as unknown as GezginAlan[],
      veri,
      birlesikVeri: { ...(originalDoc as Belge | undefined), ...veri },
      yayindaki: once?.belge ?? null,
      dil: etkinDil(req),
      digerDiller: !yalnizcaBuDil,
    })
    const { engeller, durum } = sonuc(bulgular)
    veri.reviewStatus = durum
    if (veri._status !== 'published' || engeller.length === 0 || taslakGeriYuklemeMi(context) || context.fromJob) return data
    if (context.seed) {
      raporla(req, context as Record<string, unknown>, engeller, `${collection.slug}:${String(veri.slug ?? id ?? 'yeni')}`)
      return data
    }
    throw new ValidationError({
      collection: collection.slug,
      errors: engeller.map((b) => ({ message: b.mesaj + (b.oneri ? ` ${b.oneri}` : ''), path: b.alan ?? '' })),
      req,
    })
  }

export const tekilYayinDenetimiKancasi = (): GlobalBeforeChangeHook =>
  async ({ global, context, data, originalDoc, req }) => {
    const veri = data as Belge
    const once = yayindakiOnceAl(context, kayitAnahtari(global.slug, 'tekil'))
    const yalnizcaBuDil = istekBilgisiAl(context)?.publishSpecificLocale !== undefined
    const bulgular = await kayitBulgulari({
      req,
      hedef: { tur: 'tekil', slug: global.slug },
      alanlar: global.fields as unknown as GezginAlan[],
      veri,
      birlesikVeri: { ...(originalDoc as Belge | undefined), ...veri },
      yayindaki: once?.belge ?? null,
      dil: etkinDil(req),
      digerDiller: !yalnizcaBuDil,
    })
    const { engeller, durum } = sonuc(bulgular)
    veri.reviewStatus = durum
    if (veri._status !== 'published' || engeller.length === 0 || context.fromJob) return data
    if (context.seed) {
      raporla(req, context as Record<string, unknown>, engeller, global.slug)
      return data
    }
    throw new ValidationError({
      global: global.slug,
      errors: engeller.map((b) => ({ message: b.mesaj + (b.oneri ? ` ${b.oneri}` : ''), path: b.alan ?? '' })),
      req,
    })
  }
