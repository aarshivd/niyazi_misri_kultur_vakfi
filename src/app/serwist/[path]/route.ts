import { randomUUID } from 'node:crypto'
import { createSerwistRoute } from '@serwist/turbopack'

// Servis çalışanı `/serwist/sw.js` (derlemede üretilir, `src/sw.ts`'ten). Yalnızca çevrim dışı sayfası ve amblemi kesin önbelleğe alınır (revizyon her
// derlemede yenilenir; git gerekmez: üretim imajında `.git` olmayabilir). `globPatterns: []`: Serwist'in varsayılanı bütün `public/` görsellerini ve
// `.next/static` dosyalarını (yönetim paneli dahil, ~5,5 MB) ilk ziyarette indirirdi; gerisi çalışma anı önbelleğidir (`src/sw.ts`).
export const { dynamic, dynamicParams, revalidate, generateStaticParams, GET } = createSerwistRoute({
  globPatterns: [],
  additionalPrecacheEntries: [
    { url: '/~offline', revision: randomUUID() },
    // Çevrim dışı sayfasının amblemi.
    { url: '/varsayilan/amblem.svg', revision: randomUUID() },
  ],
  swSrc: 'src/sw.ts',
  useNativeEsbuild: true,
})
