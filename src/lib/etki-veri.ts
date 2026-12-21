// Yenileme etkisini hesaplamak için ilgili kayıtları okur (docs/06 → "Yenileme tablosu"): kayıt programına/iletişim noktasına bağlı
// duyurular ve ders/duyuru listesi bloğu taşıyan Sayfalar kayıtları. Okuma başarısız olursa `belirsiz` işaretlenir ve bütün sayfalar
// yenilenir (eksik yenileme eski içeriğin sitede kalması demektir; fazla yenileme yalnızca biraz yavaşlıktır).
import type { CollectionSlug, GlobalSlug, Payload, PayloadRequest } from 'payload'
import type { EtkiHedefi, EtkiVeri } from './etki'
import type { Belge } from './yayindaki'

type Okuyucu = { payload: Payload; req?: PayloadRequest }

async function slugler(
  { payload, req }: Okuyucu,
  koleksiyon: string,
  where: Record<string, unknown>,
): Promise<string[]> {
  const sonuc = await payload.find({
    collection: koleksiyon as CollectionSlug,
    where: { and: [{ _status: { equals: 'published' } }, where] } as never,
    depth: 0,
    limit: 200,
    pagination: false,
    overrideAccess: true,
    select: { slug: true } as never,
    ...(req ? { req } : {}),
  })
  return sonuc.docs.map((d) => (d as Belge).slug).filter((s): s is string => typeof s === 'string')
}

function eskiSluglerOku(belge: Belge, yayindaki: Belge | null): string[] {
  const liste = ((belge.previousSlugs as { slug?: string }[] | undefined) ?? []).map((s) => s.slug).filter((s): s is string => !!s)
  const yayindakiAd = yayindaki?.slug
  if (typeof yayindakiAd === 'string' && yayindakiAd !== belge.slug) liste.push(yayindakiAd)
  return liste
}

export async function etkiVerisiTopla(
  okuyucu: Okuyucu,
  hedef: EtkiHedefi,
  belge: Belge,
  yayindaki: Belge | null,
): Promise<EtkiVeri> {
  const veri: EtkiVeri = {
    slug: typeof belge.slug === 'string' ? belge.slug : null,
    eskiSlugler: eskiSluglerOku(belge, yayindaki),
  }
  try {
    switch (hedef) {
      case 'registration-programs':
        veri.ilgiliDuyurular = await slugler(okuyucu, 'announcements', { program: { equals: belge.id } })
        break
      case 'contact-points': {
        const programlar = (belge.programs as (string | number | { id: string | number })[] | undefined) ?? []
        const kimlikler = programlar.map((p) => (typeof p === 'object' ? p.id : p))
        veri.ilgiliDuyurular = kimlikler.length ? await slugler(okuyucu, 'announcements', { program: { in: kimlikler } }) : []
        break
      }
      case 'announcements':
        veri.duyuruListeSayfalari = await slugler(okuyucu, 'pages', { 'layout.blockType': { equals: 'announcementList' } })
        veri.tumDuyurular = await slugler(okuyucu, 'announcements', {})
        break
      case 'lessons':
      case 'calendar-notes':
        veri.dersListeSayfalari = await slugler(okuyucu, 'pages', { 'layout.blockType': { equals: 'lessonList' } })
        break
      case 'madrasas':
        // Medrese adı ve fotoğrafı ders kartında görünür: ders listesi bloğu taşıyan sayfalar da yenilenir.
        veri.dersListeSayfalari = await slugler(okuyucu, 'pages', { 'layout.blockType': { equals: 'lessonList' } })
        break
      case 'pages': {
        // Sayfa alt bilgide bağlıysa (güncel veya eski kısa adıyla) ve başlığı ya da kısa adı değiştiyse ya da sitede görünmez olduysa
        // (yayından kalktı, çöpe gitti) bütün sayfalar yenilenir: alt bilgi her sayfadadır.
        const basligiDegisti = JSON.stringify(belge.title ?? null) !== JSON.stringify(yayindaki?.title ?? null)
        const adiDegisti = (veri.eskiSlugler ?? []).length > 0 && yayindaki?.slug !== belge.slug
        const gorunmezOldu = belge._status !== 'published' || !!belge.deletedAt
        if ((basligiDegisti || adiDegisti || gorunmezOldu) && belge.slug) {
          const gorunum = (await okuyucu.payload.findGlobal({
            slug: 'appearance' as GlobalSlug,
            draft: false,
            depth: 0,
            overrideAccess: true,
            ...(okuyucu.req ? { req: okuyucu.req } : {}),
          })) as unknown as Belge
          const alt = gorunum.footerLinks as { about?: { href?: string }[]; programs?: { href?: string }[] } | undefined
          const baglantilar = new Set([...(alt?.about ?? []), ...(alt?.programs ?? [])].map((b) => b.href))
          const adlar = [belge.slug as string, ...(veri.eskiSlugler ?? [])]
          veri.altBilgidekiSayfaDegisti = adlar.some((ad) => baglantilar.has(`/${ad}`))
        }
        break
      }
      default:
        break
    }
  } catch {
    veri.belirsiz = true
  }
  return veri
}
