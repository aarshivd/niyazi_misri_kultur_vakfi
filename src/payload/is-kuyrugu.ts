// Zamanlanmış yayın denetimi (docs/12 → "Zamanlanmış yayın"): Payload'ın `schedulePublish` işi oluşturulurken (`jobs.jobsCollectionOverrides` + `jobs.runHooks: true`) hedef kaydın
// son taslağı bütün dillerde engel kurallarından geçirilir; engel varsa zamanlama reddedilir. Zamanlayan kullanıcının o kaydı yayınlama yetkisi de denetlenir (çevirmen
// zamanlayamaz; editör Görünüm ve düzen gibi yalnızca yöneticinin yazdığı kayıtları zamanlayamaz) ve "zamanlandı" satırı değişiklik günlüğüne yazılır.
// Kanca ASIL kapıdır; ancak Payload'ın zamanlama çekmecesi sunucu hatasını göstermez (her durumda başarı bildirir): okunur ileti için `PublishWithReview` aynı denetimi
// `GET /api/panel/yayin-ozeti` ile tıklama anında önceden yapar.
import { APIError, Forbidden } from 'payload'
import type { CollectionBeforeChangeHook, CollectionConfig, CollectionSlug, GlobalSlug, Payload, PayloadRequest } from 'payload'
import { editorVeyaYoneticiMi } from '@/access/roller'
import { gunlukYaz } from '@/hooks/gunluk'
import { hedefiHazirla } from '@/hooks/kullanim-korumasi'
import { kullanimMesaji } from '@/lib/iliski-mesaji'
import { kullanimlariBul } from '@/lib/iliskiler'
import { altIstek, yayindakiKayit, type Belge } from '@/lib/yayindaki'
import { type Hedef, hedefKur, yayinOzetiHesapla } from './panel-uc-noktalari'

type ZamanlamaGirdisi = {
  type?: string
  doc?: { relationTo?: string; value?: string | number }
  global?: string
  locale?: string
  user?: { relationTo?: string; value?: string | number }
}

type Kullanici = { id: string | number; name?: string | null; email?: string | null; role?: string | null; languages?: string[] | null }

async function kullaniciOku(payload: Payload, ref: ZamanlamaGirdisi['user'], req?: PayloadRequest): Promise<Kullanici | null> {
  if (!ref?.value) return null
  const k = (await payload.findByID({ collection: 'users', id: ref.value, depth: 0, overrideAccess: true, ...(req ? { req: altIstek(req) } : {}) }).catch(() => null)) as Kullanici | null
  return k
}

/**
 * Kullanıcı bu kaydı yayınlayabilir/yayından kaldırabilir mi? Kaydın kendi `access.update` kuralı çalıştırılır (docs/12 → "Roller"): çevirmen yayınlayamaz,
 * Görünüm ve düzen / Diller ve yasal metinler / Arayüz metinleri yalnızca yöneticidir.
 */
export async function yayinYetkisiVarMi(payload: Payload, kullanici: Kullanici, hedef: Hedef, tur: 'publish' | 'unpublish'): Promise<boolean> {
  const erisim = hedef.tur === 'koleksiyon' ? payload.collections[hedef.slug as CollectionSlug]?.config.access?.update : payload.globals.config.find((g) => g.slug === hedef.slug)?.access?.update
  if (!erisim) return true
  const sahteIstek = { user: { ...kullanici, collection: 'users' }, payload, locale: 'tr' } as unknown as PayloadRequest
  const sonuc = await erisim({ req: sahteIstek, id: hedef.tur === 'koleksiyon' ? hedef.id : undefined, data: { _status: tur === 'publish' ? 'published' : 'draft' } } as never)
  return sonuc === true
}

async function baslik(req: PayloadRequest, hedef: Hedef): Promise<string | undefined> {
  try {
    if (hedef.tur === 'tekil') return hedef.slug
    const alan = req.payload.collections[hedef.slug as CollectionSlug]?.config.admin?.useAsTitle
    const belge = (await req.payload.findByID({ collection: hedef.slug as CollectionSlug, id: hedef.id, draft: true, locale: 'tr', fallbackLocale: false, depth: 0, trash: true, overrideAccess: true, req: altIstek(req) })) as unknown as Belge
    const d = alan ? belge[alan] : undefined
    return typeof d === 'string' ? d.slice(0, 200) : undefined
  } catch {
    return undefined
  }
}

