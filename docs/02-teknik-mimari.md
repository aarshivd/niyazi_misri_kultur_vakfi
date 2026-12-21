# 02 · Teknik mimari

![Mimari](gorseller/mimari.png)

_Namaz vakitleri 12 yer için alınır: Battalgazi ve Yeşilyurt tek "Merkez" sayılır (`08-entegrasyonlar.md`). İmaj GitHub Actions'ta derlenir,
Coolify GHCR'den çeker (`09-yayin-ve-isletim.md`)._

## Özet

Site ve yönetim paneli tek bir Next.js uygulamasıdır: Payload CMS uygulamanın içinde çalışır, veriler PostgreSQL'de,
görseller Cloudflare R2'de durur. Uygulama tek bir küçük sunucuda (Hetzner, Coolify ile) çalışır; Cloudflare önde DNS,
SSL ve önbellek işini ücretsiz üstlenir. Ziyaretçi ve editör istekleri Cloudflare'den geçerek uygulamaya ulaşır; dış
servislere yalnızca zamanlanmış işler bağlanır. Dış servis çökse de site kendi veritabanından okumaya devam eder.

## Teknoloji seçimleri

Sürümler Ekim 2026 itibarıyla günceldir. Kurulumda **her paketin güncel kararlı sürümü** kurulur ve `package.json`'da
tam sürümle sabitlenir. Payload'ın `peerDependencies` aralığı Next.js sürümünü belirler: Payload'ın desteklediği en
yeni Next.js kullanılır (aşağıdaki 16.4 hedeftir, uyumsuzsa Payload'ın izin verdiği sürüme inilir).

| Katman | Seçim | Sürüm (hedef) | Not |
|---|---|---|---|
| Çalışma ortamı | Node.js | 24 LTS (≥ 24.22.1) | `.nvmrc` ve `engines` |
| Paket yöneticisi | pnpm | güncel kararlı | `packageManager` alanıyla sabitlenir (Corepack) |
| Uygulama çatısı | Next.js (App Router) | 16.4 | Next 16'da `middleware.ts` → `proxy.ts` |
| İçerik yönetimi | Payload CMS | 3.92 | Next uygulamasının içinde; alan düzeyinde çok dil, sağdan sola panel |
| Veritabanı | PostgreSQL + `@payloadcms/db-postgres` | 17 veya üstü | Geliştirmede Docker (`docker-compose.yml`) |
| Dil | TypeScript (strict) | — | `payload generate:types` ile tipler |
| Arayüz çevirileri | next-intl | 4.14 | `/tr`, `/en`, `/ar`, `/ku`, `/zza` |
| Stil | Tailwind CSS | 4.3 | `design/tailwind-theme.css`; mantıksal özellikler (`ms-`, `pe-`, `start-`…) |
| Yazı tipleri | yerel kırpılmış `.woff2` dosyaları + `@font-face` (`07-cok-dillilik-ve-rtl.md` → "Yazı tipleri") | — | Playfair Display, Inter, Amiri, Noto Sans Arabic |
| Uygulama gibi kullanım | Serwist (`@serwist/turbopack`) + `web-push` | 9.5 | Ana ekrana ekleme, çevrim dışı sayfa, bildirim |
| Medya | Cloudflare R2 + `@payloadcms/storage-s3`, `sharp` | — | Görsel boyutları Payload'da üretilir |
| SEO | `@payloadcms/plugin-seo` | 3.92 | Payload ile aynı sürüm |
| Panel önizlemesi | `@payloadcms/live-preview-react` | 3.92 | Sunucu tarafı canlı önizleme (`RefreshRouteOnSave`); Payload ile aynı sürüm |
| Arayüz metni doğrulaması | `@formatjs/icu-messageformat-parser` | güncel kararlı | Panelden değiştirilen metinlerde ICU ve yer tutucu denetimi |
| Site içi arama | Payload Local API + normalleştirilmiş `searchText` alanı | — | Veri küçük; ayrı arama eklentisi gerekmez (`06-veri-modeli.md`) |
| Doğrulama | zod | — | API girdileri ve seed |
| Test | Vitest, Playwright | — | Birim + uçtan uca + görsel karşılaştırma |
| Sunucu ve yayın | Hetzner bulut + Coolify | Coolify 4.5 | Docker imajı, otomatik yayın |

Payload 4 beta aşamasındadır; proje 3.x ile başlar.

## Klasör yapısı (hedef)

```
src/
  app/
    layout.tsx                     # yalnızca {children} döner (next-intl kalıbı; kök not-found için gerekli)
    not-found.tsx                  # dil öneki olmayan bilinmeyen adres: kendi <html lang="tr">'si, /tr bağlantısı
    (frontend)/
      [locale]/
        layout.tsx                 # <html lang dir className=yazı tipleri>, üst çubuk, alt bilgi, sekme çubuğu; generateStaticParams → []
        page.tsx                   # ana sayfa
        vakfimiz/page.tsx
        risale-i-nur/page.tsx
        programlar/page.tsx        # ?ders= paneli istemci tarafında
        medreseler/page.tsx        # ?medrese= paneli istemci tarafında
        duyurular/page.tsx
        duyurular/[slug]/page.tsx
        kayit-ve-iletisim/page.tsx
        kvkk/page.tsx  cerez-politikasi/page.tsx  kunye/page.tsx
        [...rest]/page.tsx         # tek parçalı adres yayındaki bir Sayfalar kaydıysa onu çizer (eski kısa ad → 308); değilse notFound()
        not-found.tsx
      globals.css                  # @import "tailwindcss"; @import "./theme.css"; @import "./temalar.css";
      theme.css                    # design/tailwind-theme.css kopyası
      temalar.css                  # design/temalar.css kopyası (<html data-tema data-ton>)
    (offline)/                     # dil öneki olmayan, kendi <html>'ini çizen düzen (proxy dışında)
      layout.tsx                   # <html lang="tr">, aynı yazı tipleri ve globals.css; dili istemcide çerezden seçer
      ~offline/page.tsx            # Serwist çevrim dışı yedek sayfası
    (payload)/                     # create-payload-app'in ürettiği admin ve REST rotaları
    api/
      harita/[medrese]/route.ts    # 302 → haritalar uygulaması
      takvim/[dosya]/route.ts      # tumu.ics · medrese-<kisa-ad>.ics · ders-<kisa-ad>.ics
      vakitler/route.ts            # ?yer=merkez → bugün + yarın
      en-yakin/route.ts            # POST {lat,lng} → [{slug, km}] (koordinat dönmez)
      bildirim/route.ts            # POST abone ol · DELETE abonelikten çık
      ara/route.ts                 # ?q=&dil= → site içi arama sonuçları
      saglik/route.ts              # sağlık kontrolü (Coolify, izleyici)
      saglik/denetim/route.ts      # son gece denetimi temiz mi: 200 / 503 (izleyici)
      cron/[is]/route.ts           # yenile · namaz-vakitleri · site-denetimi (Bearer CRON_SECRET; Coolify zamanlanmış görevleri çağırır)
      onizleme/route.ts            # taslak kipini açar (panel girişi gerekir) · onizleme/kapat/route.ts
    simge/[ad]/route.ts            # logo ve uygulama simgeleri (Görünüm ve düzen → logo, appIcon; ?v= sürümlü)
    manifest.ts  robots.ts  sitemap.ts
  collections/  globals/  fields/  hooks/  access/
  payload/surumler.ts              # taslak, otomatik kayıt, zamanlanmış yayın ayarı (docs/12)
  panel/                           # yalnızca yönetim paneli: bileşenler (denetim kutusu, sayaç, yayın onayı…), Site durumu görünümü
  components/                      # ortak bileşenler (docs/04-sayfalar/00-ortak-bilesenler.md)
  sections/                        # ana sayfa ve iç sayfa bölümleri
  blocks/                          # Sayfalar blokları (config + bileşen; docs/12)
  i18n/  routing.ts  request.ts  navigation.ts
  messages/  tr.json  en.json  ar.json  ku.json  zza.json
  lib/                             # config (ortam), now (SITE_NOW), intl (tarih/saat, Europe/Istanbul), ders-takvimi, kayit (isOpen),
                                   # yer (placeLabel), diller (liveLocaleOrRedirect), queries (publishedWhere), public-dto,
                                   # normalize, rate-limit, whatsapp, telefon, share, ics, vakitler/,
                                   # icerik-sinirlari, etki, iliskiler, adresler, onizleme, yenile, varsayilanlar,
                                   # arayuz-metinleri, denetim/, site-durumu/ (docs/12 → "Kod yerleşimi")
  jobs/                            # namaz vakitleri, bildirim gönderimi, site denetimi (Payload Jobs)
  migrations/                      # payload migrate:create çıktıları; index.ts → prodMigrations
  payload.config.ts
  instrumentation.ts               # açılış koruması: APP_ENV=production iken SITE_NOW tanımlıysa uygulama başlamaz
  proxy.ts                         # next-intl yönlendirmesi
  sw.ts                            # Serwist servis çalışanı
public/  icons.svg  textures/sis.webp  (logo, uygulama simgeleri)
src/lib/geo/malatya-ilceler.json      (ilçe haritası; MalatyaMap bileşenine içe aktarılır, ayrı ağ isteği yok)
seed/   (paketteki seed/ klasörü)
scripts/  seed.ts  cron.mjs  db-sifirla.mjs  ceviri-eksikleri.mjs  ceviri-durumu.ts  denetle/ (icerik, konum, yer-tutucu)
docker/   postgres-init.sql (yerel test veritabanı)
tests/  unit/  e2e/  visual/
```

## Sayfalar, veri ve önbellek

- **İlk ziyarette üretim + zamanlı yenileme (ISR):** Tüm sayfalar sunucuda üretilir ve önbelleğe alınır. Derleme veritabanına bağlanmaz:
  `generateStaticParams` boş dizi döner, her sayfa ilk ziyarette üretilip önbellekten sunulur (`09-yayin-ve-isletim.md` → "Docker imajı").
  Next 16'nın `cacheComponents` seçeneği **açılmaz** (boş `generateStaticParams`'a izin vermez). Tarih içeren sayfalar (ana sayfa, Programlar, Medreseler, Duyurular, Kayıt ve İletişim) ayrıca
  `revalidate = 3600` taşır ve her gece 00.01'de (Europe/Istanbul) yenilenir; böylece "bu hafta" her pazartesi, kayıt durumu
  son başvuru geçince kendiliğinden değişir. Gece yenilemesini Coolify zamanlanmış görevi `/api/cron/yenile` çağrısıyla yapar
  (`revalidatePath` yalnızca bir istek içinde çalışır; Payload işinden çağrılamaz).
