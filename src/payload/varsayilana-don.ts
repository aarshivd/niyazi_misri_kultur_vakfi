// "Varsayılana dön" (docs/12 → "Geri alma"; yalnızca yönetici): Görünüm ve düzen'i, yalnızca ana sayfa bölüm sırasını ya da tek bir arayüz metnini paket varsayılanına döndürür.
//
// Görünüm ve düzen: `src/lib/varsayilanlar.ts` (= `seed/gorunum.json`) TASLAK olarak yazılır — yayındaki site değişmez, önizlenip yayınlanır. Görseller paket görselleri
// (`packageDefault`) arasından `seedKey` ile bulunur; kayıt yoksa (ör. seed yüklenmemiş ya da paket görseli silinmiş bir kurulum) `public/varsayilan/` kopyası medyaya yüklenir.
// Yuva konumu `tasarim`'a döner. Arayüz metni: kayıt çöp kutusuna gider (çöpten geri yüklenebilir); site koddaki öntanımlı metni gösterir.
import { readFile } from 'node:fs/promises'
import path from 'node:path'
import { APIError } from 'payload'
import type { Endpoint, Payload, PayloadRequest } from 'payload'
import { yoneticiMi } from '@/access/roller'
import { z } from '@/lib/zod'
import { GORUNUM_VARSAYILANI } from '@/lib/varsayilanlar'
import { PANEL_METINLERI } from '@/panel/metinler'
import { kimlikGecerli, yanit } from './panel-uc-noktalari'

type Kimlik = string | number

const GOVDE = z.discriminatedUnion('hedef', [
  z.object({ hedef: z.literal('appearance') }).strict(),
  z.object({ hedef: z.literal('appearance.homeSections') }).strict(),
  z.object({ hedef: z.literal('ui-texts'), id: z.union([z.string(), z.number()]) }).strict(),
])

export type VarsayilanaDonGovdesi = z.infer<typeof GOVDE>

const BAGLAM = { disableRevalidate: true } as const
const PAKET_KLASORU = path.join('public', 'varsayilan')

/** Görünüm varsayılanındaki bütün görsel dosya adları (tek tek, yinelenmeden). */
export function varsayilanGorselAdlari(): string[] {
  const v = GORUNUM_VARSAYILANI
  return [
    ...new Set([
      v.logo,
      v.appIcon,
      v.shareImage,
      v.hero.image,
      ...Object.values(v.pageImages).map((y) => y.image),
    ]),
  ]
}

/** Taslağa yazılacak veri: görsel adları medya kimliğiyle değiştirilir; konumlar `tasarim`; satırlar yeni kopyadır. */
export function gorunumTaslakVerisi(kimlikDe: (dosya: string) => Kimlik): Record<string, unknown> {
  const v = GORUNUM_VARSAYILANI
  return {
    logo: kimlikDe(v.logo),
    showBrandText: v.showBrandText,
    appIcon: kimlikDe(v.appIcon),
    shareImage: kimlikDe(v.shareImage),
    theme: v.theme,
    heroTone: v.heroTone,
    hero: { image: kimlikDe(v.hero.image), position: v.hero.position, overlay: v.hero.overlay },
    pageImages: Object.fromEntries(Object.entries(v.pageImages).map(([ad, y]) => [ad, { image: kimlikDe(y.image), position: y.position }])),
    homeSections: v.homeSections.map((b) => ({ section: b.section, visible: b.visible })),
    footerLinks: {
      about: v.footerLinks.about.map((s) => ({ href: s.href })),
      programs: v.footerLinks.programs.map((s) => ({ href: s.href })),
    },
  }
}

export function siraTaslakVerisi(): Record<string, unknown> {
  return { homeSections: GORUNUM_VARSAYILANI.homeSections.map((b) => ({ section: b.section, visible: b.visible })) }
}

