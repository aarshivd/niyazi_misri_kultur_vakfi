// Sayfalar blok bileşenlerinin ortak sözleşmesi: `[...rest]/page.tsx` veriyi bir kez okur, bloklar yalnızca çizer. Liste blokları
// (ders, duyuru) kendi verisini `queries.ts` üzerinden `guvenliBolum()` ile okur (ana sayfa bölüm sözleşmesi gibi).
import type { Dil } from '@/lib/diller'
import type { PublicAyarlar, PublicGorunum, PublicSayfa, SayfaBloguTuru } from '@/lib/public-dto'
import type { Ton } from '@/lib/sayfa-bloklari'

export type SayfaBlokCtx = {
  dil: Dil
  /** Panel önizlemesi (taslak kipi); yalnızca `queries.ts` fonksiyonlarına geçirilir. */
  taslak: boolean
  /** Sunucunun "şimdi"si (`now()`): saate bağlı ilk çizim bununla yapılır. */
  an: Date
  gorunum: PublicGorunum
  ayarlar: PublicAyarlar
  sayfaBasligi: PublicSayfa['title']
}

export type BlokProps<T extends PublicSayfa['layout'][number]['blockType']> = {
  blok: SayfaBloguTuru<T>
  ctx: SayfaBlokCtx
  /** Bloğun sayfadaki sırası (başlık kimliği için). */
  sira: number
  /** Bir sonraki bloğun zemin tonu (sayfa başlığının alt solması buna iner); son blokta null. */
  sonrakiTon: Ton | null
  /** Çevirisi tamamlanmamış dilde ilk içerik bloğunun başında "Bu içerik henüz çevrilmedi." notu. */
  ceviriNotu: boolean
}