- **Ortama bağlı değerler çalışma anında okunur:** `lib/config.ts` (yalnızca sunucu) `SITE_URL`, `VAPID_PUBLIC_KEY`, `APP_ENV` değerlerini
  verir; istemci bileşenleri bunları prop olarak alır, `process.env` okumaz (`NEXT_PUBLIC_` yok). Böylece aynı imaj her ortamda çalışır.
- **Zaman tek kaynaktan:** sunucu kodunda `new Date()` yazılmaz, `lib/now.ts` → `now()` kullanılır. `SITE_NOW` tanımlıysa (görsel
  test, deneme) o an döner; `APP_ENV=production` iken `SITE_NOW` tanımlıysa `instrumentation.ts` açılışta hata verir.
- **Anında yenileme:** Payload `afterChange` / `afterDelete` kancaları, kaydın **yayındaki hâli değişince** (yayınlama — zamanlanmış dahil —,
  yayından kaldırma, yayındaki kaydı çöpe atma veya geri yükleme, kalıcı silme) etkilenen adresleri beş dilde yeniler (ör. bir ders değişince
  ana sayfa, Programlar, Medreseler; bir medrese değişince ana sayfa, Medreseler, Programlar). Taslak ve otomatik kayıt yenileme yapmaz.
  Adresleri `src/lib/etki.ts` hesaplar. Yol açıkça seçilir: panelden gelen istek (`req.payloadAPI === 'REST'`) `revalidatePath` çağırır; Local
  API yazmaları (`'local'`: Payload işleri — zamanlanmış yayın dahil —, betikler, kendi uç noktalarımız) `/api/cron/yenile`'ye iç istekle
  yeniletir (`06-veri-modeli.md` → "Ortak kurallar").
