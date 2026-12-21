// Duyurular sayfasının istemciye giden DAR verisi ve saf türetmeleri (docs/04-sayfalar/06-duyurular.md).
// `PublicDuyuru` istemciye olduğu gibi gitmez: duyuru gövdesi, özet bilgi kutusu, kayıt programı ve medrese yoktur; yalnızca kartın çizdiği
// alanlar izin listesiyle geçer.
import { DUYURU_KATEGORILERI, type DuyuruKategorisi } from '@/components/ui/CategoryLabel'
import type { PublicDuyuru } from '@/lib/public-dto'
import { gunKismi } from '@/lib/tarih'
import type { ProgramGorseli } from '@/sections/programlar/program-verisi'

export type DilliMetin = { text: string; lang: string }

export type DuyuruKartVerisi = {
  slug: string
  baslik: DilliMetin
  kategori: DuyuruKategorisi | null
  /** İstanbul günü `YYYY-MM-DD`; tarihsiz duyuruda null. */
  gun: string | null
  ozet: DilliMetin | null
  gorsel: ProgramGorseli | null
  sabit: boolean
}

export function kategoriMi(deger: string | null | undefined): deger is DuyuruKategorisi {
  return (DUYURU_KATEGORILERI as readonly string[]).includes(deger ?? '')
}

function gecerliGun(deger: string | null): string | null {
  if (!deger) return null
  const gun = gunKismi(deger)
  return /^\d{4}-\d{2}-\d{2}$/.test(gun) ? gun : null
}

export function duyuruKarti(d: PublicDuyuru): DuyuruKartVerisi {
  return {
    slug: d.slug,
    baslik: { text: d.title.text, lang: d.title.lang },
    kategori: kategoriMi(d.category) ? d.category : null,
    gun: gecerliGun(d.publishedAt),
    ozet: d.excerpt ? { text: d.excerpt.text, lang: d.excerpt.lang } : null,
    gorsel: d.coverImage
      ? { url: d.coverImage.url, alt: d.coverImage.alt, focalX: d.coverImage.focalX, focalY: d.coverImage.focalY, blurDataURL: d.coverImage.blurDataURL }
      : null,
    sabit: d.pinned,
  }
}

/** Yaklaşan etkinlik satırı: sunucuda hesaplanır, istemci yalnızca tarihi geçeni eler. */
export type YaklasanEtkinlik = {
  slug: string
  baslik: { text: string; lang: string }
  /** Oturumun İstanbul günü `YYYY-MM-DD`. */
  gun: string
  /** Oturumun anı (ISO); geçmiş elemesi için. */
  an: string
  /** "Medrese · saat" (boş parçalar atlanır). */
  alt: string
}
