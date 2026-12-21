# 09 · Yayın ve işletim

## Barındırma ve maliyet

Aylık gider yaklaşık **6–10 €** (KDV hariç; 27 Ekim 2026 fiyatları). Alan adı vakıf tarafından alınır.

| Kalem | Seçim | Aylık |
|---|---|---|
| Sunucu | Hetzner CX23: 2 vCPU, 4 GB bellek, 40 GB NVMe; Almanya veya Finlandiya | 5,99 € |
| Yayın aracı | Coolify 4.5, kendi sunucumuzda | 0 |
| DNS, SSL, önbellek, panel koruması | Cloudflare ücretsiz plan + Cloudflare Access (Zero Trust ücretsiz katman) | 0 |
| Medya deposu | Cloudflare R2; 10 GB depolama ve ayda 1 milyon yazma işlemine kadar | 0 |
| Yedek kutusu (isteğe bağlı) | Hetzner Storage Box BX11, 1 TB | 3,20 € |

- **Stok:** 27 Ekim'de Hetzner CX planları "mevcut değil" etiketi taşıyordu. Stok gelmezse aynı güçteki CPX22 (aylık 19,99 €) veya yerli bir VPS seçilir.
- **Veri yeri:** Sunucu Almanya/Finlandiya'dadır. Sitede ziyaretçi verisi toplanmadığından yurt dışına aktarılan kişisel veri panel kullanıcıları ve
  bildirim abonelikleriyle sınırlıdır; aydınlatma metninde belirtilir. Türkiye'de barındırma istenirse yerli sağlayıcı seçilir (mimari değişmez).

## Ortam değişkenleri

`.env.example` paketle gelir; gerçek değerler yalnızca Coolify'da ve yerel `.env` dosyasında durur (depoya girmez).

| Değişken | Zorunlu | Açıklama |
|---|---|---|
| `APP_ENV` | ✓ | `development` · `staging` · `production`. `staging` iken sayfalar `noindex` ve `robots.txt` her şeyi kapatır; `production` iken `SITE_NOW` tanımlıysa uygulama açılmaz; push yalnızca `development`'ta, `prodMigrations` yalnızca `staging`/`production`'da |
| `DATABASE_URI` | ✓ | `postgres://kullanici:sifre@sunucu:5432/niyazimisri` |
| `PAYLOAD_SECRET` | ✓ | En az 32 karakter rastgele (`openssl rand -hex 32`) |
| `SITE_URL` | ✓ | `https://<alan>` (sonunda / yok). Yalnızca sunucuda, çalışma anında okunur |
| `R2_ACCOUNT_ID`, `R2_ACCESS_KEY_ID`, `R2_SECRET_ACCESS_KEY`, `R2_BUCKET` | yayında ✓ | Medya deposu |
| `R2_PUBLIC_URL` | yayında ✓ | `https://medya.<alan>`. **Derlemede de** verilir (`images.remotePatterns`; Docker `--build-arg`) |
| `VAPID_PUBLIC_KEY`, `VAPID_PRIVATE_KEY`, `VAPID_SUBJECT` | ✓ | Bildirim anahtarları (`pnpm exec web-push generate-vapid-keys`; `VAPID_SUBJECT` `mailto:` veya `https:` ile başlar). Açık anahtar istemciye sunucu bileşeninden prop olarak geçer. Biri eksikse bildirim düğmesi çizilmez / gönderim işi uyarı yazar. Anahtar çifti sonradan değişirse mevcut abonelikler geçersiz olur (tarayıcılar yeni anahtarla yeniden abone olur) |
| `DIYANET_EMAIL`, `DIYANET_PASSWORD` | | Yoksa yalnızca Aladhan |
| `CRON_SECRET` | ✓ | `/api/cron/*` uç noktalarının gizli anahtarı (Coolify zamanlanmış görevleri ve Local API yazmalarının — zamanlanmış yayın, işler, panel uç noktaları — iç yenileme isteği kullanır) |
| `INTERNAL_URL` | | Uygulamanın kendi içinden ulaşıldığı adres; öntanımlı `http://127.0.0.1:3000`. Gece denetiminin taraması ve Local API yazmalarının (zamanlanmış yayın, işler) yenileme isteği (`/api/cron/yenile`) kullanır; yalnızca uygulama başka bir bağlantı noktasında çalışıyorsa verilir |
| `CLOUDFLARE_ZONE_ID`, `CLOUDFLARE_API_TOKEN` | | İsteğe bağlı: Acil kaldır görselin R2 adreslerini Cloudflare önbelleğinden de temizler (ücretsiz API; yetki: Zone → Cache Purge). Yoksa sonuç "önbelleği elle temizleyin" der |
| `BACKUP_S3_BUCKET` (+ R2 anahtarları) | | Gece yedeğinin yazılacağı ayrı R2 kovası |
| `SITE_NOW` | yalnızca test | Sabit an (`2026-10-27T16:28:00+03:00`); `10-test-ve-kabul.md` |
| `VISUAL_TEST` | yalnızca test | `1` → bildirim ve "ana ekrana ekle" arayüzü tarayıcı desteğinden bağımsız tasarımdaki hâliyle çizilir |
| `DATABASE_URI_TEST` | yalnızca test | Bütünleşik, panel ve dayanıklılık testlerinin sıfırladığı ayrı veritabanı (`niyazimisri_test`) |
| `PANEL_TEST_PASSWORD` | yalnızca test | `pnpm seed --panel-test` kullanıcılarının şifresi (`10-test-ve-kabul.md` → "Test sunucusu") |

