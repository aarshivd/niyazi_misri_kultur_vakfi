// Denetim kutusunun tarayıcıdaki çözümleyicisi (lib/denetim/tipler.ts → Cozucu): sunucuya bağlı girdileri Payload REST'ten okur. Oturum çerezi isteğe kendiliğinden eklenir;
// yalnızca panel kullanıcılarının okuyabildiği kayıtlar gelir. Okunamayan girdi (403, ağ hatası) hata fırlatır: motor o kuralı atlar, yanlış bulgu üretmez.
import { gorunurBolumler } from '@/lib/ana-sayfa-bolumleri'
import { parlaklikOku } from '@/lib/denetim/okunurluk'
import type { AdresKumeleri, Cozucu, MedyaBilgisi } from '@/lib/denetim/tipler'

const GECERLILIK_MS = 30_000

async function json(adres: string): Promise<{ durum: number; govde: unknown }> {
  const yanit = await fetch(adres, { credentials: 'include' })
  return { durum: yanit.status, govde: yanit.ok ? await yanit.json().catch(() => null) : null }
}

function onbellekli<T>(depo: Map<string, { an: number; deger: Promise<T> }>, anahtar: string, getir: () => Promise<T>): Promise<T> {
  const simdi = Date.now()
  const var_ = depo.get(anahtar)
  if (var_ && simdi - var_.an < GECERLILIK_MS) return var_.deger
  const deger = getir()
  depo.set(anahtar, { an: simdi, deger })
  // Hata önbellekte kalmasın.
  deger.catch(() => depo.delete(anahtar))
  return deger
}

export function tarayiciCozucusu(): Cozucu {
  const medyaDeposu = new Map<string, { an: number; deger: Promise<MedyaBilgisi | null> }>()
  const yayindaDeposu = new Map<string, { an: number; deger: Promise<boolean> }>()
  let kumeler: { an: number; deger: Promise<AdresKumeleri> } | null = null

  return {
    medya: (kimlik) =>
      onbellekli(medyaDeposu, String(kimlik), async () => {
        const { durum, govde } = await json(`/api/media/${kimlik}?depth=0&trash=true`)
        if (durum === 404) return null
        if (durum !== 200 || !govde) throw new Error(`medya ${durum}`)
        const m = govde as Record<string, unknown>
        return { genislik: Number(m.width ?? 0), yukseklik: Number(m.height ?? 0), svg: m.mimeType === 'image/svg+xml', paket: m.packageDefault === true, luminance: parlaklikOku(m.luminance) }
      }),

    yayinda: (koleksiyon, kimlik) =>
      onbellekli(yayindaDeposu, `${koleksiyon}:${kimlik}`, async () => {
        const { durum, govde } = await json(`/api/${koleksiyon}/${kimlik}?draft=false&depth=0&trash=true`)
        if (durum === 404) return false
        if (durum !== 200 || !govde) throw new Error(`${koleksiyon} ${durum}`)
        const h = govde as Record<string, unknown>
        return h._status === 'published' && !h.deletedAt
      }),

    adresKumeleri: () => {
      const simdi = Date.now()
      if (kumeler && simdi - kumeler.an < GECERLILIK_MS) return kumeler.deger
      const deger = (async (): Promise<AdresKumeleri> => {
        const sonuc: AdresKumeleri = {}
        const adlar = async (koleksiyon: string): Promise<{ guncel: Set<string>; eski: Set<string> } | undefined> => {
          const { durum, govde } = await json(`/api/${koleksiyon}?where[_status][equals]=published&limit=1000&depth=0&select[slug]=true&select[previousSlugs]=true&pagination=false`)
          if (durum !== 200 || !govde) return undefined
          const belgeler = (govde as { docs?: { slug?: unknown; previousSlugs?: { slug?: unknown }[] }[] }).docs ?? []
          return {
            guncel: new Set(belgeler.map((d) => d.slug).filter((s): s is string => typeof s === 'string')),
            eski: new Set(belgeler.flatMap((d) => d.previousSlugs ?? []).map((o) => o.slug).filter((s): s is string => typeof s === 'string')),
          }
        }
        const duyurular = await adlar('announcements')
        const sayfalar = await adlar('pages')
        sonuc.yayindakiDuyurular = duyurular?.guncel
        sonuc.eskiDuyurular = duyurular?.eski
        sonuc.yayindakiSayfalar = sayfalar?.guncel
        sonuc.eskiSayfalar = sayfalar?.eski
        // Görünüm ve düzen'i yalnızca yönetici ve editör okur; okunamazsa gizli bölüm denetimi atlanır.
        const gorunum = await json('/api/globals/appearance?draft=false&depth=0')
        const g = gorunum.govde as { _status?: string; homeSections?: unknown } | null
        if (gorunum.durum === 200 && g?._status === 'published') sonuc.gorunurBolumler = gorunurBolumler(g.homeSections)
        for (const anahtar of Object.keys(sonuc) as (keyof AdresKumeleri)[]) if (sonuc[anahtar] === undefined) delete sonuc[anahtar]
        return sonuc
      })()
      kumeler = { an: simdi, deger }
      return deger
    },
  }
}
