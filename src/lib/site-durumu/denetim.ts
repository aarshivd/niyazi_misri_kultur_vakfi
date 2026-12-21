// Gece denetimi (docs/12 → "Gece denetimi"; `jobs/site-denetimi.ts` çağırır): her gece 00.40'ta (İstanbul) Coolify `site-denetimi` görevini tetikler → Payload işi çalışır:
//  1. veri kontrolleri (Site durumu'ndakilerin aynısı; `gece-denetimi` kontrolü hariç: kendi sonucunu okurdu),
//  2. sitenin kendi içinden taranması (`tarama.ts`),
//  3. temizlik (günlük 365 gün, sonuçlar son 60 çalışma),
//  4. sonucun `site-checks`'e, son çalışmanın `system-status`'e yazılması.
// Sonuç: "temiz" = hiç hata yok (uyarı ve bilgi olabilir). Konum değerleri hiçbir yere yazılmaz (yalnızca adres ve medrese kısa adı).
import type { Payload } from 'payload'
import { internalUrl } from '../config'
import { now } from '../now'
import { isKaydet, SISTEM_BAGLAMI } from '../sistem-durumu'
import { kontrolleriCalistir } from './hesapla'
import { KONTROLLER } from './kontroller'
import { agGetir, siteyiTara, taranacakAdresler, type Getir, type KonumAramasi, type TaramaBulgusu } from './tarama'
import type { Belge, SiteBulgusu, SiteVerisi } from './tipler'
import { siteVerisiTopla } from './veri'

export const GUNLUK_SAKLAMA_GUN = 365
export const SONUC_SAKLAMA_ADET = 60
const BULGU_SINIRI = 300
const GUN_MS = 24 * 60 * 60 * 1000

export type DenetimSonucu = { id: string | number; sonuc: 'clean' | 'warning' | 'error'; hata: number; uyari: number; bilgi: number }

const SIRA = { error: 0, warning: 1, info: 2 } as const

function veriBulgusu(b: SiteBulgusu): TaramaBulgusu {
  return { level: b.seviye, check: b.kimlik, message: b.mesaj, url: b.adres ?? '', fix: b.cozum, ...(b.duzelt ? { adminUrl: b.duzelt } : {}) }
}

/** Yayındaki medreselerin koordinatları: YALNIZCA bellekte, tarama sırasında aranmak üzere; hiçbir yere yazılmaz. */
async function konumlariOku(payload: Payload): Promise<KonumAramasi[]> {
  const sonuc = await payload.find({ collection: 'madrasas', where: { _status: { equals: 'published' } }, depth: 0, pagination: false, overrideAccess: true })
  const liste: KonumAramasi[] = []
  for (const m of sonuc.docs as unknown as Belge[]) {
    const konum = (m.location ?? {}) as { lat?: unknown; lng?: unknown }
    const sayilar = [konum.lat, konum.lng].filter((s): s is number => typeof s === 'number' && Number.isFinite(s))
    if (sayilar.length > 0 && typeof m.slug === 'string') liste.push({ slug: m.slug, sayilar })
  }
  return liste
}

const SABIT_ADMIN: Record<string, string> = {
  '/': '/admin/globals/appearance',
  vakfimiz: '/admin/globals/about-page',
  'risale-i-nur': '/admin/globals/risale-page',
  programlar: '/admin/collections/lessons',
  medreseler: '/admin/collections/madrasas',
  duyurular: '/admin/collections/announcements',
  'kayit-ve-iletisim': '/admin/collections/registration-programs',
  kvkk: '/admin/globals/admin-settings',
  'cerez-politikasi': '/admin/globals/admin-settings',
  kunye: '/admin/globals/admin-settings',
}

function adresleriHazirla(veri: SiteVerisi) {
  const duyurular = veri.duyurular.filter((d) => typeof d.slug === 'string').map((d) => ({ slug: d.slug as string, adminUrl: `/admin/collections/announcements/${String(d.id)}` }))
  const sayfalar = veri.sayfalar.filter((p) => typeof p.slug === 'string').map((p) => ({ slug: p.slug as string, adminUrl: `/admin/collections/pages/${String(p.id)}` }))
  const adresler = taranacakAdresler({ diller: veri.yayindakiDiller, duyuruSlugleri: duyurular, sayfaSlugleri: sayfalar, sabitAdminUrl: SABIT_ADMIN })
  // Taranan sayfadan yönetim adresi: `/tr/duyurular/<slug>` ve `/tr/<slug>` için kayıt, diğerleri için sabit adres.
  const adminBul = (adres: string): string | undefined => {
    const parcalar = adres.split('/').filter(Boolean)
    const rest = parcalar.slice(1)
    if (rest.length === 0) return SABIT_ADMIN['/']
    if (rest[0] === 'duyurular' && rest[1]) return duyurular.find((d) => d.slug === rest[1])?.adminUrl ?? SABIT_ADMIN.duyurular
    if (rest.length === 1) return SABIT_ADMIN[rest[0]!] ?? sayfalar.find((s) => s.slug === rest[0])?.adminUrl
    return undefined
  }
  return { adresler, adminBul }
}

