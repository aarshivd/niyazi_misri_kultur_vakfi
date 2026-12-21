// Kural motorunun (lib/denetim/motor.ts) sunucu tarafı: Local API ile çözümleyici ve bir kaydın bütün dillerdeki bulguları. Yayın kancası, `reviewStatus` yazımı ve
// `GET /api/panel/yayin-ozeti` bunu kullanır. Motor saf kalır; Payload'a dokunan her şey burada.
import type { CollectionSlug, GlobalSlug, PayloadRequest } from 'payload'
import { gorunurBolumler } from '@/lib/ana-sayfa-bolumleri'
import type { GezginAlan } from '@/lib/denetim/alan-gezgini'
import { parlaklikOku } from '@/lib/denetim/okunurluk'
import { denetle } from '@/lib/denetim/motor'
import type { AdresKumeleri, Belge, Bulgu, Cozucu } from '@/lib/denetim/tipler'
import { DILLER } from '@/lib/dil-kodlari'
import { now } from '@/lib/now'
import { altIstek } from '@/lib/yayindaki'

export function sunucuCozucusu(req: PayloadRequest): Cozucu {
  const oku = <T>(is: () => Promise<T>, yedek: T): Promise<T> => is().catch(() => yedek)
  return {
    medya: async (kimlik) => {
      const m = (await oku(() => req.payload.findByID({ collection: 'media', id: kimlik, depth: 0, trash: true, overrideAccess: true, req }), null)) as Belge | null
      if (!m) return null
      return { genislik: Number(m.width ?? 0), yukseklik: Number(m.height ?? 0), svg: m.mimeType === 'image/svg+xml', paket: m.packageDefault === true, luminance: parlaklikOku(m.luminance) }
    },
    yayinda: async (koleksiyon, kimlik) => {
      const h = (await oku(
        () => req.payload.findByID({ collection: koleksiyon as CollectionSlug, id: kimlik, draft: false, depth: 0, trash: true, overrideAccess: true, req }),
        null,
      )) as Belge | null
      return !!h && h._status === 'published' && !h.deletedAt
    },
    adresKumeleri: async (): Promise<AdresKumeleri> => {
      const kumeler: AdresKumeleri = {}
      try {
        for (const [koleksiyon, anahtar, eskiAnahtar] of [
          ['announcements', 'yayindakiDuyurular', 'eskiDuyurular'],
          ['pages', 'yayindakiSayfalar', 'eskiSayfalar'],
        ] as const) {
          const r = await req.payload.find({
            collection: koleksiyon as never,
            where: { _status: { equals: 'published' } } as never,
            depth: 0,
            pagination: false,
            overrideAccess: true,
            select: { slug: true, previousSlugs: true } as never,
            req,
          })
          kumeler[anahtar] = new Set(r.docs.map((d) => (d as Belge).slug).filter((s): s is string => typeof s === 'string'))
          kumeler[eskiAnahtar] = new Set(
            r.docs.flatMap((d) => ((d as Belge).previousSlugs as { slug?: unknown }[] | undefined) ?? []).map((o) => o.slug).filter((s): s is string => typeof s === 'string'),
          )
        }
        const gorunum = (await req.payload.findGlobal({ slug: 'appearance' as never, draft: false, depth: 0, overrideAccess: true, req })) as Belge
        if (gorunum && gorunum._status === 'published') kumeler.gorunurBolumler = gorunurBolumler(gorunum.homeSections)
      } catch {
        // Kümeler okunamazsa hedef varlığı denetlenmez; biçim denetimi yine yapılır.
      }
      return kumeler
    },
  }
}

export type KayitHedefi = { tur: 'koleksiyon'; slug: string; id?: string | number } | { tur: 'tekil'; slug: string }

// Kaydın son taslağı, bütün dillerde (`locale: 'all'`). Okunamazsa null.
export async function sonTaslak(req: PayloadRequest, hedef: KayitHedefi): Promise<Belge | null> {
  try {
    if (hedef.tur === 'koleksiyon') {
      if (hedef.id === undefined) return null
      return (await req.payload.findByID({
        collection: hedef.slug as CollectionSlug,
        id: hedef.id,
        draft: true,
        locale: 'all',
        fallbackLocale: false,
        depth: 0,
        trash: true,
        overrideAccess: true,
        req: altIstek(req),
      })) as unknown as Belge | null
    }
    return ((await req.payload.findGlobal({
      slug: hedef.slug as GlobalSlug,
      draft: true,
      locale: 'all',
      fallbackLocale: false,
      depth: 0,
      overrideAccess: true,
      req: altIstek(req),
    })) ?? null) as unknown as Belge | null
  } catch {
    return null
  }
}

export type BulguGirdisi = {
  req: PayloadRequest
  hedef: KayitHedefi
  alanlar: readonly GezginAlan[]
  // Gelen veri (isteğin dilindeki değerler + yerelleştirilmemiş alanlar).
  veri: Belge
  // Kayıt + gelen değişiklik (kayıt kuralları bunu görür).
  birlesikVeri: Belge
  // Kaydın yayındaki sürümü (`locale: 'all'`); hiç yayınlanmamışsa null.
  yayindaki: Belge | null
  dil: string
  // Diğer dilleri de son taslaktan denetle ("yalnızca bu dilde yayınla" ise false).
  digerDiller: boolean
  // Önceden okunmuş son taslak (yayın özeti aynı okumayı yeniden kullanır).
  taslak?: Belge | null
}

// Bir kaydın bulguları: açık dil gelen veriden, diğer diller son taslaktan.
export async function kayitBulgulari(g: BulguGirdisi): Promise<Bulgu[]> {
  const taslak = g.digerDiller ? (g.taslak !== undefined ? g.taslak : await sonTaslak(g.req, g.hedef)) : null
  return denetle({
    alanlar: g.alanlar,
    veri: g.veri,
    birlesikVeri: g.birlesikVeri,
    kayit: g.hedef.slug,
    baglam: { dil: g.dil, simdi: now().toISOString(), yayindaki: g.yayindaki, cozucu: sunucuCozucusu(g.req) },
    ...(taslak ? { digerDiller: { veri: taslak, diller: DILLER.filter((d) => d !== g.dil) } } : {}),
  })
}
