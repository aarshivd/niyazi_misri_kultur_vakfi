// Ana sayfa bölümlerinin ortak sözleşmesi. Her bölüm `Home<Ad>(ctx)` adlı async SUNUCU bileşenidir: kendi verisini `queries.ts` üzerinden
// `guvenliBolum()` ile okur (hata verirse null döner = bölüm çizilmez) ve yalnızca dar, izin listeli verileri istemci bileşenine geçirir.
import type { Dil } from '@/lib/diller'
import type { PublicAyarlar, PublicGorunum } from '@/lib/public-dto'

export type HomeCtx = {
  dil: Dil
  /** Panel önizlemesi (taslak kipi); yalnızca `queries.ts` fonksiyonlarına geçirilir. */
  taslak: boolean
  /** Sunucunun "şimdi"si (`now()`): saate bağlı ilk çizim bununla yapılır. */
  an: Date
  gorunum: PublicGorunum
  ayarlar: PublicAyarlar
  /** Bu bölüm ana gösterimden sonraki ilk görünür bölüm mü? Öyleyse `ILK_BOLUM_SINIFI` uygulanır. */
  ilk: boolean
}

// reference.css `.rn` üst boşlukları: ≥1101 px 176, ≤1100 px 84, ≤700 px 56 (docs/12 → "Ana sayfa bölümleri" madde 3). Mobil öncelikli yazıldı.
// Ana gösterimin kısayol şeridi masaüstünde bu bölümün üstüne taşar (−92 px); bu yüzden yalnızca ilk görünür bölüm bunu alır.
export const ILK_BOLUM_SINIFI = 'pt-14 md:pt-[84px] lg:pt-44'

// reference.css `.sec`: 80 px (≤700 px'te 64 px) dikey boşluk. İlk bölüm üst boşluğu `ILK_BOLUM_SINIFI` ile değiştirir.
export const BOLUM_SINIFI = 'relative py-16 md:py-20'
