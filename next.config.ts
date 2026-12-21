import { withPayload } from '@payloadcms/next/withPayload'
import { withSerwist } from '@serwist/turbopack'
import type { NextConfig } from 'next'
import createNextIntlPlugin from 'next-intl/plugin'
import path from 'path'
import { fileURLToPath } from 'url'
import { CSP_KAYNAGI, GUVENLIK_BASLIKLARI, GUVENLIK_KAYNAGI, SITE_CSP } from './src/lib/csp'
import { panelIpucuBasliklari } from './src/lib/payload-basliklari'

const __filename = fileURLToPath(import.meta.url)
const dirname = path.dirname(__filename)

const withNextIntl = createNextIntlPlugin('./src/i18n/request.ts')

// R2 herkese açık medya alanı (derlemede de tanımlıdır): next/image bu alandaki görselleri işleyebilsin.
const r2Alani = (() => {
  try {
    return process.env.R2_PUBLIC_URL ? new URL(process.env.R2_PUBLIC_URL) : null
  } catch {
    return null
  }
})()

const nextConfig: NextConfig = {
  // `next dev` kök dizine ajan yönerge dosyası yazmasın.
  agentRules: false,
  // Derleme klasörü. Yalnızca panel test sunucusu (`scripts/test-sunucusu.mjs`) farklı bir ad verir (`.next-panel-test`): Next aynı klasörde ikinci bir
  // geliştirme sunucusunu kilitle reddeder; böylece açık bir `pnpm dev` ile panel testleri birlikte çalışır. `tsconfig.json` ilgili `include` girdilerini taşır.
  distDir: process.env.NEXT_DIST_DIR || '.next',
  // Yalnızca geliştirme sunucusu: görsel testler ve Playwright adresi 127.0.0.1 kullanır (localhost'tan farklı köken sayılır);
  // izin verilmezse /_next/hmr ve istemci parçaları engellenir, sayfa hidrasyon olmadan (etkileşimsiz) kalır.
  allowedDevOrigins: ['127.0.0.1'],
  // Geliştirme göstergesi sol altta durur: sağdan sola (Arapça) sekme çubuğunun "القائمة" düğmesini örter, testlerde tıklamayı ve ekran görüntüsünü bozar.
  devIndicators: false,
  // Site CSP'si yalnızca üretim derlemesinde (docs/02): `next dev` dokunulmaz (geliştirme araçları satır içi betik ve eval kullanır).
  async headers() {
    if (process.env.NODE_ENV !== 'production') return []
    return [
      { source: GUVENLIK_KAYNAGI, headers: [...GUVENLIK_BASLIKLARI] },
      { source: CSP_KAYNAGI, headers: [{ key: 'Content-Security-Policy', value: SITE_CSP }] },
    ]
  },
  images: {
    ...(r2Alani
      ? { remotePatterns: [{ protocol: r2Alani.protocol.replace(':', '') as 'http' | 'https', hostname: r2Alani.hostname }] }
      : {}),
    localPatterns: [
      {
        pathname: '/api/media/file/**',
      },
      { pathname: '/varsayilan/**' },
      { pathname: '/textures/**' },
    ],
  },
  webpack: (webpackConfig) => {
    webpackConfig.resolve.extensionAlias = {
      '.cjs': ['.cts', '.cjs'],
      '.js': ['.ts', '.tsx', '.js', '.jsx'],
      '.mjs': ['.mts', '.mjs'],
    }

    return webpackConfig
  },
  turbopack: {
    root: path.resolve(dirname),
  },
  // Turbopack üretim derlemesi, Payload'ın ürettiği büyük geçiş modülünün (src/migrations, ~250 KB) kaynak haritasını üretirken çöküyor
  // ("generate_source_map was canceled", Next 16.4.3). Geliştirmede kaynak haritası açık kalır; üretimde kapatılır (sunucu hata
  // izleri derlenmiş koda işaret eder). Next güncellenince yeniden denenir.
  // `ISR_DISKE_YAZMA=0` (yalnızca panel test sunucusu, `next start`): sayfa önbelleği belleğe yazılır, `.next` klasörüne yazılmaz; `pnpm start:test` ile paylaşılan
  // derleme klasörü test veritabanının sayfalarıyla kirlenmez.
  // `cssChunking: graph`: küçük CSS dosyaları (Hero, Lessons, Risale… 0,4–4 KB) ortak parçaya katılır; ana sayfa 7 yerine 2 render-engelleyici CSS isteği yapar (HTTP/1.1 Lighthouse labında
  // her istek bir dalga). `requestCost` = fazladan bir CSS isteğinin bayt maliyeti (varsayılan 20000).
  experimental: {
    cssChunking: { type: 'graph', requestCost: 60000 },
    turbopackSourceMaps: process.env.NODE_ENV !== 'production',
    ...(process.env.ISR_DISKE_YAZMA === '0' ? { isrFlushToDisk: false } : {}),
  },
}

// `withSerwist`: `esbuild` sunucu paketlerine dışarıdan alınır (servis çalışanını `/serwist/sw.js` rotası derler).
const payloadli = withPayload(withNextIntl(withSerwist(nextConfig)), { devBundleServerPackages: false })

// `withPayload` her yanıta `Accept-CH`/`Vary`/`Critical-CH: Sec-CH-Prefers-Color-Scheme` ekler (yalnızca panel teması için). Chrome `Critical-CH` gören her gezinmeyi ipucuyla
// YENİDEN gönderir: site sayfaları iki kez istenir (Lighthouse `redirects`, ~0,6 s) ve çevrim dışı önbellek bozulur. Bu üç başlık yalnızca `/admin`'de kalır.
const nihaiYapilandirma: NextConfig = {
  ...payloadli,
  async headers() {
    return panelIpucuBasliklari((await payloadli.headers?.()) ?? [])
  },
}

export default nihaiYapilandirma