async function temizle(payload: Payload, simdi: Date): Promise<void> {
  const sinir = new Date(simdi.getTime() - GUNLUK_SAKLAMA_GUN * GUN_MS).toISOString()
  await payload.delete({ collection: 'audit-logs', where: { createdAt: { less_than: sinir } }, overrideAccess: true, context: SISTEM_BAGLAMI })
  // Hatalı iş satırları (zamanlanmış yayın hatası vb.) kuyruktan kendiliğinden silinmez; Site durumu çözülmüş olanları zaten saymaz, 30 günden eskileri burada temizlenir.
  const isSiniri = new Date(simdi.getTime() - 30 * GUN_MS).toISOString()
  await payload.delete({ collection: 'payload-jobs', where: { and: [{ hasError: { equals: true } }, { updatedAt: { less_than: isSiniri } }] } as never, overrideAccess: true })
  const hepsi = await payload.find({ collection: 'site-checks', sort: '-startedAt', pagination: false, depth: 0, select: { id: true } as never, overrideAccess: true })
  const hedefler = (hepsi.docs as unknown as { id: string | number }[]).slice(SONUC_SAKLAMA_ADET).map((d) => d.id)
  if (hedefler.length > 0) await payload.delete({ collection: 'site-checks', where: { id: { in: hedefler } } as never, overrideAccess: true, context: SISTEM_BAGLAMI })
}

export async function geceDenetimiCalistir(payload: Payload, secenek: { getir?: Getir } = {}): Promise<DenetimSonucu> {
  const baslangic = now()
  let sonuc: DenetimSonucu | null = null
  try {
    const veri = await siteVerisiTopla(payload, baslangic)
    const veriBulgulari = kontrolleriCalistir(
      veri,
      baslangic,
      KONTROLLER.filter((k) => k.kimlik !== 'gece-denetimi'),
    ).map(veriBulgusu)

    const { adresler, adminBul } = adresleriHazirla(veri)
    const konumlar = await konumlariOku(payload)
    const tarama = await siteyiTara({ adresler, konumlar, getir: secenek.getir ?? agGetir(internalUrl()), adminBul })
    // Tarama bulguları `tarama-` önekiyle saklanır: Site durumu'ndaki "Gece denetimi" satırları yalnızca bunları gösterir (veri kontrolleri zaten canlı hesaplanır).
    const taramaBulgulari = tarama.bulgular.map((b) => ({ ...b, check: `tarama-${b.check}` }))

    const hepsi = [...veriBulgulari, ...taramaBulgulari].sort((a, b) => SIRA[a.level] - SIRA[b.level])
    const hata = hepsi.filter((b) => b.level === 'error').length
    const uyari = hepsi.filter((b) => b.level === 'warning').length
    const bilgi = hepsi.filter((b) => b.level === 'info').length
    // "Temiz" = hiç hata yok (uyarı ve bilgi olabilir; docs/12). `warning` yalnızca denetimin eksik kaldığı durumdur: bağlantı sınırı aşıldı ya da bulgu listesi kesildi.
    const kesilen = Math.max(0, hepsi.length - BULGU_SINIRI)
    const sonucAdi = hata > 0 ? 'error' : tarama.istatistik.atlanan > 0 || kesilen > 0 ? 'warning' : 'clean'

    await temizle(payload, baslangic).catch((e: unknown) => console.error('[site-denetimi] temizlik başarısız', e instanceof Error ? e.message : ''))

    const kayit = (await payload.create({
      collection: 'site-checks',
      data: {
        startedAt: baslangic.toISOString(),
        finishedAt: now().toISOString(),
        result: sonucAdi,
        findings: hepsi.slice(0, BULGU_SINIRI).map((b) => ({
          check: b.check,
          level: b.level,
          message: b.message.slice(0, 500),
          url: b.url || null,
          fix: b.fix ?? null,
          adminUrl: b.adminUrl ?? null,
        })),
        stats: { ...tarama.istatistik, hata, uyari, bilgi, veriBulgusu: veriBulgulari.length, kesilen },
      } as never,
      overrideAccess: true,
      context: SISTEM_BAGLAMI,
    })) as unknown as { id: string | number }
    sonuc = { id: kayit.id, sonuc: sonucAdi, hata, uyari, bilgi }
    // `ok` işin ÇALIŞIP BİTTİĞİNİ söyler (denetimin sonucunu değil): veride kalıcı hata olsa da iş sağlıklıdır; yoksa `is-gecikti` iş çalışırken "gecikti" derdi. Sonuç `site-checks`'te.
    await isKaydet(payload, 'siteCheck', { ok: true, mesaj: `${sonucAdi === 'clean' ? 'Temiz' : sonucAdi === 'warning' ? 'Tarama eksik kaldı' : 'Hata var'}: ${hata} hata, ${uyari} uyarı, ${bilgi} bilgi` })
    return sonuc
  } catch (hata) {
    await isKaydet(payload, 'siteCheck', { ok: false, mesaj: `Denetim çalıştırılamadı: ${hata instanceof Error ? hata.name : 'bilinmeyen hata'}` })
    throw hata
  }
}
