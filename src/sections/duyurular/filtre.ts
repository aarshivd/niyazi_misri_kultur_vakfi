// Duyurular süzgeci: adres durumu (`?kategori`, `?ay`), sabitlenmiş duyuru ayrımı, arşiv ayları (docs/04-sayfalar/06-duyurular.md).
// Saf modül: sunucu ve istemci ortak kullanır.
import type { DuyuruKategorisi } from '@/components/ui/CategoryLabel'
import { kategoriMi, type DuyuruKartVerisi } from './duyuru-verisi'

/** "Daha fazla göster" her basışta bu kadar kart açar; ilk açılışta da bu kadar görünür. */
export const GORUNEN_ADIM = 6
/** Sayfaya gömülen en çok duyuru sayısı (docs/04: son 60). */
export const EN_FAZLA_DUYURU = 60
/** Arşivde listelenen son ay sayısı. */
export const ARSIV_AY_SAYISI = 6

export type DuyuruFiltresi = {
  kategori: DuyuruKategorisi | null
  /** `YYYY-MM`; null = tüm aylar. */
  ay: string | null
}

export const VARSAYILAN_FILTRE: DuyuruFiltresi = { kategori: null, ay: null }

type SorguOkuyucu = { get(ad: string): string | null }

const AY_BICIMI = /^\d{4}-(0[1-9]|1[0-2])$/

/** Adres parametrelerinden süzgeç; geçersiz kategori veya ay "Tümü"ye düşer. */
export function filtreyiOku(sorgu: SorguOkuyucu): DuyuruFiltresi {
  const kategori = sorgu.get('kategori')
  const ay = sorgu.get('ay')
  return {
    kategori: kategoriMi(kategori) ? kategori : null,
    ay: ay !== null && AY_BICIMI.test(ay) ? ay : null,
  }
}

/** Süzgeci adres parametrelerine çevirir; varsayılan değerler adrese yazılmaz. */
export function filtreParametreleri(filtre: DuyuruFiltresi): URLSearchParams {
  const sorgu = new URLSearchParams()
  if (filtre.kategori) sorgu.set('kategori', filtre.kategori)
  if (filtre.ay) sorgu.set('ay', filtre.ay)
  return sorgu
}

/** Kartın ayı (`YYYY-MM`); tarihsiz duyuruda null. */
export function kartAyi(kart: Pick<DuyuruKartVerisi, 'gun'>): string | null {
  return kart.gun ? kart.gun.slice(0, 7) : null
}

export type DuyuruGorunumu = {
  /** Sabitlenmiş duyuru: süzgece uyan, en yeni `sabit` kart. Yoksa null. */
  sabit: DuyuruKartVerisi | null
  /** Izgaranın tamamı (sabitlenmiş olan hariç), yayın tarihine göre yeniden eskiye. */
  izgara: DuyuruKartVerisi[]
}

/**
 * Süzgece uyan kartlar; en yeni sabitlenmiş olan öne çıkar ve ızgarada tekrar etmez. Sabitlenmiş duyuru kendi kategorisi seçiliyken ve ay
 * süzgecine uyuyorsa görünür; uymuyorsa hiç çizilmez (ızgaraya da düşmez: süzgeç dışıdır).
 */
export function duyuruGorunumu(kartlar: readonly DuyuruKartVerisi[], filtre: DuyuruFiltresi): DuyuruGorunumu {
  const uyan = kartlar
    .filter((k) => filtre.kategori === null || k.kategori === filtre.kategori)
    .filter((k) => filtre.ay === null || kartAyi(k) === filtre.ay)
    .sort((a, b) => (b.gun ?? '').localeCompare(a.gun ?? ''))
  const sabit = uyan.find((k) => k.sabit) ?? null
  return { sabit, izgara: sabit ? uyan.filter((k) => k !== sabit) : uyan }
}

/** Gömülü duyuruların bulunduğu son aylar (`YYYY-MM`), yeniden eskiye. Kategori süzgecinden etkilenmez (seçili ay kaybolmasın). */
export function arsivAylari(kartlar: readonly Pick<DuyuruKartVerisi, 'gun'>[], adet = ARSIV_AY_SAYISI): string[] {
  const aylar = new Set<string>()
  for (const k of kartlar) {
    const ay = kartAyi(k)
    if (ay) aylar.add(ay)
  }
  return [...aylar].sort().reverse().slice(0, adet)
}
