// Görünüm ve düzen kancaları (docs/12 → "Görünüm ve düzen").
import type { GlobalBeforeChangeHook, GlobalBeforeValidateHook } from 'payload'
import { normallestir } from '@/lib/ana-sayfa-bolumleri'
import { GORUNUM_VARSAYILANI } from '@/lib/varsayilanlar'

type Veri = Record<string, unknown>

// Ana sayfa bölümleri: her bölüm listede tam bir kez bulunur (eksik sona görünür eklenir, tekrar ve bilinmeyen silinir).
export const bolumleriNormallestir: GlobalBeforeValidateHook = ({ data }) => {
  if (data) (data as Veri).homeSections = normallestir((data as Veri).homeSections)
  return data
}

// Görsel yuvaları: tasarımdaki aynı fotoğraf yerine göre farklı kırpılır. Yuvaya yuvanın VARSAYILANI OLMAYAN farklı bir görsel
// seçilince konum `odak` (görselin odak noktası) olur; yuvaya kendi varsayılan görseli geri gelince `tasarim` olur.
const YUVALAR: { yol: string[]; varsayilan: string }[] = [
  { yol: ['hero'], varsayilan: GORUNUM_VARSAYILANI.hero.image },
  ...Object.entries(GORUNUM_VARSAYILANI.pageImages).map(([ad, yuva]) => ({ yol: ['pageImages', ad], varsayilan: yuva.image })),
]

function yuvaOku(kok: Veri | undefined, yol: string[]): Veri | undefined {
  let d: unknown = kok
  for (const ad of yol) d = d && typeof d === 'object' ? (d as Veri)[ad] : undefined
  return d && typeof d === 'object' ? (d as Veri) : undefined
}

function kimlik(deger: unknown): string | undefined {
  const k = typeof deger === 'object' && deger !== null ? (deger as { id?: unknown }).id : deger
  return k === undefined || k === null || k === '' ? undefined : String(k)
}

export const yuvaKonumuKancasi: GlobalBeforeChangeHook = async ({ data, originalDoc, req }) => {
  for (const yuva of YUVALAR) {
    const yeni = yuvaOku(data as Veri, yuva.yol)
    if (!yeni) continue
    const yeniKimlik = kimlik(yeni.image)
    const eskiKimlik = kimlik(yuvaOku(originalDoc as Veri | undefined, yuva.yol)?.image)
    if (!yeniKimlik || yeniKimlik === eskiKimlik) continue
    const medya = (await req.payload
      .findByID({ collection: 'media', id: yeniKimlik, depth: 0, trash: true, overrideAccess: true, req, select: { filename: true, seedKey: true } as never })
      .catch(() => null)) as { filename?: string; seedKey?: string } | null
    if (!medya) continue
    // Paket görselinin özgün dosya adı `seedKey`'dedir (disk çakışmasında dosya adına sayı eklenebilir).
    yeni.position = (medya.seedKey ?? medya.filename) === yuva.varsayilan ? 'tasarim' : 'odak'
  }
  return data
}