- **Taslak kipi:** panelin canlı önizlemesi `/api/onizleme` ile Next taslak kipini açar; sayfalar o zaman taslak veriyle ve önbelleksiz çizilir
  (`12-yonetim-paneli.md` → "Canlı önizleme"). Ziyaretçi hiçbir zaman taslak görmez.
- **Sunucu sayfası `searchParams` okumaz.** Panel (`?medrese=`, `?ders=`) ve filtreler istemci bileşeninde
  `useSearchParams` ile okunur (`<Suspense>` içinde). `<Suspense>`'in **fallback'i aynı listenin varsayılan hâlidir**
  (filtresiz, panel kapalı); böylece statik HTML tüm içeriği taşır, JavaScript'siz ziyaretçi ve arama motoru listeyi görür.
  Sayfa tüm medrese ve derslerin **güvenli** verisini taşır; panel sunucuya istek atmadan açılır. Panel açılınca `router.push(?medrese=…, { scroll: false })`, kapanınca `router.back()`
  (sayfaya doğrudan panel adresiyle gelindiyse `router.replace` ile parametre silinir).
- **Saate bağlı küçük hesaplar istemcide düzeltilir:** sıradaki üç ders, geçmiş derslerin gizlenmesi, kayıt geri sayımı,
  sıradaki namaz vakti ve kalan süre. Sunucu çıktısı aynı mantıkla üretilir; istemci yüklenince (Europe/Istanbul saatine göre)
  günceller. Hidrasyon uyuşmazlığı oluşturmamak için bu değerler `useEffect` sonrası yazılır.
