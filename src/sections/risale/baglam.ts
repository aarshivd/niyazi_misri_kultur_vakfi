// Risale-i Nur sayfası bölümlerinin ortak sözleşmesi: sayfa veriyi bir kez okur, bölümler yalnızca çizer.
import type { Dil } from '@/lib/diller'
import type { PublicEser, PublicRisale } from '@/lib/public-dto'

export type RisaleCtx = { dil: Dil; sayfa: PublicRisale }
export type EserCtx = { dil: Dil; eserler: PublicEser[] }

// reference.css `.sec.rs`: 80 px (≤700 px'te 56 px). Sayfa içi gezinme bağlantısı yapışkan çubukların altına kayar (Vakfımız ile aynı:
// telefonda üst çubuk 60 + gezinme 56 + 1 px kenarlık, masaüstünde 64 + 1 px).
export const BOLUM = 'relative scroll-mt-[117px] py-14 md:scroll-mt-[65px] md:py-20'
// reference.css `.h2`: 52 px / 1,1 (telefon 34 px), üstte 16 px.
export const H2 = 'mt-4 font-serif text-[34px] leading-[1.1] font-semibold tracking-[-.006em] text-balance wrap-anywhere md:text-h2'
