// Kısa ad (adres) alanları ve kancası (docs/06 → "Ortak kurallar" `slug`; docs/12 → "Adres değişince eski bağlantılar çalışır").
//  - Kısa ad başlıktan YALNIZCA kayıt yayında değilken ve alan boşsa (veya önceki otomatik değeri taşıyorsa) üretilir; elle yazılan ad ezilmez.
//  - Yayınlanırken kısa ad yayındaki kısa addan farklıysa yayındaki ad `previousSlugs`'a eklenir (yarım taslak adlar eklenmez).
//  - Kısa ad çöp kutusundaki kayıtların ve başka kayıtların eski adresleriyle çakışamaz.
import type { CollectionBeforeChangeHook, Field } from 'payload'
import { ValidationError } from 'payload'
import { kisaAdAyrilmisMi } from '@/lib/adresler'
import { ESKI_ADRES_SINIRI } from '@/lib/icerik-sinirlari'
import { kisaAd, kisaAdGecerliMi } from '@/lib/normalize'
import { kayitAnahtari, taslakGeriYuklemeMi, yayindakiOnceAl } from './baglam'

const EN_FAZLA_ESKI_ADRES = ESKI_ADRES_SINIRI

export function kisaAdAlanlari(secenek: { oncekiler: boolean }): Field[] {
  const alanlar: Field[] = [
    {
      name: 'slug',
      label: 'Kısa ad (adres)',
      type: 'text',
      unique: true,
      index: true,
      admin: {
        position: 'sidebar',
        description:
          'Sayfanın internet adresinde görünür (küçük harf, rakam ve tire). Başlıktan otomatik üretilir; yayınlandıktan sonra yalnızca elle değişir, eski bağlantılar yeni adrese yönlendirilir.',
      },
    },
  ]
  if (secenek.oncekiler) {
    alanlar.push({
      name: 'previousSlugs',
      label: 'Eski kısa adlar',
      type: 'array',
      maxRows: EN_FAZLA_ESKI_ADRES,
      admin: { hidden: true },
      fields: [{ name: 'slug', type: 'text', required: true }],
    })
  }
  return alanlar
}

type Belge = Record<string, unknown> & { id?: string | number; slug?: string; previousSlugs?: { slug: string }[] }

export function kisaAdKancasi(secenek: { kaynak: string; oncekiler: boolean; ayrilmis?: boolean }): CollectionBeforeChangeHook {
  return async ({ collection, context, data, originalDoc, req }) => {
    const eski = originalDoc as Belge | undefined
    const yeni = data as Belge
    const once = yayindakiOnceAl(context, kayitAnahtari(collection.slug, eski?.id))
    const yayinda = !!once?.belge

    // 1) Başlıktan otomatik üretim (yalnızca Türkçe kaynak dilde ve yayında değilken).
    const dilTr = !req.locale || req.locale === 'tr' || (req.locale as string) === 'all'
    const baslik = (yeni[secenek.kaynak] ?? eski?.[secenek.kaynak]) as string | undefined
    const eskiBaslik = eski?.[secenek.kaynak] as string | undefined
    const mevcut = yeni.slug !== undefined ? yeni.slug : eski?.slug
    const otomatik = !mevcut || mevcut === kisaAd(typeof eskiBaslik === 'string' ? eskiBaslik : '')
    if (otomatik && !yayinda && dilTr && typeof baslik === 'string') {
      const aday = kisaAd(baslik)
      if (aday) yeni.slug = aday
    }

    const son = (yeni.slug !== undefined ? yeni.slug : eski?.slug) || undefined
    if (yeni.slug === '') delete yeni.slug

    // 2) Biçim, ayrılmış ad ve çakışma (yalnızca ad değiştiyse).
    if (son && son !== eski?.slug) {
      const hata = (mesaj: string) => new ValidationError({ collection: collection.slug, errors: [{ message: mesaj, path: 'slug' }], req })
      if (!kisaAdGecerliMi(son)) {
        throw hata('Kısa ad yalnızca küçük harf, rakam ve tek tire içerebilir (örn. yaz-okulu).')
      }
      if (secenek.ayrilmis && kisaAdAyrilmisMi(son)) {
        throw hata(`"${son}" kısa adı sitenin kendi sayfalarına ayrılmıştır; başka bir ad seçin.`)
      }
      const kendisi = eski?.id !== undefined ? [{ id: { not_equals: eski.id } }] : []
      const ayni = await req.payload.find({
        collection: collection.slug as never,
        where: { and: [{ slug: { equals: son } }, ...kendisi] } as never,
        trash: true,
        limit: 1,
        depth: 0,
        overrideAccess: true,
        req,
        select: { slug: true, deletedAt: true, [secenek.kaynak]: true } as never,
      })
      const bulunan = ayni.docs[0] as Belge | undefined
      if (bulunan) {
        const ad = typeof bulunan[secenek.kaynak] === 'string' ? ` "${bulunan[secenek.kaynak] as string}"` : ''
        throw hata(
          bulunan.deletedAt
            ? `Bu kısa ad çöp kutusundaki${ad} kaydında kullanılıyor; o kaydı geri yükleyin veya kalıcı silin.`
            : `Bu kısa ad${ad} kaydında kullanılıyor; başka bir ad seçin.`,
        )
      }
      if (secenek.oncekiler) {
        const eskiAdres = await req.payload.find({
          collection: collection.slug as never,
          where: { and: [{ 'previousSlugs.slug': { equals: son } }, ...kendisi] } as never,
          trash: true,
          limit: 1,
          depth: 0,
          overrideAccess: true,
          req,
          select: { slug: true } as never,
        })
        if (eskiAdres.docs[0]) {
          throw hata('Bu kısa ad başka bir kaydın eski adresi olarak ayrılmış; eski bağlantılar o kayda yönlendiriliyor. Başka bir ad seçin.')
        }
      }
    }

    // 3) Yayınlanırken yayındaki ad değiştiyse eski adres listesine ekle.
    if (secenek.oncekiler) {
      const liste = [...(((yeni.previousSlugs ?? eski?.previousSlugs) as { slug: string }[] | undefined) ?? [])]
      let degisti = false
      const yayindakiAd = typeof once?.belge?.slug === 'string' ? once.belge.slug : undefined
      // Taslak geri yükleme yayınlamak değildir: yayındaki ad eski adres listesine eklenmez.
      if (yeni._status === 'published' && !taslakGeriYuklemeMi(context) && yayindakiAd && son && yayindakiAd !== son && !liste.some((l) => l.slug === yayindakiAd)) {
        liste.push({ slug: yayindakiAd })
        degisti = true
      }
      // Kayıt eski adına geri dönerse o ad listeden çıkar.
      const temiz = liste.filter((l) => l.slug !== son)
      if (temiz.length !== liste.length) degisti = true
      if (degisti) yeni.previousSlugs = temiz.slice(-EN_FAZLA_ESKI_ADRES)
    }
    return yeni
  }
}
