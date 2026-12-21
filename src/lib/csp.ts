// Site sayfalarının içerik güvenliği ilkesi (docs/02 → "Güvenlik"). `next.config.ts` → `headers()` yalnızca ÜRETİM derlemesinde ekler; yönetim paneli
// (`/admin`), API (`/api`) ve `/simge` (kendi ilkesi var) hariçtir (`CSP_KAYNAGI`).
//  - `'unsafe-inline'`: sayfalar önbellekten sunulduğu için nonce kullanılamaz (nonce her isteği dinamik yapardı).
//  - Tarayıcı R2'den görsel yüklemez: görseller `/_next/image` ile aynı alandan gelir, bu yüzden `img-src`'de R2 yoktur.
//  - `frame-src`: yalnızca çerezsiz YouTube (tanıtım filmi penceresi). `frame-ancestors 'self'`: panelin canlı önizlemesi site sayfalarını aynı alandan
//    çerçeve içinde açar; başka bir site çerçeveleyemez.
//  - `upgrade-insecure-requests` YOK: deneme sunucusu (`http://127.0.0.1`) bozulurdu; HTTPS Cloudflare'de zorlanır.
export const SITE_CSP = [
  "default-src 'self'",
  "script-src 'self' 'unsafe-inline'",
  "style-src 'self' 'unsafe-inline'",
  "img-src 'self' data: blob:",
  "font-src 'self'",
  "connect-src 'self'",
  'frame-src https://www.youtube-nocookie.com',
  "worker-src 'self'",
  "manifest-src 'self'",
  "object-src 'none'",
  "base-uri 'self'",
  "form-action 'self'",
  "frame-ancestors 'self'",
].join('; ')

// `next.config.ts` kaynak deseni (path-to-regexp): /admin, /api, /simge, /_next ve uzantılı dosyalar (sw.js, manifest.webmanifest, robots.txt…)
// hariç. Bölüm sınırlı (`(?:/|$)`): `/adminler` gibi yollar yanlışlıkla dışlanmaz. `proxy.ts` eşleştiricisiyle aynı biçim.
export const CSP_KAYNAGI = String.raw`/((?!(?:admin|api|simge|_next)(?:/|$)|.*\..*).*)`

// Her yola (panel ve API dahil) uygulanan güvenlik başlıkları (docs/02 → "Güvenlik"); yalnızca üretim derlemesinde eklenir (`next.config.ts`).
//  - HSTS: HTTPS Cloudflare'de zorlanır; deneme sunucusu (`http://127.0.0.1`) tarayıcıda bu başlığı yok sayar (HSTS yalnızca HTTPS yanıtında geçerlidir).
//    `includeSubDomains`/`preload` YOK: alan adının öteki alt alanları bu sitenin kararı değildir.
//  - `Permissions-Policy`: konum yalnızca kendi alanımızda ("Bana en yakın"); kamera ve mikrofon kapalı.
export const GUVENLIK_BASLIKLARI = [
  { key: 'Strict-Transport-Security', value: 'max-age=31536000' },
  { key: 'X-Content-Type-Options', value: 'nosniff' },
  { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
  { key: 'Permissions-Policy', value: 'geolocation=(self), camera=(), microphone=()' },
] as const

// Tüm yollar (CSP'nin aksine `/admin`, `/api` ve `/simge` dahil).
export const GUVENLIK_KAYNAGI = '/:path*'