// Paket görselini bulur; yoksa `public/varsayilan/` kopyasını medyaya yükler. Yükleme `overrideAccess` ile yapılır (sistem alanı `packageDefault`); çağıran yöneticiliği doğrulamıştır.
async function paketGorseli(payload: Payload, dosya: string): Promise<Kimlik> {
  const mevcut = (
    await payload.find({
      collection: 'media',
      where: { and: [{ packageDefault: { equals: true } }, { or: [{ seedKey: { equals: dosya } }, { filename: { equals: dosya } }] }] },
      limit: 1,
      depth: 0,
      overrideAccess: true,
    })
  ).docs[0] as { id: Kimlik } | undefined
  if (mevcut) return mevcut.id

  const yol = path.join(process.cwd(), PAKET_KLASORU, dosya)
  try {
    await readFile(yol)
  } catch {
    throw new APIError(PANEL_METINLERI.varsayilanaDon.gorselYok(dosya), 500)
  }
  // Silinmiş (çöpteki) paket görseli varsa onu geri getirmek yerine yenisi yüklenir; seedKey benzersiz olmadığından çakışma olmaz.
  const yeni = await payload.create({
    collection: 'media',
    // Alt metin paketin `seed/medya.json`'ında tanımlıdır; burada süs görseli olarak yüklenir (alt metin boş), yönetici Medya'dan alt metin ekleyebilir.
    data: { alt: '', decorative: true, rulesConfirmed: true, packageDefault: true, seedKey: dosya },
    filePath: yol,
    locale: 'tr',
    overrideAccess: true,
    context: { ...BAGLAM, fromJob: true },
  })
  return yeni.id
}

async function gorunumuTaslagaYaz(req: PayloadRequest, veri: (kimlikDe: (dosya: string) => Kimlik) => Record<string, unknown>): Promise<void> {
  const harita = new Map<string, Kimlik>()
  for (const ad of varsayilanGorselAdlari()) harita.set(ad, await paketGorseli(req.payload, ad))
  await req.payload.updateGlobal({
    slug: 'appearance',
    data: veri((dosya) => harita.get(dosya) as Kimlik) as never,
    draft: true,
    locale: 'tr',
    overrideAccess: false,
    user: req.user,
    context: BAGLAM,
  })
}

export async function varsayilanaDonCalistir(req: PayloadRequest, govde: VarsayilanaDonGovdesi): Promise<{ ok: true; hedef: string; mesaj: string }> {
  const m = PANEL_METINLERI.varsayilanaDon
  if (govde.hedef === 'appearance') {
    await gorunumuTaslagaYaz(req, gorunumTaslakVerisi)
    return { ok: true, hedef: govde.hedef, mesaj: m.tamamGorunum }
  }
  if (govde.hedef === 'appearance.homeSections') {
    await req.payload.updateGlobal({
      slug: 'appearance',
      data: siraTaslakVerisi() as never,
      draft: true,
      locale: 'tr',
      overrideAccess: false,
      user: req.user,
      context: BAGLAM,
    })
    return { ok: true, hedef: govde.hedef, mesaj: m.tamamSira }
  }
  const id = String(govde.id)
  if (!kimlikGecerli(id)) throw new APIError(m.hedefGecersiz, 400)
  await req.payload.update({
    collection: 'ui-texts',
    id,
    data: { deletedAt: new Date().toISOString() } as never,
    overrideAccess: false,
    user: req.user,
    context: BAGLAM,
  })
  return { ok: true, hedef: govde.hedef, mesaj: m.tamamMetin }
}

export const varsayilanaDonUcNoktasi: Endpoint = {
  path: '/panel/varsayilana-don',
  method: 'post',
  handler: async (req) => {
    if (!req.user) return yanit(401, { hata: PANEL_METINLERI.uc.girisGerekli })
    if (!yoneticiMi(req)) return yanit(403, { hata: PANEL_METINLERI.varsayilanaDon.yalnizYonetici })
    const ham = await req.json?.().catch(() => null)
    const govde = GOVDE.safeParse(ham)
    if (!govde.success) return yanit(400, { hata: PANEL_METINLERI.varsayilanaDon.hedefGecersiz })
    try {
      return yanit(200, await varsayilanaDonCalistir(req, govde.data))
    } catch (hata) {
      if (hata instanceof APIError) return yanit(hata.status, { hata: hata.message })
      req.payload.logger.error(hata, 'Varsayılana dön başarısız')
      return yanit(500, { hata: PANEL_METINLERI.varsayilanaDon.basarisiz })
    }
  },
}
