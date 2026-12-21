// Düzenin ve sayfaların ortak okuduğu kayıtlar: aynı istekte (aynı dil + taslak) tek veritabanı okuması. Okumalar yine `queries.ts`'ten yapılır.
// `generateMetadata` ve sayfa gövdesi aynı kaydı okur; React `cache` ikisini tek sorguya indirir.
import { cache } from 'react'
import type { Dil } from './dil-kodlari'
import { gorunum, risaleSayfasi, siteAyarlari, vakfimizSayfasi, yasalMetinler } from './queries'

export const gorunumOku = cache((dil: Dil, taslak: boolean) => gorunum({ dil, taslak }))
export const ayarlariOku = cache((dil: Dil, taslak: boolean) => siteAyarlari({ dil, taslak }))
export const vakfimizOku = cache((dil: Dil, taslak: boolean) => vakfimizSayfasi({ dil, taslak }))
export const risaleOku = cache((dil: Dil, taslak: boolean) => risaleSayfasi({ dil, taslak }))
export const yasalOku = cache((dil: Dil, taslak: boolean) => yasalMetinler({ dil, taslak }))
