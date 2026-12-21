// Ana sayfa düzeni: Görünüm ve düzen → `homeSections`'tan çizim sırası (docs/12 → "Ana sayfa bölümleri"). Saf modül; sayfa, üst çubuk
// (vakit çipi bağlantısı) ve testler aynı fonksiyonu kullanır.
import { normallestir, type Bolum } from './ana-sayfa-bolumleri'

// Bölümün gerçek zemin belirteci (reference.css: `.rn` ve `.med` night-2, `.dark` ve `.vz` night). Ana gösterimin alt geçiş rengi
// (`--hero-fade`) ilk görünür bölümün zeminine eşitlenir. Açık zeminli bölümler ilk olamaz (panel engeli); yine de yedek: night-2.
export type ZeminBelirteci = 'night' | 'night-2'

const BOLUM_ZEMIN_BELIRTECI: Record<Bolum, ZeminBelirteci> = {
  risale: 'night-2',
  kayit: 'night-2',
  dersler: 'night',
  hizmetler: 'night-2',
  medreseler: 'night-2',
  akis: 'night-2',
  vecize: 'night',
}

export type AnaSayfaDuzeni = {
  /** Çizilecek (görünür) bölümler, panelde belirlenen sırayla. Kimlikler (`#risale`…) sıradan bağımsızdır. */
  sira: Bolum[]
  /** İlk görünür bölüm: `.after-hero` düzenini alır. Hiç bölüm yoksa null. */
  ilk: Bolum | null
  /** Ana gösterimin alt geçiş rengi. */
  heroFade: ZeminBelirteci
  /** `vecize` görünürse namaz vakitleri kartı sayfadadır: vakit çipi `/#vakitler`'e bağlanır, değilse bağlantısızdır. */
  vakitBagli: boolean
  /** `hizmetler` görünürse tanıtım filmi kartı da vardır (aynı bölüm). */
  filmVar: boolean
}

export function anaSayfaDuzeni(homeSections: unknown): AnaSayfaDuzeni {
  const sira = normallestir(homeSections)
    .filter((s) => s.visible)
    .map((s) => s.section)
  const ilk = sira[0] ?? null
  return {
    sira,
    ilk,
    heroFade: ilk ? BOLUM_ZEMIN_BELIRTECI[ilk] : 'night-2',
    vakitBagli: sira.includes('vecize'),
    filmVar: sira.includes('hizmetler'),
  }
}