- **Veri erişimi:** Sayfalar Payload **Local API** ile okur (`getPayload({ config })`). Local API erişim kurallarını uygulamaz;
  bu yüzden herkese açık her sorgu `lib/queries.ts` üzerinden yapılır: `publishedWhere()` (taslak çıkmaz), `depth: 0` ve açık
  `select` (ilişkili kaydın gizli alanı sızmaz). Sayfaya ve istemci bileşenlerine giden veri `lib/public-dto.ts` içindeki
  izin listeli dönüştürücülerden geçer; **medrese koordinatı hiçbir zaman bu nesnelere girmez**.

| Adres | Üretim | Yenileme |
|---|---|---|
| `/[dil]`, `/[dil]/programlar`, `/[dil]/medreseler`, `/[dil]/duyurular`, `/[dil]/duyurular/[slug]`, `/[dil]/kayit-ve-iletisim` | İlk ziyarette (ISR) | `revalidate = 3600` · gece · kanca |
| `/[dil]/vakfimiz`, `/[dil]/risale-i-nur`, yasal sayfalar | İlk ziyarette (ISR) | gece · kanca |
| `/[dil]/[sayfa]` (Sayfalar; `[...rest]` rotası) | İlk ziyarette (ISR) | `revalidate = 3600` (rotanın tamamı; rota ayarı kayda göre değişemez ve liste blokları tarih içerir) · gece · kanca |
| `/api/onizleme`, `/api/saglik/denetim` | Sunucuda | `no-store` |
| `/simge/[ad]` (`logo`, `32.png`, `180.png`, `192.png`, `512.png`, `maskable-512.png`) | Sunucuda | `public, max-age=31536000, immutable` (adres `?v=<sürüm>` taşır; görsel değişince sürüm değişir). SVG logo `Content-Security-Policy: default-src 'none'; style-src 'unsafe-inline'` ve `nosniff` ile |
| `/manifest.webmanifest` | Sunucuda (`force-dynamic`) | Simge adresleri Görünüm ve düzen'deki sürümü taşır |
| `/api/harita/[medrese]` | Sunucuda | `Cache-Control: private, no-store`; `X-Robots-Tag: noindex, nofollow`; hız sınırı |
| `/api/takvim/[dosya]` | Sunucuda | `s-maxage=3600` (yalnızca yayımlanmış/aktif kayıtlar) |
| `/api/vakitler` | Sunucuda | `s-maxage=3600`, gün değişimine kadar |
| `/sitemap.xml`, `/robots.txt` | Sunucuda (`force-dynamic`) | Her istekte; derlemede veritabanı gerekmesin diye |
| `/api/en-yakin`, `/api/bildirim`, `/api/ara` | Sunucuda | Önbelleğe alınmaz (`no-store`); hız sınırı |
| `/api/cron/[is]` | Sunucuda | `no-store`; `Authorization: Bearer $CRON_SECRET` yoksa `401` |

