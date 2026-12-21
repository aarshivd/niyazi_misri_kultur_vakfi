import { defineRouting } from 'next-intl/routing'
import { DILLER, ONTANIMLI_DIL } from '@/lib/diller'

// docs/07 → "Yönlendirme". Sayfa kısa adları her dilde Türkçedir (pathnames yok).
export const routing = defineRouting({
  locales: DILLER,
  defaultLocale: ONTANIMLI_DIL,
  localePrefix: 'always',
  // next-intl'in otomatik `Link: rel="alternate"` başlığı kapalı: proxy veritabanına bağlanamadığı için yayında olmayan dilleri süzemez ve `x-default`
  // olarak öneksiz (yönlenen) adresi bildirir. hreflang `generateMetadata` ile yalnızca yayındaki ve `tamam` dillerden üretilir (görev 17, docs/07).
  alternateLinks: false,
  localeCookie: { name: 'NEXT_LOCALE', maxAge: 60 * 60 * 24 * 365 },
})