İstemci kodu `process.env` okumaz ve `NEXT_PUBLIC_` değişkeni kullanılmaz: böylece **aynı Docker imajı** deneme ve üretimde çalışır
(yalnızca `R2_PUBLIC_URL` derlemeye girer; deneme ve üretim aynı medya alanını kullanır).

## Yerel geliştirme

1. Node 24 (`nvm use`), Corepack ile pnpm (`corepack enable`).
2. `docker compose up -d` → PostgreSQL 17 (`localhost:5433`, kullanıcı/şifre `niyazimisri`; veritabanları `niyazimisri` ve test için
   `niyazimisri_test` — `docker/postgres-init.sql`).
3. `cp .env.example .env` ve değerleri doldur (R2 boş kalabilir; medya yerel diske yazılır).
4. `pnpm install`, `pnpm seed`, `pnpm dev` → site `http://localhost:3000/tr`, panel `http://localhost:3000/admin`.
   Geliştirmede Payload şemayı veritabanına kendisi eşitler (`push`); bu veritabanında `pnpm payload migrate` **çalıştırılmaz** (push ile
   kurulmuş veritabanında Payload etkileşimli uyarı sorar). Geçiş dosyaları:
   - **İlk yayına kadar tek geçiş:** şema değişince `pnpm db:gecis-yenile` — `src/migrations/`'ı temizleyip `baslangic` geçişini boş
     şemadan yeniden üretir (`payload migrate:create baslangic --skip-empty`; yalnızca ekleme içerdiği için drizzle-kit soru sormaz).
   - **İlk yayından sonra artımlı:** görev 21'de `src/migrations/.yayinlandi` işareti konur; `db:gecis-yenile` artık reddeder. Her şema
     değişikliği `pnpm payload migrate:create <ad> --skip-empty`. Alan **yeniden adlandırılmaz**: drizzle-kit aynı tabloda silinen + eklenen
     sütun için "yeniden adlandırma mı?" diye etkileşimli sorar; gerekirse ekleme ve silme iki ayrı geçişe bölünür.
   Geçişler deneme/üretimde açılışta uygulanır (`prodMigrations`, yalnızca `APP_ENV=staging|production`). Yerel veritabanını
   sıfırlamak: `pnpm db:sifirla && pnpm seed`. Yerelde `pnpm build && pnpm start` aynı (push'lu) veritabanını kullanır ve geçiş çalıştırmaz
   (`02-teknik-mimari.md` → "Payload yapılandırması").
5. İlk yönetici: `pnpm seed` sırasında `SEED_ADMIN_EMAIL` / `SEED_ADMIN_PASSWORD` (yalnızca yerel) ile oluşturulur.

## Docker imajı

- **Derleme veritabanı istemez.** Sayfalar derlemede değil ilk ziyarette üretilip önbelleğe alınır: `[locale]/layout.tsx` ve
  `duyurular/[slug]` için `generateStaticParams` boş dizi döner (`dynamicParams` açık); `sitemap.ts`, `robots.ts` ve `manifest.ts` `dynamic = 'force-dynamic'` (manifest simge sürümünü Görünüm ve düzen'den okur).
  Böylece `pnpm build` veritabanı olmadan da geçer ve yeni sürümde eski içerik önbellekte kalmaz.
- Next `output: 'standalone'`; çok aşamalı `Dockerfile` (Node 24-slim; `pnpm install --frozen-lockfile`, `pnpm build`, çalışma aşamasında yalnızca
  `.next/standalone`, `.next/static`, `public`, `scripts/cron.mjs`). `sharp` çalışma aşamasında bulunmalıdır. Çalışma aşamasına `curl` kurulur
  (`apt-get install -y --no-install-recommends curl ca-certificates`): Coolify'ın sağlık kontrolü konteynerin içinde curl/wget çalıştırır.
- Başlangıç komutu yalnızca `node server.js`. Veritabanı geçişleri Payload açılırken `prodMigrations` ile uygulanır; Payload ilk istekte
  açıldığı için Coolify'ın sağlık kontrolü bunu hemen tetikler. Geçiş başarısızsa sağlık kontrolü kırmızı kalır ve Coolify yeni konteyneri
  devreye almaz (eski sürüm çalışmaya devam eder).
- **Deneme/üretim veritabanına ilk içerik:** ilk yayından (geçişler uygulandıktan) sonra bir kez, yerel makineden: veritabanına SSH tüneliyle
  bağlan (veya Coolify'da Postgres'i geçici olarak yalnızca yönetici IP'sine aç, iş bitince kapat) ve
  `APP_ENV=production DATABASE_URI=… R2_…=… pnpm seed` (deneme için `staging`; R2 değişkenleri medyanın R2'ye yüklenmesi için) çalıştır —
  `APP_ENV` geliştirme olmadığı için push kapalıdır. Yerel `.env` ile (`APP_ENV=development`) uzak veritabanına **bağlanılmaz**: push "dev"
  işareti bırakır ve sonraki yayında `prodMigrations` süreci kapatır. Örnek sözler, eserler ve sayfa metinleri seed'den gelir; yer tutucular
  panelden doldurulur.
- Sağlık kontrolü: `GET /api/saglik` → `200 { ok: true }` (Payload üzerinden veritabanına basit sorgu);
  Dockerfile'da `HEALTHCHECK CMD curl -fsS http://127.0.0.1:3000/api/saglik || exit 1`, Coolify'da sağlık kontrolü yolu `/api/saglik`, port 3000.
- **İmajı GitHub Actions derler** (`.github/workflows/deploy.yml`): `main`'e gönderimde test → `docker build --build-arg R2_PUBLIC_URL`
  → `ghcr.io/<hesap>/niyazi-misri-vakfi-site:<sha>` ve `:latest` → Coolify yayın kancası (`COOLIFY_WEBHOOK_URL`, `COOLIFY_TOKEN` GitHub
  gizli değerleri). 4 GB bellekli sunucu derleme yükü taşımaz. Ücretsiz kotalar için: GHCR'de yalnızca son 3 imaj sürümü tutulur
  (`actions/delete-package-versions`; özel depoda ücretsiz paket alanı sınırlıdır), Actions süresi aylık ücretsiz dakikaların çok altındadır. Yedek yol: Coolify Dockerfile'ı sunucuda derler (4 GB takas alanı şart,
  `R2_PUBLIC_URL` "derleme değişkeni" işaretli).

## Coolify kurulumu

1. **Sunucu hazırlığı:** Ubuntu LTS; 4 GB takas alanı (`fallocate -l 4G /swapfile` …, `/etc/fstab`); otomatik güvenlik güncellemeleri.
   **Hetzner Cloud Firewall:** gelen 80/443 yalnızca Cloudflare IP aralıklarından (<https://www.cloudflare.com/ips/>), 22 yalnızca yönetici
   IP'sinden; Coolify'ın 8000 ve 6001–6002 bağlantı noktaları dışa kapalı (panel `coolify.<alan>` alt alanından, Cloudflare Access arkasında).
   Böylece `CF-Connecting-IP` başlığı taklit edilemez ve sunucuya Cloudflare'i atlayarak ulaşılamaz.
2. Sunucuya Coolify kurulur; Cloudflare'de alan adı → sunucu IP'si (turuncu bulut, proxy açık).
3. Coolify'da PostgreSQL 17 kaynağı (aynı sunucu, dışa kapalı ağ) oluşturulur; günlük otomatik yedek açılır.
4. Uygulama kaynağı: **Docker imajı** (`ghcr.io/<hesap>/niyazi-misri-vakfi-site:latest`, GHCR okuma anahtarıyla); ortam değişkenleri
   girilir (`APP_ENV=production`); alan `https://<alan>`; sağlık kontrolü yolu `/api/saglik`. Deneme ortamı: aynı imajla ayrı uygulama +
   ayrı veritabanı, `deneme.<alan>`, `APP_ENV=staging` (sayfalar `noindex`), Cloudflare Access arkasında.
5. **Zamanlanmış görevler (Coolify → Scheduled Tasks, uygulama konteynerinde çalışır):**

   | Görev | Zaman (İstanbul) | Cron (UTC) | Komut |
   |---|---|---|---|
   | Gece yenilemesi | her gün 00.01 | `1 21 * * *` | `node scripts/cron.mjs yenile` |
   | Namaz vakitleri (yedek) | her gün 00.20 | `20 21 * * *` | `node scripts/cron.mjs namaz-vakitleri` |
   | Site denetimi | her gün 00.40 | `40 21 * * *` | `node scripts/cron.mjs site-denetimi` |

   `scripts/cron.mjs <iş> [--url <taban>]` → `POST <taban>/api/cron/<iş>` (öntanımlı taban `INTERNAL_URL`, o da yoksa `http://127.0.0.1:3000`;
   `Authorization: Bearer $CRON_SECRET`); `CRON_SECRET` boşsa uç nokta her isteği reddeder; başarısızsa çıkış kodu 1
   (Coolify günlüğünde görünür). Namaz vakti işi asıl olarak Payload Jobs (`autoRun`) ile döner; bu görev eksik günleri tamamlayan yedektir.
   `site-denetimi` uç noktası Payload işini kuyruğa koyup `202` döner; denetim arka planda sürer ve sonucu panelde Site durumu'na yazar
   (`12-yonetim-paneli.md` → "Gece denetimi"). Her uç nokta son çalışmasını Sistem durumu'na kaydeder; 26 saatten eski çalışma Site
   durumu'nda hata olarak görünür.

## Cloudflare

- SSL/TLS: **Full (strict)**. Kaynak sunucu sertifikası olarak Cloudflare Origin CA sertifikası (ücretsiz, 15 yıl) Coolify proxy'sine
  tanımlanır (Coolify belgelerindeki Cloudflare adımları); güvenlik duvarı yalnızca Cloudflare'e açık olduğundan Let's Encrypt doğrulamasıyla
  uğraşılmaz. "Always Use HTTPS" açık.
- Önbellek: **HTML sayfaları Cloudflare'de önbelleğe alınmaz** ("Cache Everything" kuralı kurulmaz; Next'in kendi önbelleği yeterli ve panel
  değişikliği anında görünür). `/admin*` ve `/api/*` için önbellek atlanır; `/_next/static/*`, yazı tipleri, `icons.svg` uzun süreli.
  Yayın sonrası "Purge Everything" gerekmez.
- Rocket Loader, E-posta Adresi Gizleme ve otomatik betik ekleyen özellikler **kapalı** (CSP'yi bozarlar; `02-teknik-mimari.md`).
- **Cloudflare Access:** `<alan>/admin*` için uygulama; politika: yalnızca tanımlı e-posta adresleri (tek kullanımlık kod). Payload'ın kendi girişi
  bunun arkasında ikinci katmandır.
- Bot Fight Mode açık. Ücretsiz planın tek hız sınırlama kuralı **yalnızca ziyaretçi uç noktalarına** uygulanır (ör. IP başına 10 saniyede 50
  istek; uygulama içi sınırlara ek). İfade yol koşullarıyla yazılır (ücretsiz planda yalnızca yol alanı var, düzenli ifade `matches` yok):
  `starts_with(http.request.uri.path, "/api/ara") or starts_with(http.request.uri.path, "/api/en-yakin") or
  starts_with(http.request.uri.path, "/api/bildirim") or starts_with(http.request.uri.path, "/api/harita") or
  starts_with(http.request.uri.path, "/api/vakitler") or starts_with(http.request.uri.path, "/api/takvim")`. Payload'ın panel istekleri
  (`/api/<koleksiyon>`, otomatik kayıt, canlı önizleme) bu kurala **girmez**; yoksa yoğun düzenlemede editör engellenirdi
  ([Cloudflare hız sınırlama kuralları](https://developers.cloudflare.com/waf/rate-limiting-rules/): ücretsiz planda 1 kural, yalnızca yol alanı,
  10 saniyelik pencere).

## Yedekleme ve geri yükleme

- Her gece 03.30: Coolify'ın veritabanı yedekleme özelliği (Postgres kaynağı → Backups; S3 uyumlu hedef olarak **ayrı** bir R2 kovası,
  cron UTC `30 0 * * *`) sıkıştırılmış döküm alır; **30 gün** saklanır. Uygulama konteynerinde `pg_dump` yoktur, bu yüzden yedek uygulama
  imajından değil Coolify'dan alınır. `scripts/yedek.sh` aynı dökümü elle (yerelde veya sunucuda) alır. Medya R2'de; medya kovası için nesne
  sürümleme açılır.
- Ayda bir: deneme ortamına son yedekten geri yükleme denenir ve not edilir (`docs/isletim/gunluk.md`).
- Tek bir kaydın eski hâli veya yanlışlıkla silinen bir kayıt için yedeğe dönülmez: panelde sürümler (son 50) ve çöp kutusu kullanılır
  (`12-yonetim-paneli.md` → "Geri alma"). Veritabanı yedeği sunucu veya veritabanı kaybı içindir.
- Geri yükleme komutu ve adımları `README.md` → "Yedekten dönüş" bölümünde yazılı olmalıdır (görev 21).

## İzleme ve bakım

- Ücretsiz bir çalışma süresi izleyicisi (ör. UptimeRobot, Better Stack) `/tr` ve `/api/saglik` adreslerini 5 dakikada bir yoklar; kesintide e-posta.
  Aynı izleyicide üçüncü bir yoklama `/api/saglik/denetim` adresine saatte bir yapılır: son gece denetimi hatalıysa veya 26 saatten eskiyse
  `503` döner ve izleyici e-posta gönderir (ayrıntı yanıtta değil, panelde Site durumu ekranındadır).
- İçerikteki sorunlar (eksik bilgi, kırık bağlantı, eskiyen kayıt dönemi, düşük çözünürlüklü görsel…) panelde **Site durumu** ekranında
  çözüm bağlantısıyla listelenir; editörler haftada bir göz atar.
- Uygulama günlükleri Coolify'da; hatalar `console.error` ile yapılandırılmış biçimde (kişisel veri ve konum yazılmaz).
- Bağımlılıklar: Renovate haftalık toplu güncelleme isteği; Payload ve Next güncellemeleri önce deneme ortamında.
- Sunucu: aylık bakım (Coolify ve işletim sistemi güncellemeleri).

## Yayın öncesi kontrol listesi

- [ ] `pnpm denetle:yer-tutucu` temiz (köşeli parantezli yer tutucu kalmadı) veya kalanlar bilerek bırakıldı.
- [ ] Yayındaki her dilin arayüz çevirisi anadil konuşuruna kontrol ettirildi (`src/messages/durum.json` → `tamam`); edilmeyen dil Diller
      ve yasal metinler → `languages`'ten kapatıldı. İçerik çevirileri için `pnpm ceviri:durum` raporu vakfa iletildi.
- [ ] `APP_ENV=production`, `SITE_NOW` tanımlı değil; deneme ortamı `noindex` ve Cloudflare Access arkasında.
- [ ] Yasal metinler hukukçu kontrolünden geçti; "Müftülük iş birliğiyle" ifadesi teyit edildi (değilse panelden kaldırıldı).
- [ ] Gerçek fotoğraflar yüklendi (hanım görünen fotoğraf yok), alt metinler yazıldı.
- [ ] İletişim noktalarında yayın onayı işaretli; numaralar arandı ve doğrulandı.
- [ ] Diyanet hesabı tanımlı veya yedek kaynak bilinçli olarak kullanılıyor.
- [ ] Cloudflare Access `/admin` için etkin; yönetici hesaplarının şifreleri güçlü.
- [ ] Lighthouse (telefon) hedefleri tutuyor; `10-test-ve-kabul.md` kontrolleri yeşil.
- [ ] Yedek alındı ve geri yükleme denendi.
- [ ] Panelde Site durumu ekranında hata yok; kalan uyarılar bilerek bırakıldı. Gece denetimi bir kez elle çalıştırıldı (`node scripts/cron.mjs
      site-denetimi`) ve temiz.
- [ ] Görünüm ve düzen'de logo, uygulama simgesi ve paylaşım görseli vakfın onayladığı dosyalar; yönetici ve editör hesapları açıldı, roller doğru.
- [ ] Çalışma süresi izleyicisinde üç yoklama (`/tr`, `/api/saglik`, `/api/saglik/denetim`) etkin.
