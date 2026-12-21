import createMiddleware from 'next-intl/middleware'
import { routing } from './i18n/routing'

// Next 16'da middleware'in adı proxy. `/` → çerezdeki dil, yoksa Accept-Language, yoksa /tr. Dil öneksiz adres (`/medreseler`, `/yok-boyle`) önekli karşılığına gider.
export default createMiddleware(routing)

// `config` Next tarafından kaynaktan okunur: değer sabit yazılmalıdır. Nokta kaçışı `\\.`: düz dizgede `\.` ters eğik çizgiyi yutar, `.*..*` her adresi
// dışlar ve `/` dışında proxy hiç çalışmazdı (tests/unit/proxy-kapsami.test.ts).
export const config = {
  // /admin, /api, /_next, /simge (logo ve simgeler), /~offline ve uzantılı dosyalar dil öneki almaz (Payload paneli ve API'si, statik dosyalar).
  matcher: ['/((?!(?:admin|api|_next|simge|~offline)(?:/|$)|.*\\..*).*)'],
}
