// Ana sayfa "Kayıtlar ve duyurular" bölümünün saf yardımcıları (sunucu ve istemci bileşenleri ortak kullanır; `'use client'` yok).
import type { Dil } from '@/lib/diller'
import { formatDate, tarihParcalari } from '@/lib/intl'
import type { PublicProgram } from '@/lib/public-dto'
import { telBaglantisi, numaraGirildiMi } from '@/lib/telefon'
import { whatsappBaglantisi } from '@/lib/whatsapp'

export type DilliMetin = { text: string; lang: string }

/** Kayıt kartına giden dar program verisi: yalnızca çizimin gerektirdiği alanlar (iletişim noktası ham hâliyle gitmez, yalnızca hazır bağlantılar). */
export type KayitKartiProgrami = {
  key: string
  tabLabel: string
  title: DilliMetin
  subtitle: DilliMetin | null
  statusText: DilliMetin | null
  statusTone: 'ok' | 'warm'
  status: 'open' | 'closed'
  deadline: string | null
  stamp: DilliMetin | null
  image: { url: string; alt: string; focalX: number; focalY: number; blurDataURL?: string } | null
  note: DilliMetin | null
  waHref: string | null
  telHref: string | null
  /** Numara alanı dolu (yer tutucu dahil): düğme çizilir, geçerli numara yoksa bağlantısız. Hiç numara yoksa false: düğme gizli. */
  waVar: boolean
  telVar: boolean
}

export type GenelHat = { phone: string; whatsapp: string }

/**
 * Programın varsayılan iletişim noktası (yayın onaylıysa numaraları dolu gelir) → yoksa/geçersizse Site ayarları genel hattı.
 * Numara geçerli değilse (yer tutucu) bağlantı null ama düğme görünür (docs/04/00 → "Bağlantı biçimleri"); numara tamamen boşsa düğme çizilmez.
 */
export function programKartiVerisi(program: PublicProgram, genel: GenelHat, waMesaj: string): KayitKartiProgrami {
  const kisi = program.defaultContact
  return {
    key: program.key,
    tabLabel: program.tabLabel.text,
    title: program.title,
    subtitle: program.subtitle,
    statusText: program.statusText,
    statusTone: program.statusTone === 'warm' ? 'warm' : 'ok',
    status: program.status,
    deadline: program.deadline,
    stamp: program.stamp,
    image: program.image
      ? { url: program.image.url, alt: program.image.alt, focalX: program.image.focalX, focalY: program.image.focalY, blurDataURL: program.image.blurDataURL }
      : null,
    note: program.registrationNote,
    waHref: whatsappBaglantisi(kisi?.whatsapp, waMesaj) ?? whatsappBaglantisi(genel.whatsapp, waMesaj),
    telHref: telBaglantisi(kisi?.phone) ?? telBaglantisi(genel.phone),
    waVar: numaraGirildiMi(kisi?.whatsapp) || numaraGirildiMi(genel.whatsapp),
    telVar: numaraGirildiMi(kisi?.phone) || numaraGirildiMi(genel.phone),
  }
}

/** "15 Kasım 2026 Pazar" (Türkçe kalıp, tasarımdaki gibi virgülsüz); diğer dillerde `formatDate(..., 'uzun')`. */
export function sonBasvuruTarihi(tarih: Date, dil: Dil): string {
  if (dil === 'tr' || dil === 'zza') {
    const p = tarihParcalari(tarih, dil)
    return `${p.gun} ${p.ay} ${p.yil} ${p.haftaGunu}`
  }
  return formatDate(tarih, dil, 'uzun')
}

/** Geçerli ISO zaman → Date; boş veya bozuksa null. */
export function gecerliTarih(deger: string | null | undefined): Date | null {
  if (!deger) return null
  const t = new Date(deger)
  return Number.isNaN(t.getTime()) ? null : t
}

/** Çevirisi eksik (Türkçeye düşen) metnin dil işareti: `lang` yalnızca sayfa dilinden farklıysa, Arapça sayfada ayrıca `dir="ltr"`. */
export function dilOzellikleri(metin: { lang: string } | null | undefined, sayfaDili: Dil): { lang?: string; dir?: 'ltr' } {
  if (!metin || metin.lang === sayfaDili) return {}
  return sayfaDili === 'ar' ? { lang: metin.lang, dir: 'ltr' } : { lang: metin.lang }
}