export const zamanlamaKancasi: CollectionBeforeChangeHook = async ({ data, operation, req }) => {
  if (operation !== 'create' || (data as { taskSlug?: string }).taskSlug !== 'schedulePublish') return data
  const girdi = ((data as { input?: ZamanlamaGirdisi }).input ?? {}) as ZamanlamaGirdisi
  // Zamanlama iptali ve boş girdi (silme dalı da `queue` çağırır) denetlenmez.
  if (!girdi.doc && !girdi.global) return data
  // Bilinmeyen tür sessizce "yayınla" sayılmaz (iş işleyicisi farklı yorumlayabilirdi).
  if (girdi.type !== 'publish' && girdi.type !== 'unpublish') throw new APIError('Zamanlama türü geçersiz.', 400)
  const tur: 'publish' | 'unpublish' = girdi.type
  const hedef = hedefKur(req.payload, { koleksiyon: girdi.doc?.relationTo, id: girdi.doc?.value, global: girdi.global })
  if (!hedef) throw new APIError('Bu kayıt zamanlanamaz.', 400)

  // Yetki: işi kuyruğa alan kullanıcı (`input.user`; `req.user` bu bağlamda boştur). Kullanıcısız iş sistem işidir (betik).
  const kullanici = await kullaniciOku(req.payload, girdi.user, req)
  if (girdi.user && !kullanici) throw new Forbidden(req.t)
  if (kullanici && !(await yayinYetkisiVarMi(req.payload, kullanici, hedef, tur))) {
    throw new APIError('Bu kaydı yayınlama veya yayından kaldırma yetkiniz yok; zamanlama yapılamaz.', 403)
  }

  if (tur === 'publish') {
    const ozet = await yayinOzetiHesapla(req, hedef, { tamErisim: true })
    if (!ozet) throw new APIError('Kayıt bulunamadı.', 404)
    const engeller = ozet.diller
      .filter((d) => !girdi.locale || d.dil === girdi.locale)
      .flatMap((d) => d.bulgular.filter((b) => b.seviye === 'engel'))
      .map((b) => b.mesaj)
    if (engeller.length > 0) throw new APIError(`Bu kayıt şu an yayınlanamaz: ${engeller.slice(0, 3).join(' ')}`, 400)
  } else if (hedef.tur === 'koleksiyon') {
    // Yayından kaldırma zamanlaması da kullanılan kaydı kaldıramaz (çalışma anında kanca zaten reddederdi; erken ve okunur hata).
    const belge = await yayindakiKayit({ payload: req.payload, req }, hedef.slug, hedef.id)
    if (belge) {
      const kullanimlar = await kullanimlariBul(req.payload, hedefiHazirla(hedef.slug, { ...belge, id: hedef.id }), req)
      if (kullanimlar.length > 0) {
        const etiket = req.payload.collections[hedef.slug as CollectionSlug]?.config.labels?.singular
        throw new APIError(kullanimMesaji(typeof etiket === 'string' ? etiket.toLocaleLowerCase('tr') : hedef.slug, 'yayindan-kaldir', kullanimlar), 400)
      }
    }
  }

  await gunlukYaz(
    req,
    {
      action: 'schedule',
      entityType: hedef.tur === 'koleksiyon' ? 'collection' : 'global',
      entity: hedef.slug,
      ...(hedef.tur === 'koleksiyon' ? { docId: hedef.id } : {}),
      docTitle: await baslik(req, hedef),
      ...(girdi.locale ? { locale: girdi.locale } : {}),
    },
    kullanici ?? undefined,
  )
  return data
}

// `jobs.jobsCollectionOverrides`: varsayılan iş koleksiyonunu korur, `beforeChange` zincirine zamanlama kancasını ekler.
export function isKuyruguGecersizKilma({ defaultJobsCollection }: { defaultJobsCollection: CollectionConfig }): CollectionConfig {
  return {
    ...defaultJobsCollection,
    hooks: {
      ...defaultJobsCollection.hooks,
      beforeChange: [...(defaultJobsCollection.hooks?.beforeChange ?? []), zamanlamaKancasi],
    },
  }
}

// Panelin "schedule-publish" sunucu işlevi için yetki katmanı (docs/12): yönetici ve editör dışındakiler zamanlayamaz; zamanlamayı iptal etmek de o kaydı yayınlama
// yetkisi ister (Payload işlevi iptalde yetki denetlemez). Zamanlama oluşturma yetkisi ve engel denetimi iş kuyruğu kancasındadır.
export async function zamanlamaIptalYetkisi(req: PayloadRequest, isKimligi: string | number): Promise<void> {
  if (!editorVeyaYoneticiMi(req)) throw new Forbidden(req.t)
  const is = (await req.payload.findByID({ collection: 'payload-jobs', id: isKimligi, depth: 0, overrideAccess: true }).catch(() => null)) as { input?: ZamanlamaGirdisi } | null
  const girdi = is?.input
  if (!girdi) return
  const hedef = hedefKur(req.payload, { koleksiyon: girdi.doc?.relationTo, id: girdi.doc?.value, global: girdi.global as GlobalSlug | undefined })
  const kullanici = req.user as unknown as Kullanici | null
  if (!hedef || !kullanici) return
  if (!(await yayinYetkisiVarMi(req.payload, kullanici, hedef, girdi.type === 'unpublish' ? 'unpublish' : 'publish'))) throw new Forbidden(req.t)
}
