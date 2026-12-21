# 10 · Test ve kabul

## "Bitti" tanımı (her görev için)

Bir görev ancak şunların hepsi sağlanınca bitmiş sayılır:

1. `pnpm typecheck`, `pnpm lint`, `pnpm test` hatasız.
2. Görevin kabul ölçütleri (ilgili `docs/04-sayfalar/*.md`) tek tek kontrol edildi.
3. Sayfa değiştiyse `pnpm test:visual <Ekran>` çalıştırıldı; fark raporu incelendi, kabul edilmeyen fark kalmadı.
4. Metin değiştiyse `pnpm denetle:icerik` temiz (yasak ifade yok, yer tutucu koda yazılmamış).
5. Değişiklik anlamlı bir mesajla commit edildi.
6. Panel alanı eklendi veya değiştiyse: sınırı `src/lib/icerik-sinirlari.ts`'te, açıklaması Türkçe, denetim kuralı ve "Nerede görünür?" karşılığı
   (`src/lib/etki.ts`) var; alanı gösteren bileşen zorlama verisiyle bozulmuyor (`12-yonetim-paneli.md`).

## Test katmanları

| Katman | Araç | Kapsam |
|---|---|---|
| Birim | Vitest | `lib/` saf fonksiyonları: ders oturumları (hafta sınırı, istisna, taşıma), sıradaki namaz vakti ve kalan süre, WhatsApp/telefon bağlantıları, `.ics` üretimi, slug ve arama normalleştirme (Türkçe), program × bölge → iletişim noktası eşleşmesi (18 birleşim), public DTO'larda konum olmaması, mesaj birleştirme (eksik anahtar → Türkçe; panel değişikliklerinin sırası); panel katmanı: sınır tablosu ↔ alan `maxLength` eşleşmesi, denetim kuralları (her kurala geçen ve kalan örnek), okunurluk hesabı, `adresler.ts`, `etki.ts` ↔ yenileme tablosu, arayüz metni doğrulaması (ICU, yer tutucu, etiket, uzunluk), `homeSections` normalleştirmesi, DTO'ların bozuk veride öntanımlıya düşmesi |
| Bütünleşik | Vitest + ayrı test veritabanı (`DATABASE_URI_TEST` → `niyazimisri_test`; her koşuda sıfırlanır ve seed yüklenir) | Erişim kuralları: ziyaretçi REST ile `madrasas`, `contact-points`, `users`, `ui-texts`, `audit-logs` okuyamaz (403), `media` okuyabilir; çevirmen yalnızca kendi dilini güncelleyebilir, yayınlayamaz, Görünüm ve düzen'i ve Diller ve yasal metinler'i okuyamaz, çöpten ve sürümden geri yükleyemez; editör Görünüm ve düzen'e, arayüz metinlerine, Diller ve yasal metinler'e ve yayın onayı alanlarına yazamaz, kalıcı silemez; yayımlanmış sürüm taslaksız ("Geri yükle") geri yüklenemez; **taslak** duyuru/medrese/eser/sayfa hiçbir herkese açık sorguda dönmez (`publishedWhere`); DTO çıktılarının derin taramasında `location`/`lat`/`lng`/`coordinates` anahtarı ve seed koordinatları yok; kancalar (slug ilk yayına kadar otomatik ve `previousSlugs`, `notificationSentAt`, `disableRevalidate`/`seed`/`fromJob` bayrakları, değişiklik günlüğü satırları); "değişti" denetiminin yayındaki sürüme göre yapılması (otomatik kayıttan sonra da); yenilemenin yalnızca yayında olması ve yolunun `payloadAPI`'ye göre seçilmesi (REST → `revalidatePath`, Local API → `/api/cron/yenile`; gerçek önbellek davranışı `start:test` üzerinde denenir); başka bir dilde sınırı aşan taslağın "Yayınla"yı reddettirmesi; engelli kaydın zamanlanamaması (iş kuyruğu kancası); kullanılan görselin dosyasının değiştirilememesi; yüklenen görselin özgün dosyasında ve boyutlarında EXIF/GPS kalmaması; zengin metindeki kırık iç bağlantının yayında engel olması; kullanılan kaydı çöpe atma, kalıcı silme ve yayından kaldırma engeli; site denetimi işi (yerel sunucuya karşı) |
| Panel (uçtan uca) | Playwright `panel` projesi (Chromium 1440×900), `pnpm test:panel` | Rollerle giriş; canlı önizlemenin taslağı göstermesi (otomatik kayıttan sonra iframe'de yeni başlık); karakter sayacı ve denetim kutusu; engelde yayının durması; uyarıda yayın onayı penceresi; "Nerede görünür?" bağlantıları; kullanılan medreseyi çöpe atma engeli, kullanılmayanı çöpe atıp geri yükleme; kısa ad değişince eski adresin `308` vermesi; sürüm geri yükleme; arayüz metni değişikliği (geçersiz yer tutucu reddedilir, geçerlisi sitede görünür, "Varsayılana dön"); Görünüm ve düzen'de tema değişikliğinin önizlemede `data-tema` olması, açık zeminli bölümü ana gösterimin hemen sonrasına koymanın engellenmesi; çevirmenin Görünüm ve düzen'i, Diller ve yasal metinler'i ve Arayüz metinlerini görmemesi; "Geri yükle"nin reddedilip "Taslak olarak geri yükle"nin çalışması; engelli kaydın zamanlanamaması; "Acil kaldır"ın görseli kullanan kayıtlardan çıkarması; Site durumu'nda seed'deki bilinen bulguların (yer tutucu, düşük çözünürlük) bağlantısıyla görünmesi; belge kilidi uyarısı |
| Dayanıklılık | Playwright `dayaniklilik` projeleri (1440, 768, 390), `pnpm test:dayaniklilik` | Zorlama verisiyle (aşağıda) bütün sayfalar Türkçe ve Arapça: yatay taşma yok, taşan öğe yok, kırık görsel yok, işlenmemiş yer tutucu yok, konsol hatası yok; izin verilen her ilk bölümle ana sayfanın ilk ekranı |
| Tema matrisi | Playwright + `@axe-core/playwright` | 3 tema × 2 ton; ana sayfa, Vakfımız ve medrese paneli açık Medreseler'de `color-contrast` ihlali yok; her birleşimin ekran görüntüsü `test-results/tema/` altında |
| Uçtan uca | Playwright: `masaustu` (Chromium 1440×900), `telefon` (Chromium 390×844, dokunmatik, Android Chrome kimliği), `ios` (WebKit, iPhone 13 profili; yalnızca iOS'a özgü dallar) | Her sayfanın açılması (5 dil), dil değiştirme (sorgu korunur), filtreler ve adres parametreleri, ders ve medrese panelleri (adresle açılış, geri tuşu, `Esc`), kayıt seçimleri ve WhatsApp bağlantısı, `/api/harita/<slug>` → 302 `Location` (Android: Google Haritalar, `ios`: Apple Haritalar), arama penceresi ("Kur'an" = "kuran"), telefonda sekme çubuğu ve menü, Arapçada `dir="rtl"` ve panelin soldan açılması, 404 (`/tr/yok-boyle`), hız sınırı `429` |
| Görsel | Playwright (`pnpm test:visual`) | Uygulama ekranı ile `design/ekranlar` (aynı seed verisi, aynı sabit saat) yan yana; bölüm sırası, bölüm yükseklikleri (±%8), görsel benzerlik raporu |
| Erişilebilirlik | `@axe-core/playwright` (`tests/e2e/erisilebilirlik.spec.ts`, `masaustu` + `telefon`) | Her sayfada (ana sayfa, 6 sayfa, ders ve medrese paneli açık, duyuru ayrıntısı, 3 yasal sayfa, 404; `tr` ve `ar`) WCAG 2.0/2.1 A-AA etiketlerinde `serious`/`critical` ihlal yok. `label-content-name-mismatch` (deneysel) kapalıdır: bilinen sorunlar. |
| Klavye | Playwright (`tests/e2e/klavye.spec.ts`) | "İçeriğe geç" bağlantısı, Tab sırasında görünür odak, dil seçici / arama penceresi / telefon menüsü: Enter ile açılır, odak hapsi, `Esc` kapatır ve odak açana döner |
| Güvenlik | Playwright (`tests/e2e/guvenlik.spec.ts`, `start:test` sunucusu) | `/api/cron/*` anahtarsız veya yanlış anahtarla `401`; `/api/onizleme`, `/api/panel/*` girişsiz `401`; ziyaretçi korumalı koleksiyonları okuyamaz; `/api/ara` 31. istekte `429` + `Retry-After`; üretim başlıkları (HSTS, nosniff, Referrer-Policy, Permissions-Policy, CSP; `/admin`'de CSP yok). CSP ihlali olmadığı `pnpm test:panel:uretim` ile sınanır. |
| Performans | Lighthouse (telefon; `pnpm denetle:performans`, sayfa başına 3 koşunun ortancası, rapor `test-results/lighthouse/rapor.md`), `pnpm start:test` sunucusuna karşı | Performans ≥ 90, Erişilebilirlik ≥ 95, En iyi uygulamalar ≥ 95, SEO ≥ 95 (`APP_ENV=development` indekslenebilir; yalnızca `staging` `noindex`'tir) |
| İçerik | `pnpm denetle:icerik` | `src/messages/*.json`, seed ve çalışan uygulamanın görünür metninde `05-icerik-kurallari.md` yasak ifadeleri yok ("Denetim betikleri") |
| Gizlilik | `pnpm denetle:konum` | Çalışan uygulamanın (5 dil) HTML, RSC ve API yanıtlarında ve yüklenen JS dosyalarında seed koordinatları (`seed/medreseler.json` → `location`) yok ("Denetim betikleri") |

**Playwright projeleri.** İki yapılandırma dosyası vardır, çünkü Playwright'ın `webServer` ayarı projeye göre değişmez:

- `playwright.config.ts` (`webServer` → `pnpm start:test`, port 3100, görsel test verisi): `masaustu`, `telefon`, `ios` → `tests/e2e/**`;
  `tests/tema/**` yalnızca `masaustu`'da (390 px'i test kendisi ayarlar); `gorsel` → `tests/visual/**`. `pnpm test:e2e` =
  `playwright test --project=masaustu --project=telefon --project=ios --project=sira`; `pnpm test:visual` `gorsel` projesini çalıştırır.
  `sira` → `tests/e2e-sira/**`: Görünüm ve düzen kaydını (ana sayfa bölüm sırası) geçici değiştiren testler; öteki uçtan uca testlerle aynı veriyi paylaştığı için
  `dependencies` ile onlar bittikten sonra çalışır (her test kaydı `finally` içinde varsayılana döndürür). Dosyalar aynı kaydı ve aynı test yöneticisi hesabını
  paylaştığı için **art arda** koşar: `sira-ana-sayfa` → `sira-risale` → `sira-sayfalar` → `sira` (öteki bütün dosyalar, ör. `pwa-sira`); paralel koşunca testler
  birbirinin yazımını bozuyor ve yönetici girişi `403` veriyordu. `--project=sira` bütün zinciri çalıştırır. `pwa.spec.ts` (`tests/e2e`) servis çalışanını açar
  (`test.use({ serviceWorkers: 'allow' })`); yapılandırma öteki testlerde servis çalışanını engeller (`page.route` taklitlerini bozmasın).
- `playwright.sunucu.config.ts` (`webServer` yok; `baseURL` `http://127.0.0.1:3200`): `panel` → yalnızca `tests/panel/**`;
  `dayaniklilik-1440`, `dayaniklilik-768`, `dayaniklilik-390` → yalnızca `tests/dayaniklilik/**`. Bunları yalnızca `scripts/test-sunucusu.mjs`
  çalıştırır (test veritabanı ve kendi sunucusu gerekir); `pnpm test:e2e` bu dosyaları hiç görmez.

## Sabit saat ve sabit veri

Tasarım ekranları **27 Ekim 2026 Salı 16.28** (İstanbul) anına göre çizilmiştir ("Akşam namazına 1 sa 12 dk kaldı", "19 gün", "26 Ekim – 1 Kasım 2026 haftası").
Görsel ve uçtan uca testler bu anı kullanır:

- Sunucu: `lib/now.ts` → `SITE_NOW` **tanımlıysa her zaman** o an (`NODE_ENV`'den bağımsız); tanımlı değilse `new Date()`.
  `APP_ENV=production` iken `SITE_NOW` tanımlıysa `src/instrumentation.ts` açılışı hatayla durdurur.
- Ortam değişkenleri komutun içine gömülüdür (izin kuralı `Bash(pnpm *)` ile uyumlu, unutulamaz):

  | Betik | Ne yapar |
  |---|---|
  | `pnpm dev:test` | `cross-env SITE_NOW=2026-10-27T16:28:00+03:00 VISUAL_TEST=1 next dev` (port 3000) — hızlı turlar; her istekte taze üretir |
  | `pnpm start:test` | `cross-env SITE_NOW=… VISUAL_TEST=1 APP_ENV=development INTERNAL_URL=http://127.0.0.1:3100 next start -p 3100` — son turlar, uçtan uca, Lighthouse, denetimler; önce `pnpm build` |

- Playwright `webServer`: `{ command: 'pnpm start:test', url: 'http://127.0.0.1:3100/api/saglik', reuseExistingServer: !process.env.CI,
  timeout: 180_000 }`, `use.baseURL: 'http://127.0.0.1:3100'`. Çalışan bir `start:test` sunucusu yeniden kullanılabilir (değişkenler aynı).
  Tarayıcı bağlamı: `timezoneId: 'Europe/Istanbul'`, `locale: 'tr-TR'`, her testte `page.clock.setFixedTime(new Date('2026-10-27T16:28:00+03:00'))`.
- **Önbellek uyarısı:** `start:test` ilk ziyarette ürettiği sayfaları diskte saklar; seed `disableRevalidate` ile yazdığı için yeniden
  seed'den sonra eski sayfalar görünebilir → `pnpm build` ile yeniden derle (veya
  `node --env-file=.env scripts/cron.mjs yenile --url http://127.0.0.1:3100`).
  `dev:test` her istekte yeniden ürettiği için etkilenmez.
- `VISUAL_TEST=1`: "Bildirimleri Aç" düğmesi ve "Ana ekrana ekleyin" kutusu tarayıcı desteğine bakılmadan tasarımdaki hâliyle çizilir
  (başsız tarayıcıda bildirim ve yükleme olayı yoktur). Üretimde tanımlanmaz.
- Veri: `pnpm seed --reset && pnpm seed --gorsel-test` — tasarımdaki verilerin aynısı (medreseler, dersler, duyurular, kayıt programları,
  iletişim noktaları, sözler) + onaylı ekranlarda dolu görünen WhatsApp kanalı, sosyal bağlantılar, tanıtım filmi ve "Dersi veren" satırı
  (`seed/gorsel-test.json`). 27–28 Ekim 2026 için tasarımdaki namaz vakitleri de yüklüdür (İmsak 05:19, Güneş 06:41, Öğle 12:16,
  İkindi 15:12, Akşam 17:40, Yatsı 18:57).

## Görsel karşılaştırma yöntemi (`tests/visual`)

Komut: `pnpm test:visual [Ekran…] [--masaustu|--telefon] [--kabuk] [--dev]`

- Her `Ekran` bağımsız değişkeni aşağıdaki eşleme tablosundaki adlarla **önek** olarak eşleşir: `Programlar` → `Programlar`,
  `Programlar--liste-gorunumu`, `Programlar-Ders-Paneli`, `Programlar-Ders-Paneli--panel-tam`. Birden çok ekran verilebilir; hiç verilmezse
  `hazir` olan tüm ekranlar. `--masaustu` / `--telefon` genişliği sınırlar. `--dev` çalışan `pnpm dev:test` sunucusunu (port 3000) kullanır;
  verilmezse Playwright `start:test` sunucusunu açar (önce `pnpm build`).
- `tests/visual/ekranlar.ts` her ekran için `hazir: boolean` taşır (öntanımlı `false`). `hazir: false` ekran **atlanır** (uyarı, çıkış kodu 0).
  Sayfa görevi kendi ekranlarını `hazir: true` yapar; atlanan ekran kabulde "geçti" sayılmaz. `--kabuk` karşılaştırması `hazir` bayrağına
  bakmaz (sayfa gövdesi yokken de kabuk karşılaştırılabilir).

1. Uygulama yukarıdaki gibi sabit an ve görsel test verisiyle çalışır (hızlı tur `pnpm dev:test` + `--dev`, son tur `pnpm build` + varsayılan).
2. **Yazı tipleri:** tasarım ekranları Google Fonts ister; test `page.route('https://fonts.googleapis.com/**')` ve
   `https://fonts.gstatic.com/**` isteklerini yakalayıp geliştirme bağımlılığı `@fontsource` paketlerinden (`@fontsource-variable/inter`,
   `@fontsource/playfair-display`, `@fontsource/amiri`, `@fontsource/noto-sans-arabic`) aynı yazı tiplerini verir. Karşılaştırma internetsiz ve
   tekrarlanabilir olur. Görüntü `document.fonts.ready` sonrası alınır; animasyonlar kapatılır (`reducedMotion: 'reduce'`).
3. **HTML kipi (öntanımlı):** iki tarafın tam sayfa görüntüsü (1440×900 ve 390×844, `deviceScaleFactor: 1`): uygulama (`/tr/...`) ve tasarım
   (`design/ekranlar/{masaustu,telefon}/<Ekran>.html`, `file://`). Bölümler sırayla eşlenir — tasarımda `.site > section` + `.site > footer`
   (anlık görüntülerde `<main>` yoktur), uygulamada `main > section` + alt bilgi; her bölüm için yükseklik farkı ve `pixelmatch` farkı hesaplanır.
4. **JPG kipi:** yalnızca görüntü olarak bulunan durumlar (`--panel-tam`, `--acik-durum`, `--dil-secici-acik`, `--liste-gorunumu`,
   `--lise-darende`) için `design/goruntuler/<masaustu|telefon>/<Ekran>.jpg` (tek dosya) veya `<Ekran>-01…NN.jpg` dilimleri alt alta birleştirilir; telefon dilimleri 2x olduğundan
   (780 px) 390 px'e küçültülür. DOM olmadığından karşılaştırma tüm görüntü ve 900 px'lik pencereler hâlinde yapılır. Panelin tamamı için
   uygulamada panel kutusunun yükseklik/kaydırma sınırı test sırasında kaldırılır (`page.addStyleTag`) ve eleman görüntüsü alınır.
5. **`--kabuk`:** yalnızca üst şerit, üst çubuk, alt bilgi ve sekme çubuğu karşılaştırılır (görev 05; sayfa gövdeleri henüz yokken).
   `Menu` ve `Arapca-Menu` ekranlarında `--kabuk` yalnızca alttan açılan menü kutusunu (`.sheet` karşılığı) karşılaştırır; arkadaki ana
   sayfa görev 06'da gelir. `Arapca-Ana-Sayfa` her zaman kabuk + ana gösterim olarak karşılaştırılır (diğer bölümler Türkçe ana sayfayla
   aynı düzendedir ve anlık görüntüdeki Arapça metinler örnektir).
6. Çıktı: `test-results/visual/<Ekran>/<masaustu|telefon>/` → `uygulama.png`, `tasarim.png`, `yan-yana.png`, `fark.png`, `rapor.md`.
7. Ölçüt: bölüm sayısı ve sırası aynı; her bölümün yükseklik farkı ≤ %8; renk ve yerleşim farkları raporda gerekçelendirilmiş (fotoğraf, yazı tipi
   kenar yumuşatması ve `design/README.md` → "Veriye bağlı kabul edilen farklar" dışında fark kalmaz). Ölçüt aşılırsa çıkış kodu 1.
   Son karar için yan yana görüntüler gözle incelenir.

### Ekran → uygulama adresi eşlemesi

| Tasarım ekranı | Genişlik | Kip | Uygulama adresi / eylem | Görüntü |
|---|---|---|---|---|
| `Ana-Sayfa` | 1440, 390 | HTML | `/tr` | tam sayfa |
| `Ana-Sayfa--dil-secici-acik` | 1440 | JPG | `/tr` → dil düğmesine tıkla | ilk 1800 px |
| `Menu` | 390 | HTML | `/tr` → sekme çubuğunda "Menü" | 390×844 |
| `Arapca-Ana-Sayfa` | 390 | HTML (kabuk + ana gösterim) | `/ar` | tam sayfa |
| `Arapca-Menu` | 390 | HTML | `/ar` → "القائمة" | 390×844 |
| `Vakfimiz` | 1440, 390 | HTML | `/tr/vakfimiz` | tam sayfa |
| `Risale-i-Nur` | 1440, 390 | HTML | `/tr/risale-i-nur` | tam sayfa |
| `Risale-i-Nur--acik-durum` | 390 | JPG | `/tr/risale-i-nur` → "Hayatından" + "Tüm tarihçeyi göster" | tam sayfa |
| `Programlar` | 1440, 390 | HTML | `/tr/programlar` | tam sayfa |
| `Programlar--liste-gorunumu` | 1440 | JPG | `/tr/programlar?gorunum=liste` | tam sayfa |
| `Programlar-Ders-Paneli` | 1440 | HTML | `/tr/programlar?ders=risale-i-nurda-iman-ve-ahlak` | 1440×900 |
| `Programlar-Ders-Paneli--panel-tam` | 1440 | JPG | aynı adres | panelin tamamı |
| `Programlar-Ders-Paneli` | 390 | HTML | `/tr/programlar?ders=genclik-bulusmasi-kitap-okuma-halkasi` | 390×844 |
| `Programlar-Ders-Paneli--panel-tam` | 390 | JPG | aynı adres | panelin tamamı |
| `Medreseler` | 1440, 390 | HTML | `/tr/medreseler` | tam sayfa |
| `Medreseler-Medrese-Paneli` | 1440, 390 | HTML | `/tr/medreseler?medrese=merkez` | ekran |
| `Medreseler-Medrese-Paneli--panel-tam` | 1440, 390 | JPG | aynı adres | panelin tamamı |
| `Duyurular` | 1440, 390 | HTML | `/tr/duyurular` | tam sayfa |
| `Duyuru-Ayrintisi` | 1440, 390 | HTML | `/tr/duyurular/kuran-i-kerim-kis-donemi-kayitlari-basladi` | tam sayfa |
| `Kayit-ve-Iletisim` | 1440 | HTML | `/tr/kayit-ve-iletisim` | tam sayfa |
| `Kayit-ve-Iletisim` | 390 | HTML | `/tr/kayit-ve-iletisim?program=universite` | tam sayfa |
| `Kayit-ve-Iletisim--lise-darende` | 1440 | JPG | `/tr/kayit-ve-iletisim?program=lise&bolge=darende` | yalnızca `#kayit` bölümü |

## Denetim betikleri (`scripts/denetle/`)

- **Sunucu:** betikler önce `pnpm build` yapılmış olmasını ister. `DENETLE_URL` verilmemişse kendi sunucusunu açar (`pnpm start:test`,
  port 3100), `/api/saglik` 200 olunca tarar, bitince kapatır. Sayfalar artık derlemede üretilmediği için derleme çıktısı (`.next/`) taranmaz;
  her şey **çalışan uygulamanın yanıtlarından** denetlenir.
- **Adres listesi** (`scripts/denetle/adresler.ts`) site haritasından değil (site haritası çevirisi `tamam` olmayanları içermez) seed'den
  üretilir: 5 dil × (ana sayfa, 6 sayfa, 3 yasal sayfa, `/yok-boyle` 404'ü) + her duyuru ayrıntısı (`seed/duyurular.json` slug'ları) +
  `/api/ara?q=<her medrese adı>&dil=tr` + `/api/takvim/tumu.ics`, `medrese-<slug>.ics`, `ders-<slug>.ics` + `/api/vakitler?yer=merkez` +
  `/sitemap.xml`. Henüz yapılmamış sayfa 404 döner; o adres atlanmaz, 404 sayfası da taranır.
- Her sayfa için HTML, RSC yanıtı (aynı adres, `RSC: 1` başlığıyla) ve HTML'in yüklediği `/_next/static/**/*.js` dosyaları indirilir.
- **`denetle:konum`:** tüm yanıtlarda `seed/medreseler.json` koordinatları (5, 4 ve 3 ondalığa kısaltılmış biçimleriyle: `38.42597`,
  `38.4260`, `38.426`) geçmez; HTML, RSC ve API yanıtlarında `"lat"`, `"lng"`, `"location"`, `"coordinates"` anahtarları geçmez (JS
  paketleri anahtar denetiminden muaftır: istemci kodu `/api/en-yakin`'e `{ lat, lng }` gönderir); ziyaretçi `GET /api/madrasas` → 403; `/api/harita/<seed kısa adları>` yanıtının gövdesi boştur (koordinat yalnızca `Location` başlığındadır, bu tek izinli yerdir; başka başlıkta geçmez) ve `POST /api/en-yakin` yanıtı yalnızca `slug` ve `km` taşır. Hız sınırına (harita 20, en-yakın 10 istek/dk) takılmamak için denetim bu adreslere en fazla 7+1 istek atar.
- **`denetle:icerik`:** `src/messages/*.json`, `seed/*.json` ve yukarıdaki sayfaların görünür metni (etiketler ayıklanmış HTML) —
  `05-icerik-kurallari.md` yasakları; `toLocaleLowerCase('tr')`, tam kelime/öbek eşleşmesi, gerekçeli izin listesi. `--statik` bayrağıyla
  yalnızca dil dosyaları ve seed taranır (sunucu açılmaz, derleme gerekmez).
- **`denetle:yer-tutucu`:** veritabanında `[` … `]` biçimli değer içeren yayındaki kayıtları ve alanları listeler (yayın öncesi; bilgi amaçlı, çıkış kodu 0). Site durumu ekranındaki `yer-tutucu` kontrolünün (`src/lib/site-durumu/kontroller/icerik.ts`) aynısıdır.
- **`denetle:performans [--sayfa <yol>…]`:** Lighthouse'u telefon kipinde (simüle yavaş 4G + 4x CPU) her sayfada çalıştırır (`tr`, `ar`, 6 sayfa, medrese paneli, duyuru ayrıntısı, yasal sayfalar); sayfa başına 3 koşunun ortancası, rapor `test-results/lighthouse/rapor.md` (+ ortanca koşunun tam JSON'u). Erişilebilirlik ≥ 95, En iyi uygulamalar ≥ 95 ve SEO ≥ 95 zorunludur. **Performans hedefi 90'dır; ama aynı sayfanın puanı koşular arasında ±4 oynar ve `/ar` iki Arapça yazı tipi ailesi taşır, bu yüzden çıkış kodu Performansta ALT SINIRA bakar (85; `/ar` için 78); hedefin altındaki sayfalar raporda "hedef altı" olarak listelenir.** `LH_KATI=1` hedef 90'ı zorunlu kılar. Git Bash'te yolu `MSYS_NO_PATHCONV=1` ile verin; sunucu `DENETLE_URL` ile verilebilir.
- **`denetle:canli --url https://<alan>`** (isteğe bağlı, elle): yayındaki siteye karşı dayanıklılık denetimleri (aşağıda); rapor
  `test-results/canli/rapor.md`. GitHub Actions'tan çalıştırılmaz (Cloudflare bot koruması). Yayındaki sitenin her gece kendi içinden yapılan
  veri ve bağlantı denetimi ayrıdır: `12-yonetim-paneli.md` → "Gece denetimi".

## Test sunucusu: panel ve dayanıklılık testleri

Panel ve dayanıklılık testleri veriyi değiştirir veya uç değerler yükler; bu yüzden görsel testlerin kullandığı geliştirme veritabanına değil
**test veritabanına** karşı ve ayrı bir sunucuda çalışır:

- `scripts/test-sunucusu.mjs <panel|uretim|dayaniklilik>`: `DATABASE_URI` olarak `DATABASE_URI_TEST`'i verir; test veritabanını sıfırlar ve seed yükler
  (`--reset`, `--gorsel-test`; panel için `--panel-test`, dayanıklılık için `--zorlama --panel-test`); `SITE_NOW`, `VISUAL_TEST=1` ve
  `INTERNAL_URL=http://127.0.0.1:3200` ile `next dev -p 3200`
  açar (her istekte taze çizim; derleme önbelleği `start:test` ile karışmaz); `playwright.sunucu.config.ts` ile ilgili projeyi çalıştırır, sunucuyu
  kapatır.
- `pnpm test:panel` = `node scripts/test-sunucusu.mjs panel`; `pnpm test:dayaniklilik` = `node scripts/test-sunucusu.mjs dayaniklilik`.
- **`pnpm test:panel:uretim`** = `node scripts/test-sunucusu.mjs uretim`: test veritabanına karşı **üretim derlemesi** (`next start -p 3201`; taze `.next/BUILD_ID` ister, önce `pnpm build`).
  `next dev`'de sınanamayanlar burada denenir: site CSP'si, taslak çerezinin `http://127.0.0.1`'de saklanması, ISR önbelleği, panelin canlı önizleme çerçevesi ve
  gerçek saatle zamanlanmış yayın (iş kuyruğu dakikada bir döner; `tests/panel-uretim/`). Gerçek saatli test yaklaşık 1–2 dakika sürer.
  Bütünleşik testler de test veritabanını kullandığı için bu komutlarla aynı anda çalıştırılmaz (CI sırayla çalıştırır).
- `pnpm seed --panel-test`: test kullanıcılarını ekler (`yonetici@ornek.test`, `editor@ornek.test`, `cevirmen@ornek.test` (en, ar);
  şifre `PANEL_TEST_PASSWORD`, yoksa yerel öntanımlı). `APP_ENV` `staging` veya `production` ise reddeder.
- Panel testleri yayın sonrası sayfa yenilemesini değil panelin davranışını sınar; yenilemenin doğruluğu bütünleşik testlerde (`etki.ts`,
  `yenile.ts`) ve kabul turunda denenir.

## Zorlama verisi ve dayanıklılık (`tests/dayaniklilik`)

- **`pnpm seed --zorlama`** normal seed'in üstüne uç değerler yazar; değerler `src/lib/icerik-sinirlari.ts`'ten **çalışma anında** üretilir
  (sınır değişince test de değişir):
  - sınırlı her metin alanı Türkçe ve Arapça **en fazla** uzunlukta: gerçekçi uzun kelimeler ("Kur'an-ı Kerim'den", "müzakere") + her metinde
    bir tane 40 karakterlik bölünmemiş kelime (`overflow-wrap` denetimi);
  - diziler en fazla satırda (6 alt bilgi bağlantısı, 15 SSS, 8 medrese fotoğrafı, 30 ders istisnası…);
  - isteğe bağlı görseller kaldırılmış (yedekler), isteğe bağlı metinler boş;
  - ana sayfa bölümleri geçerli ama öntanımlı olmayan bir sırada, kapatılabilenlerin biri kapalı;
  - bütün blok türlerini en fazla değerlerle kullanan bir yayımlanmış Sayfalar kaydı (`/tr/zorlama`);
  - her arayüz metni anahtarı için en fazla uzunlukta panel değişikliği (Türkçe ve Arapça).
- **Denetimler** (her sayfa; 1440, 768 ve 390 px; `tr` ve `ar`; ders ve medrese paneli açık hâlleri dahil):
  1. `document.documentElement.scrollWidth <= innerWidth` (yatay taşma yok; bilinçli yatay kaydırmalı satırlar hariç).
  2. Taşan öğe yok: `overflow` değeri `visible` olan metin kaplarında `scrollWidth > clientWidth + 1` olmamalı; satır kesmeli öğeler
     tasarımdaki satır sayısını aşmamalı.
  3. Kırık görsel yok (`img.complete && naturalWidth > 0`); görselsiz kartlar tasarımdaki yedekle çizilmiş.
  4. Görünür metinde `undefined`, `NaN`, `[object Object]`, işlenmemiş `{…}` yer tutucusu yok.
  5. Konsolda hata yok; tıklanabilir öğeler ≥ 44 px kalmış.
  6. Ana sayfanın ilk ekranı, izin verilen her ilk bölümle (`risale`, `dersler`, `medreseler`, `vecize`; bölüm sırası test içinde yönetici test
     kullanıcısıyla REST üzerinden değiştirilip yayınlanır): ana gösterimle ilk bölüm arasında sert kenar yok (`.after-hero` geçişi), ilk bölüm koyu zeminli; görüntüler rapora eklenir ve
     gözle incelenir.
- Rapor `test-results/dayaniklilik/rapor.md` (sayfa · genişlik · dil · bulgu · ekran görüntüsü).

## Tema matrisi (`tests/tema`)

- `pnpm start:test` sunucusunda normal görsel test verisiyle çalışır. Temalar yalnızca CSS belirteçlerini değiştirdiği için test, sayfa
  yüklendikten sonra kök öğeye `data-tema` ve `data-ton` yazar (`zumrut|lacivert|komur` × `gunbatimi|mavisaat`).
- Her birleşimde ana sayfa, Vakfımız ve medrese paneli açık Medreseler (1440 ve 390 px) için axe `color-contrast` ihlali olmamalı; ekran
  görüntüleri `test-results/tema/<tema>-<ton>/` altına yazılır ve gözle incelenir (`design/goruntuler/temalar/` ile aynı havada olmalı).

## Kabul turu (yayın öncesi)

- [ ] Tüm sayfalar 1440 ve 390 px'te tasarımla aynı (görsel rapor + insan gözü).
- [ ] 768 px ve 1100 px ara genişliklerde düzen bozulmuyor, yatay kaydırma yok.
- [ ] Beş dilde tüm sayfalar açılıyor; Arapça aynalı; eksik çeviride not görünüyor ve Türkçeye düşen metin `lang="tr"` taşıyor.
- [ ] Yayındaki dillerin arayüz çevirisi kontrol edildi (`src/messages/durum.json`); kontrol edilmeyen dil kapalı.
- [ ] Panelde bir duyuru eklenip yayınlanınca ana sayfa ve Duyurular'da görünüyor; bildirim deneme aboneliğine geliyor.
- [ ] Bir dersin saati değişince Programlar, ana sayfa ve medrese paneli güncelleniyor; takvim aboneliği yeni saati gösteriyor.
- [ ] Çevirmen hesabı yalnızca kendi dilini düzenleyebiliyor, yayınlayamıyor.
- [ ] Ziyaretçi REST ile medrese konumuna ulaşamıyor; sayfa kaynağında koordinat yok.
- [ ] Sitede form yok; e-posta bülteni, canlı ders, okuma odası, bağış, hanımlara yönelik bölüm yok.
- [ ] Namaz vakitleri 12 yer için bugün ve yarın dolu; kaynak satırı doğru.
- [ ] Yedekten geri yükleme deneme ortamında çalıştı.
- [ ] **Panel turu (kullanıcıyla, deneme ortamında):** yönetici logoyu, temayı ve ana sayfa bölüm sırasını değiştirip önizler, yayınlar ve
      "Varsayılana dön" ile geri alır; editör bir duyuruyu sınırı aşan başlıkla dener (engel), düzeltir, uyarıyla yayınlar ve "Nerede görünür?"
      bağlantısından sonucu görür; editör bloklarla bir sayfa kurup yayınlar, yönetici onu alt bilgiye bağlar; editör kullanılan bir medreseyi
      silmeyi dener (engel); editör bir ders saatini değiştirip eski sürümü "Taslak olarak geri yükle" ile geri getirir; yönetici bir arayüz metnini
      değiştirip varsayılana döner; çevirmen yalnızca kendi dilinde taslak yazar. Hiçbir adımda sayfa düzeni bozulmaz.
- [ ] Site durumu ekranında hata yok; gece denetimi temiz; `/api/saglik/denetim` `200`.