"gece" = `/api/cron/yenile` tüm sayfaları yeniler (`revalidatePath('/', 'layout')`); "kanca" = kaydın yayındaki hâli değişince (taslak kaydı yenilemez)
`06-veri-modeli.md` → "Yenileme tablosu"ndaki adresler. Tek doğruluk kaynağı o tablodur.

HTML sayfaları Cloudflare'de **önbelleğe alınmaz** (Cloudflare'in varsayılanı; "Cache Everything" kuralı kurulmaz). Önbellek Next'in
kendi sayfa önbelleğidir; böylece panelden yapılan değişiklik `revalidatePath` ile anında görünür.

## Payload yapılandırması (özet)

- Rotalar: yönetim paneli `/admin`, REST `/api` (Payload'ın kendi yolları). GraphQL kapatılır (`graphQL.disable: true`).
- **Erişim:** `media` dışındaki tüm koleksiyonların `read` erişimi yalnızca giriş yapmış kullanıcıya açıktır (medya dosyaları ve alt
  metinleri zaten herkese açık görsellerdir); site verisini sunucuda Local API ile okur. Böylece `/api/madrasas` gibi REST adresleri
  ziyaretçiye veri vermez (`403`). Medrese `location` grubu alan düzeyinde yalnızca yönetici/editör tarafından okunur. Local API bu
  kuralları atladığı için asıl koruma `lib/queries.ts` ve `lib/public-dto.ts`'dir (yukarıda).
- Yerelleştirme: `tr, en, ar (rtl), ku, zza`; `defaultLocale: 'tr'`, `fallback: true`. Panel dili Türkçe (`@payloadcms/translations` tr).
- Taslak ve sürüm: bütün içerik koleksiyonlarında ve tekil kayıtlarda `versions.drafts` açık (otomatik kayıt, zamanlanmış yayın, 50 sürüm);
  içerik koleksiyonlarında ve medyada `trash: true`; belge kilidi açık (öntanımlı); canlı önizleme `admin.livePreview` ile (telefon, tablet,
  masaüstü kırılımları). Ayrıntı `12-yonetim-paneli.md`.
- Görseller: `sharp` ile `thumb` (400w), `card` (800w), `wide` (1600w) WebP ve `og` (1200 × 630 JPEG) boyutları (`06-veri-modeli.md` →
  `media`); R2'ye yüklenir. Alt metin
  zorunlu ve yerelleştirilmiş.
- Veritabanı geçişleri: geliştirmede Payload'ın şema eşitlemesi (`push`) açıktır. Geçiş dosyası ilk yayına kadar tek (`pnpm db:gecis-yenile`),
  sonrasında artımlıdır (`pnpm payload migrate:create <ad> --skip-empty`; ayrıntı `09-yayin-ve-isletim.md` → "Yerel geliştirme"). Deneme ve
  üretimde `prodMigrations` bekleyen geçişleri açılışta uygular (`src/migrations/index.ts`); ayrı `payload migrate` adımı gerekmez.
  Adaptör ayarı ortama bağlıdır:

  ```ts
  postgresAdapter({
    pool: { connectionString: process.env.DATABASE_URI },
    push: process.env.APP_ENV === 'development',
    prodMigrations: ['staging', 'production'].includes(process.env.APP_ENV ?? '') ? migrations : undefined,
  })
  ```

  Neden: push ile kurulmuş bir veritabanında Payload 3.92'nin `migrate` işlemi "dev mode" uyarısı sorar ve terminal yoksa süreci
  **`process.exit(0)` ile sessizce kapatır**. Bu yüzden (1) yerelde `pnpm build && pnpm start` (`APP_ENV=development`) geçiş çalıştırmaz,
  şemayı `pnpm dev`/`pnpm seed` eşitlemiş olmalıdır; (2) deneme/üretim veritabanına push **hiçbir zaman** yapılmaz (oraya seed gerekirse
  `APP_ENV=staging|production` ile çalıştırılır, `09-yayin-ve-isletim.md`).
- Arka plan işleri: Payload Jobs kuyruğu **namaz vakti çekimi**, **bildirim gönderimi**, **site denetimi** ve Payload'ın **zamanlanmış yayın**
  görevi (`schedulePublish`) için kullanılır; uzun yaşayan sunucuda
  `jobs.autoRun` (dakikada bir). Payload ilk istekte başlar; izleyicinin 5 dakikada bir çağırdığı `/api/saglik` yeniden başlatmadan
  sonra da işlerin dönmesini sağlar. İşler yazarken `context: { disableRevalidate: true, fromJob: true }` geçer; sayfa yenilemesi işte
  yapılmaz (yukarıda, `/api/cron/yenile`). Zamanlama görevin kendi `schedule` alanıyla yapılır (Payload 3.92: `schedule: [{ cron, queue }]`;
  `autoRun` aynı kuyruğu çalıştırır ve zamanlamayı yürütür; şemaya `payload_jobs_stats` tablosunu ekler). Namaz vakti görevi UTC `5 21 * * *`.
  Yedek tetikleyici: `/api/cron/namaz-vakitleri` (Bearer `CRON_SECRET`).
- Ayrıntılı alanlar: `06-veri-modeli.md`.

## Güvenlik

- `/admin` önüne **Cloudflare Access** (yalnızca tanımlı e-postalar); Payload'da güçlü şifre ve `maxLoginAttempts: 5`, `lockTime: 10 dk`.
- Güvenlik başlıkları `next.config.ts` → `headers()`: HSTS, `X-Content-Type-Options: nosniff`, `Referrer-Policy: strict-origin-when-cross-origin`,
  `Permissions-Policy` (`geolocation=(self)`, `camera=()`, `microphone=()`), ve site sayfaları için CSP (tek satır):

  ```
  default-src 'self'; script-src 'self' 'unsafe-inline'; style-src 'self' 'unsafe-inline'; img-src 'self' data: blob:;
  font-src 'self'; connect-src 'self'; frame-src https://www.youtube-nocookie.com; worker-src 'self'; manifest-src 'self';
  object-src 'none'; base-uri 'self'; form-action 'self'; frame-ancestors 'self'
  ```

  `frame-ancestors 'self'`: yönetim panelinin canlı önizlemesi site sayfalarını aynı alandan çerçeve içinde açar; başka bir site çerçeveleyemez
  ([Payload sunucu tarafı canlı önizleme](https://payloadcms.com/docs/live-preview/server)).

  `'unsafe-inline'` gereklidir: sayfalar önbellekten sunulduğu için nonce kullanılamaz (nonce her isteği dinamik yapar). Tarayıcı R2'den
  görsel yüklemez: panelden yüklenen görseller `next/image` üzerinden aynı alandan (`/_next/image`) gelir; Next SVG'yi dönüştürmediği için
  logo `/simge/logo` yolundan sunulur. Bu yüzden `img-src`'de R2 alanı gerekmez. Tek istisna `og:image` meta etiketidir (görselin `og` boyutunun
  R2'deki mutlak adresi): tarayıcı onu yüklemez, yalnızca bağlantı önizleme botları okur. CSP yalnızca üretim derlemesinde
  eklenir (`next dev` dokunulmaz). Payload yönetim paneli rotalarına (`/admin`) site CSP'si uygulanmaz.
  Cloudflare'de Rocket Loader ve E-posta Adresi Gizleme kapalıdır (sayfaya betik eklerler, CSP'yi bozarlar).
- API uç noktaları zod ile doğrular. Uygulama içi hız sınırı (`lib/rate-limit.ts`, bellek içi, kayan pencere) istemci IP'sini
  **`CF-Connecting-IP`** başlığından alır (yalnızca geliştirmede `x-forwarded-for`'un ilk değerine düşer). Sınırlar (IP başına dakikada):
  `/api/en-yakin` 10, `/api/bildirim` 10, `/api/harita` 20, `/api/ara` 30; aşımda `429` + `Retry-After`. Sunucu güvenlik duvarı 80/443'ü
  yalnızca Cloudflare IP aralıklarına açar (`09-yayin-ve-isletim.md`); bu yüzden başlık taklit edilemez. Üretimde `CF-Connecting-IP` taşımayan
  istek yalnızca sunucunun kendi içinden (`INTERNAL_URL`) gelebilir; hız sınırından muaftır (gece denetiminin taraması, iç yenileme istekleri).
- Gizli değerler yalnızca ortam değişkenlerinde (`09-yayin-ve-isletim.md`); depoya `.env` girmez.
- `/api/onizleme` ve `/api/panel/*` Payload oturumu ister (`payload.auth`); önizleme adresi yalnızca kendi alanımızdaki bir yola yönlendirir
  (açık yönlendirme yok). Taslak kipindeki sayfa da DTO ve konum korumalarından geçer.

## Performans ve erişilebilirlik hedefleri

- Telefonda Lighthouse: Performans ≥ 90, Erişilebilirlik ≥ 95, En iyi uygulamalar ≥ 95, SEO ≥ 95 (ölçüm yöntemi ve CI alt sınırı: `10-test-ve-kabul.md` → "Denetim betikleri").
- Görseller `next/image` ile (`sizes` doğru), ana gösterim görseli `priority`; yazı tipleri yerel, kırpılmış dosyalarla (`07-cok-dillilik-ve-rtl.md` → "Yazı tipleri"): Lighthouse'un simüle ağında LCP'den önce başlayan her isteğin baytı LCP'ye eklenir, bu yüzden ilk boyamanın yanında inen yazı tipi ve betik baytı doğrudan puandır. İstemci paketine ağır kütüphane (ör. Zod) girmez (`tests/unit/kaynak-taramasi.test.ts` denetler); ekran altı bölümler `content-visibility: auto` ile geç çizilir.
- WCAG 2.2 AA: metin kontrastı ≥ 4,5:1, klavyeyle tam gezinme, panelde odak hapsi ve `Esc`, ekran okuyucu etiketleri
  (tasarımdaki `aria-label`'lar `design/ekranlar` içinde hazır).

## Kaynaklar

[Payload 3.92 sürüm notları](https://github.com/payloadcms/payload/releases/tag/v3.92.0) ·
[Kurulum](https://payloadcms.com/docs/getting-started/installation) ·
[Yerelleştirme](https://payloadcms.com/docs/configuration/localization) ·
[Postgres](https://payloadcms.com/docs/database/postgres) ·
[Depolama](https://payloadcms.com/docs/upload/storage-adapters) ·
[Erişim kontrolü](https://payloadcms.com/docs/access-control/overview) ·
[Jobs Queue](https://payloadcms.com/docs/jobs-queue/overview) ·
[Canlı önizleme](https://payloadcms.com/docs/live-preview/overview) ·
[Taslaklar](https://payloadcms.com/docs/versions/drafts) ·
[Next.js 16](https://nextjs.org/blog/next-16) ·
[next-intl yönlendirme](https://next-intl.dev/docs/routing/setup) ·
[Tailwind CSS 4.3](https://tailwindcss.com/blog/tailwindcss-v4-3) ·
[Serwist + Turbopack](https://serwist.pages.dev/docs/next/turbo)
