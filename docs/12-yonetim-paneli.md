# 12 · Yönetim paneli ve güvenli düzenleme

Site yayına girdikten sonra **her şey panelden düzenlenir**: logodan renk temasına, ana sayfa bölümlerinin sırasından düğme yazılarına,
yeni sayfalardan yasal metinlere. Panel bunu üç güvenceyle yapar:

1. **Önce gör, sonra yayınla.** Her değişiklik taslak olarak kaydedilir. Canlı önizleme, sitenin gerçek bileşenleriyle telefon, tablet ve
   masaüstü genişliğinde ve beş dilde gösterir. Yayınlamak ayrı bir adımdır.
2. **Bozacak değer girilemez.** Uzunluk, biçim, görsel ölçüsü, bağlantı ve tasarım kuralları yazarken denetlenir. Siteyi bozacak değer
   yayınlanamaz (engel); kötü görünebilecek değer uyarı ve çözüm önerisiyle gelir. Bileşenler de sınır dışı veriye karşı dayanıklı kurulur.
3. **Her şey izlenir ve geri alınır.** Sürüm geçmişi, çöp kutusu, "Varsayılana dön" ve değişiklik günlüğü vardır. **Site durumu** ekranı
   sitenin bütün durumunu (eksik bilgi, kırık bağlantı, eskiyen kayıt dönemi, zamanlanmış işler, gece denetimi) çözüm bağlantısıyla gösterir.

Alan tabloları `06-veri-modeli.md`'dedir; bu belge davranışı anlatır. Kararlar: `00-genel-bakis.md` → 25–32.

## İlkeler

1. **Tasarımın sınırları içinde değişiklik.** Panelden metin, görsel, sıra, görünürlük ve hazır tema değişir. Renk kodu, yazı tipi, ölçü,
   yeni bölüm türü ve üst menü panelden değişmez; bunlar kod değişikliğidir (onaylı tasarım korunur).
2. **Taslak varsayılandır.** İçerik koleksiyonlarının ve tekil kayıtların hepsi sürümlü ve taslaklıdır; kaydetmek yayınlamak değildir.
3. **Önizleme gerçektir.** Önizleme ayrı bir şablon değil, aynı sayfanın taslak veriyle çizilmiş hâlidir.
4. **Engelle, uyar, öner.** Her denetim üç seviyeden birindedir (aşağıda "Korumalar") ve her bulgu ne yapılacağını söyler.
5. **Tek kaynak.** Sınırlar `src/lib/icerik-sinirlari.ts`'te, "hangi değişiklik hangi sayfayı etkiler" `src/lib/etki.ts`'te, "hangi kayıt
   nerede kullanılıyor" `src/lib/iliskiler.ts`'te, iç adres kuralları `src/lib/adresler.ts`'tedir. Alan doğrulaması, karakter sayacı, denetim
   kutusu, sayfa yenileme, Site durumu, seed denetimi ve zorlama testi bu dosyaları kullanır; aynı sayı iki yerde yazılmaz.
6. **Kaybolan iş yok.** Silinen kayıt çöp kutusuna gider, eski sürüm geri yüklenir, varsayılan her zaman geri getirilebilir.
7. **Sade Türkçe.** Panel Türkçedir. Her alanın altında nerede göründüğü ve sınırı yazar ("Duyuru kartında ve bildirimde görünür. Önerilen
   160, en fazla 220 karakter."). Hata metinleri eyleme dönüktür ("Başlık en fazla 90 karakter olabilir; şu an 104.").

## Roller

| | Yönetici | Editör | Çevirmen |
|---|---|---|---|
| İçerik: duyurular, dersler, takvim notları, medreseler, kayıt programları, iletişim noktaları, eser tanıtımları, günün sözleri, yönetim kurulu, sayfalar | tam | oluşturur, düzenler, önizler, **yayınlar**, zamanlar, çöpe atar | kendi dilindeki yerel alanlarda **taslak** |
| Vakfımız ve Risale-i Nur sayfaları | tam | düzenler, yayınlar | kendi dili, taslak |
| Site ayarları: iletişim, ziyaret saatleri, sosyal medya, WhatsApp kanalı, üst şerit, tanıtım filmi, eğitim dönemi, SSS, sayfa açıklaması | tam | düzenler, yayınlar | kendi dili, taslak |
| **Diller ve yasal metinler** (ayrı tekil kayıt `admin-settings`) | tam | okur | — |
| Yayın onayı alanları (medrese `contactConsent`, iletişim noktası `publishConsent`) | tam | okur | — |
| **Görünüm ve düzen** | tam | okur | — |
| **Arayüz metinleri** | tam | — | — |
| Medya | tam | oluşturur, düzenler, çöpe atar ve geri yükler (kullanılan görsel çöpe atılamaz, dosyası değiştirilemez) | kendi dilinde alt metin |
| Çöp kutusu | geri yükler, **kalıcı siler** | geri yükler | — |
| **Acil kaldır** (kuralı çiğneyen görseli her yerden anında kaldırma) | ✓ | — | — |
| Kullanıcılar | tam | kendi kaydı | kendi kaydı |
| Site durumu, değişiklik günlüğü, denetim sonuçları | görür | görür | — |
| Namaz vakitleri · bildirim abonelikleri | okur · sayıyı görür | okur · — | — |

- **Yayın yetkisi** Payload'ın kalıbıyla verilir: gelen veride `_status: 'published'` varsa `access.update` çevirmene `false` döner (Payload
  "Yayınla" düğmesini göstermez); `beforeChange` kancası ayrıca reddeder.
- **Kalıcı silme:** `access.delete` içinde `data?.deletedAt` doluysa istek çöpe atmadır (editöre izin); `data` yoksa kalıcı silmedir (yalnızca
  yönetici) ([Payload Trash](https://payloadcms.com/docs/trash/overview)). **Çöpten geri yükleme** Payload 3.92'de bir güncellemedir
  (`deletedAt: null`) ve `access.update`'e bağlıdır; `access.update` bu girişimi (`data.deletedAt === null`) yalnızca editör ve yöneticiye açar.
- **Alan düzeyinde:** `contactConsent` ve `publishConsent` alanlarına yalnızca yönetici yazar.
- **Neden ayrı tekil kayıt:** taslak durumu belge düzeyindedir. Yönetici bir kaydın taslağında yarım bir değişiklik bırakırsa, aynı kaydı yayınlayan
  editör o değişikliği de yayınlar. Bu yüzden yalnızca yöneticinin yazdığı bölümler (diller ve yasal metinler, Görünüm ve düzen, arayüz metinleri)
  editörün yayınladığı kayıtlardan **ayrı** tekil kayıt veya koleksiyondadır.
- Çevirmen kuralı `06-veri-modeli.md` → "Erişim"deki gibidir: `req.locale` kullanıcının `languages` listesinde olmalı; yerelleştirilmemiş
  alanlar kapalıdır. Bütün içerik taslaklı olduğundan çevirmenin hiçbir değişikliği doğrudan yayına girmez; tek istisna medya alt metnidir
  (medya taslaksızdır): kendi dilinde yazdığı alt metin hemen geçerli olur, içerik kuralı engelleri yine uygulanır ve günlüğe yazılır.

## Neyi nereden düzenlerim?

| Sitedeki öğe | Paneldeki yeri | Kim | Önizleme |
|---|---|---|---|
| Logo; logonun yanındaki "NİYAZİ MISRİ / KÜLTÜR VAKFI" yazısını göster/gizle | Görünüm ve düzen → Marka | Yönetici | `/` |
| Marka yazısının kendisi | Arayüz metinleri → `brand.line1`, `brand.line2` | Yönetici | `/` |
| Uygulama simgesi (ana ekran, tarayıcı sekmesi) · paylaşım görseli (WhatsApp ve sosyal medyadaki bağlantı kartı) | Görünüm ve düzen → Marka | Yönetici | Panelde simge ve kart önizlemesi |
| Renk teması · ana gösterim tonu | Görünüm ve düzen → Tema | Yönetici | `/` |
| Ana gösterim görseli, konumu, örtü koyuluğu | Görünüm ve düzen → Ana gösterim | Yönetici | `/` |
| Sayfa başlığı görselleri (Vakfımız, Programlar, Medreseler, Kayıt ve İletişim) · Risale-i Nur görseli · ders bölümü zemini · tanıtım filmi kartı · geniş bant | Görünüm ve düzen → Sayfa görselleri | Yönetici | İlgili sayfa |
| Ana sayfa bölümlerinin sırası ve görünürlüğü | Görünüm ve düzen → Ana sayfa bölümleri | Yönetici | `/` |
| Alt bilgideki Vakfımız ve Programlar sütunları | Görünüm ve düzen → Alt bilgi | Yönetici | `/` |
| Menü ve düğme yazıları, bölüm başlıkları ve giriş metinleri, boş durum metinleri, hazır WhatsApp mesajları | Arayüz metinleri | Yönetici | Anahtara göre |
| Yayındaki diller · yasal metinler (KVKK, Çerez Politikası, Künye) | Diller ve yasal metinler | Yönetici | `/kvkk` … |
| Üst şerit duyurusu | Site ayarları → Üst şerit | Editör | `/` |
| Genel telefon, WhatsApp, e-posta, vakıf merkezi, ziyaret saatleri | Site ayarları → İletişim | Editör | `/kayit-ve-iletisim#iletisim` |
| Sosyal medya, WhatsApp kanalı, tanıtım filmi, eğitim dönemi, varsayılan sayfa açıklaması | Site ayarları | Editör | `/` |
| Sık sorulan sorular | Site ayarları → SSS | Editör | `/kayit-ve-iletisim#sss` |
| Duyurular (kapak, galeri, özet kutusu, bildirim) | Duyurular | Editör | `/duyurular/<kısa-ad>` |
| Dersler, iptal ve taşımalar | Dersler | Editör | `/programlar?ders=<kısa-ad>` |
| Takvimdeki gün notları | Takvim notları | Editör | `/programlar` |
| Medreseler (fotoğraf, tanıtım, hizmetler, konum, sorumlu) | Medreseler (yayın onayı: Yönetici) | Editör | `/medreseler?medrese=<kısa-ad>` |
| Kayıt programları (durum, son başvuru, damga, not) | Kayıt programları | Editör | `/kayit-ve-iletisim?program=<anahtar>#kayit` |
| Kayıt sorumluları | İletişim noktaları (yayın onayı: Yönetici) | Editör | `/kayit-ve-iletisim?program=…&bolge=…#kayit` |
| Eser tanıtımları · günün ayeti, hadisi ve vecizesi | Eser tanıtımları · Günün sözleri | Editör | `/risale-i-nur#eserler` · `/#vecize` |
| Vakfımız ve Risale-i Nur sayfalarının metinleri · yönetim kurulu | Vakfımız sayfası · Risale-i Nur sayfası · Yönetim kurulu | Editör | `/vakfimiz` · `/risale-i-nur` |
| Yeni sayfalar | Sayfalar | Editör | `/<kısa-ad>` |
| Görseller ve alt metinler | Medya | Editör | Görseli kullanan sayfalar |

Panelden düzenlenmeyenler: üst menünün yapısı (7 bağlantı; yazıları Arayüz metinleri'nden değişir), sayfa yapıları ve bölüm türleri, renk
kodları, yazı tipleri ve ölçüler (kod); namaz vakitleri (otomatik, `08-entegrasyonlar.md`); ders oturumları, "bu hafta", geri sayım ve kayıt
durumu (verilerden hesaplanır).

## Düzenleme akışı

1. **Aç.** Kayıt açılınca belge kilitlenir; başka biri açarsa "Şu an … düzenliyor" uyarısını görür (Payload belge kilidi, 5 dk; devralınabilir).
2. **Değiştir.** Otomatik kayıt 2 saniyede bir taslağı kaydeder. Yayındaki site değişmez.
3. **Önizle.** Canlı önizleme sağda açılır (Telefon 390 · Tablet 768 · Masaüstü 1440); dil seçici önizlemenin dilini de değiştirir.
4. **Denetle.** Kenar çubuğunun en üstündeki **Denetim kutusu** engelleri, uyarıları ve bilgileri canlı gösterir; her bulguda "Alana git" vardır.
   Altındaki **"Nerede görünür?"** kutusu değişikliğin hangi sayfalara yansıyacağını bağlantılarıyla listeler.
5. **Yayınla.** Uyarı varsa ya da başka dillerde bekleyen taslak değişiklik varsa **yayın onayı penceresi** açılır; engel varken yayın düğmesi
   pasif görünür (`aria-disabled`; Payload dışarıdan `disabled` vermez), tıklanınca engelleri listeleyen pencere açılır ve sunucu da reddeder.
6. **Gör.** Yayından sonra etkilenen sayfalar beş dilde yenilenir; "Nerede görünür?" kutusundaki bağlantılar yayındaki hâli açar.
7. **Geri al veya zamanla.** Sürümler sekmesinden karşılaştırılır ve **taslak olarak** geri yüklenir; yayın ve yayından kaldırma ileri bir tarihe
   zamanlanabilir (zamanlarken de engeller denetlenir).

### Taslak, sürüm ve otomatik kayıt

```ts
// src/payload/surumler.ts — içerik koleksiyonları ve tekil kayıtlar bunu kullanır
const taslak = {
  autosave: { interval: 2000 },                                 // önizleme her otomatik kayıtta tazelenir
  schedulePublish: { timeFormat: 'HH:mm', timeIntervals: 15 },  // 24 saat, 15 dk aralık
  validate: false,                                              // taslak yarım olabilir; engeller yayında denetlenir
}
export const koleksiyonSurumleri = { drafts: taslak, maxPerDoc: 50 }
export const tekilSurumleri = { drafts: taslak, max: 50 }
```

- **Kapsam:** `announcements`, `lessons`, `calendar-notes`, `madrasas`, `registration-programs`, `contact-points`, `works`, `daily-quotes`,
  `board-members`, `pages`, `ui-texts` ve `site-settings`, `admin-settings`, `appearance`, `about-page`, `risale-page`. Taslaksız: `media`,
  `users` ve sistem koleksiyonları.
- **"Değişti" yayındaki sürüme göredir.** Payload 3.92 kancalara `originalDoc` olarak son **taslağı** verir; otomatik kayıt yüzünden yeni değer
  yayından önce taslağa yazılmış olur. Bu yüzden "bu alan değişti mi?" sorusunun her yanıtı (koşullu engeller, `previousSlugs`, günlükteki
  değişen alanlar, onay penceresi) kaydın **yayındaki** sürümüyle karşılaştırılarak verilir: sunucuda `findByID({ draft: false })` /
  `findGlobal({ draft: false })`, denetim kutusunda kaydın yayındaki hâli açılışta bir kez okunur. Hiç yayınlanmamış kayıtta her alan "değişmiş" sayılır.
- **Yenileme yalnızca yayındaki hâl değişince:** yayınlama (zamanlanmış dahil), yayından kaldırma, yayındaki kaydın çöpe atılması veya geri
  yüklenmesi, kalıcı silme. Taslak ve otomatik kayıtlar sayfa yenilemez (yoksa Görünüm ve düzen'in her otomatik kaydı bütün önbelleği silerdi).
- **Kısa ad** başlıktan yalnızca kayıt **ilk kez yayınlanana kadar** otomatik üretilir; sonra yalnızca elle değişir. Yayınlanırken kısa ad
  yayındaki kısa addan farklıysa yayındaki ad `previousSlugs`'a eklenir (yarım yazılmış taslak adlar eklenmez).
- Dersler ve takvim notları da taslaklıdır: iptal veya saat değişikliği yine tek "Yayınla" ile anında yayına girer.
- Payload'ın deneysel `localizeStatus` seçeneği **kullanılmaz**; yayın durumu belge düzeyindedir. "Yayınla" tüm dillerdeki taslak değişiklikleri
  birlikte yayınlar. Yalnızca açık dili yayınlamak için düğmenin menüsündeki "yalnızca bu dilde yayınla" seçeneği (Payload `publishSpecificLocale`)
  kullanılır; onay penceresi diğer dillerde bekleyen değişiklikleri listeler.

### Canlı önizleme

```ts
// payload.config.ts (özet)
admin: {
  livePreview: {
    collections: ['announcements', 'lessons', 'calendar-notes', 'madrasas', 'registration-programs', 'contact-points',
                  'works', 'daily-quotes', 'board-members', 'pages', 'ui-texts'],
    globals: ['site-settings', 'admin-settings', 'appearance', 'about-page', 'risale-page'],
    breakpoints: [
      { name: 'telefon', label: 'Telefon', width: 390, height: 844 },
      { name: 'tablet', label: 'Tablet', width: 768, height: 1024 },
      { name: 'masaustu', label: 'Masaüstü', width: 1440, height: 900 },
    ],
    url: ({ data, locale, collectionConfig, globalConfig }) =>
      onizlemeAdresi({ hedef: collectionConfig?.slug ?? globalConfig?.slug, data, dil: locale.code }),
  },
},
```

`onizlemeAdresi` (`src/lib/onizleme.ts`) göreli `/api/onizleme?yol=<adres>` döner (panel bunu kendi `window.location.origin`'ine göre açar; `SITE_URL` ile `localhost`/`127.0.0.1` uyuşmazlığı çerçeveyi bozardı). Aynı fonksiyon her koleksiyonun `admin.preview`
ayarında da kullanılır ("Önizle" düğmesi önizlemeyi yeni sekmede açar). Adresler `/<dil>` ile başlar:

| Kayıt | Önizleme adresi |
|---|---|
| Duyurular | `/duyurular/<kısa-ad>` (kısa ad henüz yoksa `/duyurular`) |
| Dersler · Takvim notları | `/programlar?ders=<kısa-ad>` · `/programlar` |
| Medreseler | `/medreseler?medrese=<kısa-ad>` |
| Kayıt programları | `/kayit-ve-iletisim?program=<anahtar>#kayit` |
| İletişim noktaları | `/kayit-ve-iletisim?program=<ilk program>&bolge=<ilk bölge>#kayit` |
| Eser tanıtımları | `/risale-i-nur#eserler` (`kind = baslangic` ise `#baslangic`) |
| Günün sözleri | `/#vecize` (`showInHero` işaretliyse `/`) |
| Yönetim kurulu · Vakfımız sayfası · Risale-i Nur sayfası | `/vakfimiz#yonetim` · `/vakfimiz` · `/risale-i-nur` |
| Sayfalar | `/<kısa-ad>` |
| Arayüz metinleri | Anahtarın ilk parçasına göre: `home` → `/`; `about` → `/vakfimiz`; `risale` → `/risale-i-nur`; `programs`, `lessonTypes`, `periods`, `days` → `/programlar`; `madrasas`, `map`, `districts` → `/medreseler`; `announcements`, `categories` → `/duyurular`; `registration`, `regions`, `whatsapp` → `/kayit-ve-iletisim`; diğerleri (üst çubuk, menü, alt bilgi, düğmeler…) → `/` |
| Site ayarları · Görünüm ve düzen | `/` |
| Diller ve yasal metinler | `/kvkk` (oradan diğer yasal sayfalara geçilir) |

Önizlemede bağlantılara tıklanarak gezilebilir; taslak görünüm sürer (ör. SSS'yi görmek için "Kayıt ve İletişim"e geçilir).

**Taslak kipi** (`src/app/api/onizleme/route.ts`, `GET`):

1. `payload.auth({ headers })` ile kullanıcı doğrulanır; giriş yoksa `401` ("Önizleme için panele giriş yapın").
2. `yol` doğrulanır: `/` ile başlar, `//` veya şema içermez, ilk parçası beş dilden biridir; değilse `400`.
3. `(await draftMode()).enable()`, ardından `redirect(yol)`. `GET /api/onizleme/kapat?yol=…` taslak kipini kapatıp aynı adrese döner.

- Sayfalar `taslak` değerini `src/lib/queries.ts` fonksiyonlarına geçer: `taslak = (await draftMode()).isEnabled && girişliKullanıcıVar`.
  Taslak kipi açıkken (sayfa zaten önbelleksiz çizilir) `payload.auth({ headers: await headers() })` ile oturum da denetlenir; çerez kalmış
  ama oturum kapanmışsa (çıkış yapılmış, ortak bilgisayar) yayındaki hâl çizilir. Taslak kipinde `draft: true` kullanılır ve `publishedWhere()`
  koşulu kalkar. Çöp kutusundakiler yine gelmez; DTO ve konum korumaları aynen geçerlidir.
- Taslak kipindeki yanıt önbelleğe girmez (Next taslak kipinde önbelleği atlar). Yayında olmayan bir dil (Diller ve yasal metinler'de kapalı)
  taslak kipinde açılabilir; böylece çeviri, dil açılmadan önce görülür.
- `[locale]/layout.tsx` taslak kipinde iki bileşen ekler:
  - `LivePreviewRefresh` (istemci): `@payloadcms/live-preview-react` → `<RefreshRouteOnSave refresh={() => router.refresh()} serverURL={window.location.origin} />`.
    Panel her otomatik kayıtta haber verir; sayfa sunucuda taslak veriyle yeniden çizilir.
  - `PreviewBanner`: sayfanın alt köşesinde sabit, küçük "Taslak önizleme · Çık" hapı (telefonda sekme çubuğunun üstünde). Düzeni kaydırmaz;
    taslak kipi kapalıyken hiç çizilmez. Panelin önizleme çerçevesi içinde "Çık" gösterilmez.
- **Taslak kipi tarayıcının tamamında geçerlidir** (aynı alanın çerezi). Önizleme açıkken siteyi başka sekmede açan editör de taslağı görür ve
  bunu alt köşedeki hapdan anlar. Başka bir sekmede "Çık"a basılırsa önizleme çerçevesi bozulmasın diye kök düzende küçük bir satır içi betik
  vardır: sayfa panelin çerçevesi içindeyse (`window.top !== window.self`) ve taslak kipi kapalı çizildiyse kendini `/api/onizleme?yol=<aynı adres>`
  ile yeniden açar (ziyaretçide hiçbir şey yapmaz; site yalnızca kendi alanımızdan çerçevelenebilir).
- **CSP:** site sayfalarında `frame-ancestors 'self'` (önceden `'none'`; `02-teknik-mimari.md`). Panel aynı alandan çerçeveler; başka bir site
  çerçeveleyemez.

### Zamanlanmış yayın

- Editör "Yayınla" menüsünden "Yayını zamanla"yı seçer (tarih ve saat, Europe/Istanbul). Yayından kaldırma da zamanlanabilir; örneğin bir kayıt
  duyurusu son başvurudan sonra kendiliğinden kalkar.
- İşi Payload Jobs'un `schedulePublish` görevi yapar; `jobs.autoRun` dakikada bir döndüğü için en çok ~1 dakika gecikir. Yayın kancaları her
  zamanki gibi çalışır: bildirim kuyruğa girer, sayfalar yenilenir.
- **Zamanlarken denetim:** zamanlama penceresi Payload'ın kendi bileşenidir ve yayın onayı penceresinden geçmez. Bu yüzden iş kuyruğu
  koleksiyonuna kanca eklenir (`jobs.jobsCollectionOverrides` + `jobs.runHooks: true`; iş sayısı az olduğundan maliyeti önemsizdir):
  `schedulePublish` işi oluşturulurken hedef kaydın son taslağı bütün dillerde engel kurallarından geçirilir; engel varsa zamanlama reddedilir
  ("Bu kayıt şu an yayınlanamaz: …"). Aynı kanca zamanlayanın o kaydı yayınlama yetkisini de denetler (çevirmen zamanlayamaz; editör Görünüm ve düzen gibi
  yalnızca yöneticinin yazdığı kayıtları zamanlayamaz) ve değişiklik günlüğüne "zamanlandı" satırı yazar. Payload'ın zamanlama çekmecesi sunucu hatasını
  göstermeyip her durumda başarı bildirdiği için kanca **asıl kapıdır**; okunur ileti için `PublishWithReview` çekmecenin Kaydet düğmesini yakalar ve aynı
  denetimi `GET /api/panel/yayin-ozeti` ile tıklama anında önceden yapar (engel varsa Türkçe hata bildirimi çıkar, iş oluşmaz). Zamanlamayı iptal etmek de
  o kaydı yayınlama yetkisi ister.
- **Başarısız zamanlanmış yayın sessiz kalmaz:** iş hata verirse (ör. bu arada kullanılan bir kayıt yayından kalktıysa) Site durumu'nda
  `zamanli-yayin-hatasi` (hata) bulgusu çıkar.
- **Yenileme yolu açıkça seçilir** (hata fırlatmasına güvenilmez; iş zamanlayıcısı ilk isteğin bağlamını taşıyabildiği için `revalidatePath`
  hata vermeden etkisiz kalabilir): `src/lib/yenile.ts`, kanca isteği panelden geldiyse (`req.payloadAPI === 'REST'`) `revalidatePath` çağırır;
  Local API yazmalarında (`'local'`: Payload işleri — zamanlanmış yayın dahil —, betikler, kendi uç noktalarımız) **iç istekle** yeniletir:
  `POST <INTERNAL_URL>/api/cron/yenile`, gövde `{ "yollar": [...] }`, `Authorization: Bearer $CRON_SECRET` (`06-veri-modeli.md` → "Ortak
  kurallar"). Doğrulama `pnpm start:test` üzerinde yapılır (geliştirme sunucusu önbellek tutmadığı için hatayı göstermez).
- Zamanlanmış yayınlar Site durumu ekranında listelenir.

## Korumalar

### Üç seviye

| Seviye | Ne zaman | Sonuç |
|---|---|---|
| **Engel** | Siteyi bozan ya da bir kararı çiğneyen değer: en fazla uzunluğu aşmak, geçersiz biçim, kırık iç bağlantı, kullanılan kaydı silmek, ana sayfada açık zeminli bölümü ana gösterimin hemen sonrasına koymak, kesin yasak ifade, metne yazılmış koordinat veya harita bağlantısı… | Yayınlanamaz veya silinemez. Alanın altında hata, denetim kutusunda kırmızı satır |
| **Uyarı** | Bozmaz ama kötü görünebilir veya bilgi eksik: önerilen uzunluk aşıldı, görsel küçük, alt metin yok, içerik kuralı ifadesi, geçmiş tarih, eksik çeviri | Yayınlanabilir; yayın onayı penceresi listeler, editör "Yine de yayınla" der |
| **Bilgi** | Bilmekte yarar var: "Bu duyuru ana sayfada son dört arasında görünecek", "Sabitlenmiş duyuru değişiyor" | Yalnızca denetim kutusunda |

- Engeller iki yerde çalışır: alanın `validate` fonksiyonu veya `beforeChange` kancası (sunucu, yayında) ve denetim kutusu (tarayıcı, yazarken).
  İkisi aynı kural dosyasını kullanır (`src/lib/denetim/`).
- **Yayın bütün dilleri denetler.** Payload 3.92 yalnızca isteğin dilindeki alanları doğrular; diğer dillerin taslak değerleri doğrulanmadan
  birlikte yayınlanır. Bu yüzden yayın kancası (`beforeChange`, `_status: 'published'`) son taslağı `locale: 'all'` ile okur ve engel kurallarını
  **her dil için** çalıştırır; bir dilde engel varsa "Yayınla" (tüm diller) reddedilir ve hata o dili adıyla verir. "Yalnızca bu dilde yayınla"
  seçildiyse yalnızca o dil denetlenir. Çevirmenin taşan İngilizce başlığı böylece Türkçe yayınla birlikte yayına giremez.
- Görsel ölçüsü ve ilişkili kayda bakan engeller **yalnızca alan yayındaki sürüme göre değiştiyse** engeldir; değişmemiş eski değer uyarı verir.
  Böylece eski bir kaydın başka bir alanını düzeltmek engellenmez.
- Seed betiği `context.seed` ile engelleri atlar ama sınır dışı değerleri konsola raporlar. Paket seed'i bütün sınırların içindedir; yer tutucu
  görseller yalnızca önerilen ölçünün altında kalır (Site durumu bunları uyarı olarak gösterir).

### Uzunluk sınırları

Sayılar karakterdir (boşluk dahil) ve her dilde aynıdır. **Önerilen**, tasarımdaki düzenin rahat taşıdığı uzunluktur; aşılırsa uyarı verilir.
**En fazla**, zorlama testinde düzenin bozulmadan taşıdığı uzunluktur; alanın `maxLength`'idir ve aşılırsa engel olur. Değerler
`src/lib/icerik-sinirlari.ts`'tedir. Değiştirmek kod değişikliğidir ve zorlama testinden geçmelidir.

| Kayıt | Alan · önerilen / en fazla |
|---|---|
| Duyurular | başlık 70/90 · özet 160/220 · özet kutusunda dönem ve yer 40/60 · galeri en fazla 12 görsel |
| Dersler | başlık 48/64 · okunan eser 40/60 · yer metni 32/48 · dönemlik zaman ve süre 24/32 · dersi veren 32/40 · istisna notu 32/48 · en fazla 30 istisna |
| Takvim notları | başlık 24/32 · açıklama 60/80 |
| Medreseler | ad 32/40 · mahalle 24/32 · tanıtım 400/800 · kart etiketi 32/40 · kart zamanı 20/24 · hizmet adı 32/40, zamanı 24/32 (en fazla 8 hizmet) · sorumlu 32/40 · ziyaret saatleri 40/48 · 1–8 fotoğraf |
| Kayıt programları | sekme adı 16/20 · başlık 40/48 · alt başlık 110/140 · durum yazısı 20/24 · damga 28/32 · kayıt notu 200/260 |
| İletişim noktaları | görev 48/60 · ad 32/40 · bölge metni 40/60 · görüşme saatleri 40/48 · hazır mesaj 240/300 |
| Eser tanıtımları | ad 20/28 · külliyattaki yeri 40/56 · açıklama 180/240 · kime yönelik 20/28 |
| Günün sözleri | metin 220/300 · Arapça metin 400/600 · kaynak 48/64 · meal kaynağı 48/80 |
| Yönetim kurulu | ad 32/40 · görev 32/40 |
| Site ayarları | üst şerit 80/100, bağlantı yazısı 24/32 · ziyaret günü 16/20, saati 24/32 (en fazla 4 satır) · eğitim dönemi 12/16 · SSS soru 100/120, cevap 400/600 (en fazla 15 soru) |
| Vakfımız sayfası | kilometre taşı yılı 8/10, metni 80/120 (en fazla 8) · ilke başlığı 20/28, metni 120/160 (tam 4 ilke) · hizmet başlığı 32/40, kısa başlık 28/36, açıklama 160/240, kısa açıklama 70/90, bağlantı yazısı 20/24 (3–6 hizmet) |
| Risale-i Nur sayfası | giriş metinleri 200/240 · bilgi etiketi 20/24, değeri 40/56 (en fazla 6) · konu başlığı 24/32, metni 120/160 (3–6 konu) · hayat çizelgesi yılı 4/9, metni 80/120 (en fazla 12) · tarihçe yılları 12/16, yeri 24/32, başlığı 36/48, metni 200/260 (en fazla 10) · kaynak notu 200/300 · başlangıç önerisi 160/220 · katılım adımı başlığı 20/28, metni 100/140 (3–4 adım) |
| Görünüm ve düzen | alt bilgi bağlantı yazısı 22/28 (sütun başına 1–6 bağlantı, önerilen 5) · örtü koyuluğu 40–80 |
| Sayfalar | aşağıda "Yeni sayfalar ve bloklar" |
| Medya | alt metin 125/160 · fotoğraf sahibi 40/60 |
| SEO alanları (her kayıtta) | sayfa başlığı 60/70 · açıklama 155/170 |
| Arayüz metinleri | önerilen ⌈1,2 × V⌉, en fazla max(⌈1,4 × V⌉, V + 6); V = o dildeki öntanımlı metnin uzunluğu (yoksa Türkçesinin) |

Izgarada duran listelerde (Vakfımız ilkeleri 4'lü, hizmetleri ve Risale-i Nur konuları 3'lü) öğe sayısı satırı doldurmuyorsa uyarı verilir:
"Hizmetler üçlü satırlarda görünür; 5 hizmetle son satırda boşluk kalır."

### Görsel kuralları

| Kullanım | Önerilen | En az (altı engel) | Not |
|---|---|---|---|
| Ana gösterim | 1920 × 1080 | 1600 genişlik | Okunurluk tahmini (aşağıda "Ana gösterim") |
| Sayfa başlıkları (`pageImages.*Hero`, `pageHero` bloğu) | 1600 × 900 | 1280 genişlik | Sabit örtüyle okunurluk tahmini (yalnızca uyarı) |
| Bölüm zeminleri (Risale-i Nur görseli, ders bölümü zemini, film kartı, geniş bant) | 1600 genişlik | 1200 genişlik | |
| Kart görselleri: medrese fotoğrafı, duyuru kapağı ve galerisi, ders görseli, hizmet görseli, blok kartları | 1200 × 900 | 800 genişlik | |
| Yönetim kurulu fotoğrafı | 600 × 600 | 400 genişlik | |
| Logo | SVG | PNG ise uzun kenar 512 px | Yalnızca bu alanda SVG kabul edilir; sitede `/simge/logo` üzerinden kendi alanımızdan sunulur (aşağıda) |
| Uygulama simgesi | 512 × 512 PNG | 512 × 512, **kare** | Kare değilse engel |
| Paylaşım görseli | 1200 × 630 | 1200 × 630 | Oran 1,91:1'den %3'ten fazla saparsa uyarı ("kırpılacak") |

- **Her yükleme:** en fazla 10 MB (Payload `upload.limits.fileSize`); JPG, PNG, WebP (SVG yalnızca logo alanında; Payload SVG'deki betiği ve
  `foreignObject`'i reddeder); EXIF ve GPS bilgisi silinir (özgün dosya dahil; bütünleşik testle denenir); süs görseli değilse alt metin zorunlu;
  Payload'ın odak noktası seçicisi açıktır. Paylaşım için ayrıca `og` boyutu (1200 × 630 JPEG, ~%80 kalite) üretilir; `og:image` her zaman bu
  boyuttur (WhatsApp önizlemesi 600 KB altı ister).
- **Tarayıcıya R2'den doğrudan görsel gitmez.** Bütün görseller `next/image` ile `/_next/image` üzerinden kendi alanımızdan gelir; Next SVG'yi
  dönüştürmediği için logo `/simge/logo?v=<sürüm>` yolundan sunulur (CSP `img-src 'self'` değişmez). Tek istisna `og:image` meta etiketidir:
  `og` boyutunun R2 medya alanındaki mutlak adresini taşır; tarayıcı bu adresi yüklemez, yalnızca bağlantı önizleme botları okur.
- **Fotoğraf kuralları onayı:** yüklemede `rulesConfirmed` kutusu zorunludur. Açıklaması: "Hanım görünen fotoğraf kullanılmaz; reşit olmayanların
  yüzü veli onayı olmadan tanınır biçimde kullanılmaz (`05-icerik-kurallari.md` §4)."
- Yükleme sırasında görselin sol ve sağ %55'lik bölgelerinin ortalama bağıl parlaklığı hesaplanıp saklanır (`luminance`; sharp ile 64 px'e
  küçültülmüş kopyadan). Okunurluk tahmini bunu kullanır.
- Ölçü denetimi görseli **seçen alanda** yapılır (aynı görsel farklı yerlerde farklı ölçü ister). Alanın açıklaması gereken ölçüyü yazar.
- **Medya taslaksızdır**; bu yüzden yayındaki sayfaları önizlemesiz değiştirebilecek işlemler sınırlanır: **kullanılan bir görselin dosyası
  değiştirilemez** ("Yeni görseli yükleyip kullanan kayıtlarda seçin" — böylece değişiklik o kaydın taslak ve önizleme akışından geçer). Alt metin
  ve odak noktası değişikliği hemen yayına girer; medya ekranındaki denetim kutusu bunu ve görselin kaç sayfada kullanıldığını söyler.
- **Paket görselleri** (`packageDefault`; seed'in yüklediği yer tutucular) her zaman "kullanılıyor" sayılır: çöpe atılamaz, silinemez, dosyası
  değiştirilemez; ölçü engeline takılmaz, yalnızca uyarı verir. Dosyası bir şekilde değişirse işaret kalkar. Aynı dosyaların kopyası
  `public/varsayilan/`'dadır: Görünüm ve düzen yuvasının görseli bulunamazsa DTO bu kopyaya düşer. Böylece "Varsayılana dön" her zaman çalışır.
- **Acil kaldır** (yalnızca yönetici, medya ekranının kenar çubuğunda, onay pencereli; `POST /api/panel/acil-kaldir`): kuralı çiğneyen bir görsel
  (ör. yanlışlıkla yüklenmiş, hanım görünen fotoğraf) bekletilmeden kaldırılır. Onay penceresi görseli kullanan bütün kayıtları (yayındaki, bekleyen taslak
  ve çöp kutusundaki) listeler. **Medya kaydı silinir; kullanan kayıtlar yeniden yazılmaz:** medyaya giden bütün veritabanı bağları `SET NULL` veya
  `CASCADE` olduğundan yayındaki sürüm, bekleyen taslaklar ve eski sürümler tek işlemde görselsiz kalır. Bekleyen taslağın durumu ve sürüm sayısı
  değişmez, hiçbir taslak yayına girmez (birim testi: `tests/unit/acil-kaldir-baglar.test.ts`).
  Sıra: kullananlar toplanır → dosya adları (boyutlar dahil) saklanır → medya kaydı kalıcı silinir → dosyaların depodan gittiği doğrulanır (depolama eklentisi R2
  hatasını yuttuğundan; kalan dosya adıyla bildirilir) → isteğe bağlı Cloudflare önbellek temizliği → Next görsel önbelleği (`.next/cache/images`,
  `.next/dev/cache/images`) boşaltılır → bütün sayfalar yenilenir → etkilenen kayıtların `reviewStatus`'u sürüm üretmeden yenilenir → `emergencyRemove`
  günlük satırı yazılır; yenileme sırasında oluşabilecek eski kopyalar için önbellek birkaç saniye sonra bir kez daha temizlenir. Yanıt "açık düzenleme
  ekranlarını yenileyin" der. Paket görseli (`packageDefault`) acil kaldırılamaz.
  **Cloudflare temizliği isteğe bağlıdır** (`CLOUDFLARE_ZONE_ID`, `CLOUDFLARE_API_TOKEN`; ücretsiz API): anahtarlar varsa görselin R2 adresleri temizlenir,
  yoksa sonuç "Cloudflare önbelleğini elle temizleyin" der. Zorunlu görseli boşalan kayıtlar tasarımdaki yedekle çizilir ve Site durumu'nda `eksik-gorsel`
  bulgusu olarak görünür. Çöp kutusu bunun yerini tutmaz (çöpteki dosya R2'de erişilebilir kalır). Kabul edilen kalıntı: servis çalışanı ve tarayıcı
  önbelleğindeki kopya; sayfa görsele artık başvurmadığından görünmez.

### Biçim ve tutarlılık

- Saat `HH.MM`, telefon/WhatsApp `+90` ile 10 hane, tarih alanları ve kısa ad kuralları `06-veri-modeli.md` → "Ortak kurallar"daki gibidir.
- Kısa ad: Türkçe karakter dönüştürülür; benzersizdir. Çöp kutusundaki veya başka bir kaydın eski adreslerindeki (`previousSlugs`) kısa ad da
  kullanılamaz: "Bu kısa ad çöp kutusundaki '…' kaydında kullanılıyor; o kaydı geri yükleyin veya kalıcı silin."
- **İç adres** alanları (üst şerit bağlantısı, Vakfımız hizmet bağlantıları, alt bilgi bağlantıları, blok düğmeleri) `src/lib/adresler.ts` ile
  denetlenir. Adres dil öneki olmadan yazılır (`/programlar?tur=kuran`). Hedef sayfa var ve yayında olmalıdır (sayfalar, duyurular, Sayfalar
  kayıtları); değilse engel. Bilinmeyen sorgu parametresi veya çapa uyarı verir. Tanınan parametreler: Programlar `donem, tur, ilce, gorunum, gun,
  ders`; Medreseler `ilce, medrese, yakin`; Duyurular `kategori, ay`; Kayıt ve İletişim `program, bolge`. Tanınan çapalar: ana sayfa `risale,
  kayit, dersler, hizmetler, film, medreseler, akis, vecize, vakitler`; Vakfımız `tarihce, amac, neler, yonetim`; Risale-i Nur `nedir, icerik,
  bediuzzaman, tarihce, eserler, baslangic, dersler`; Kayıt ve İletişim `kayit, iletisim, sss`. Ana sayfa çapaları yayındaki `homeSections`'a göre
  denetlenir: gizli bölümün çapası (`/#akis` gibi) engeldir; bir bölüm gizlenirken ona giden bağlantılar varsa Görünüm ve düzen'in denetim kutusu
  uyarır ve bağlantıları listeler. Dış adres (`https://…`) yalnızca sosyal medya, WhatsApp kanalı ve tanıtım filmi alanlarında kabul edilir.
- **Zengin metin bağlantıları** (duyuru gövdesi, sayfa metinleri, yasal metinler) da aynı denetimden geçer: Lexical bağlantı özelliği iç bağlantıyı
  kayda bağlı kurar (`LinkFeature({ enabledCollections: ['pages', 'announcements'] })`), elle yazılan adres ya `https://` ile başlayan dış adres ya da
  `adresler.ts` kurallarına uyan iç adres olmalıdır. Kırık iç bağlantı yayında engeldir; zengin metindeki bağlantılar kullanım haritasına
  (`iliskiler.ts`), "Nerede görünür?" listesine ve `kirik-baglanti` kontrolüne girer.
- **Hazır mesaj şablonu** (`messageTemplate`) yalnızca `{program}` ve `{bolge}` yer tutucularını içerebilir; başka süslü parantez engeldir.
- **İlişki alanları** yayınlanırken yayında olan ve çöp kutusunda olmayan bir kayda bağlı olmalıdır (engel): "Seçili medrese yayında değil."
- **Tarih tutarlılığı:** dönemlik derste bitiş ≥ başlangıç; taşınan istisnada yeni tarih zorunlu; geçmişte kalan son başvuru tarihiyle "açık"
  program uyarı verir; üst şeridin bitiş tarihi geçmişse uyarı verir.
- **Kayıt programı açıkken** (`status = open`) son başvuru tarihi ve varsayılan iletişim noktası zorunludur.

### Kullanılan kayıt korunur

`src/lib/iliskiler.ts` kimin kimi kullandığını tutar:

| Kayıt | Kullanıldığı yerler |
|---|---|
| Medya | Duyuru kapağı ve galerisi, ders görseli, medrese fotoğrafları, kayıt programı görseli, Vakfımız hizmet görselleri, yönetim kurulu fotoğrafı, Görünüm ve düzen görselleri, Sayfalar blokları, SEO paylaşım görselleri |
| Medreseler | Dersler (`madrasa`), Duyurular (`madrasa`), Site ayarları → `headquarters` |
| Kayıt programları | Duyurular (`program`), İletişim noktaları (`programs`) |
| İletişim noktaları | Kayıt programları (`defaultContact`) |
| Sayfalar, Duyurular | Alt bilgi bağlantıları, iç adres alanları, blok düğmeleri (adres eşleşmesiyle) ve zengin metin bağlantıları |

- **Çöpe atma**, **kalıcı silme** ve **yayından kaldırma**, kayıt **yayında olan** bir kayıtta kullanılıyorsa engellenir. Hata metni ilk beş
  kullanan kaydı adlarıyla verir ("Bu medrese 4 derste ve Site ayarları → Vakıf merkezi'nde kullanılıyor. Önce o kayıtlarda başka bir medrese
  seçin veya dersleri pasif yapın."). Payload'da çöpe atma bir güncellemedir (`deletedAt` dolar); bu yüzden koruma `beforeChange`'te
  (`data.deletedAt` doluyor veya `_status` yayından taslağa dönüyor), kalıcı silmede `beforeDelete`'tedir. Kurulumda Payload 3.92'nin yayından
  kaldırma isteğinin kancada nasıl göründüğü doğrulanır.
- Bu kayıtların düzenleme ekranında kenar çubuğunda **"Nerede kullanılıyor?"** kutusu vardır: kullanan kayıtların listesi ve bağlantıları.
  Silmeden önce görülür.
- "Yayından kaldır" düğmesi sarmalanır (`admin.components.edit.UnpublishButton`): pencere, kaydın hangi sayfalardan kalkacağını ve kullanıldığı
  yerleri gösterir. Kullanılıyorsa düğme pasiftir.
- Panel uç noktası: `GET /api/panel/kullanim?koleksiyon=…&id=…` (`&tum=1`: yalnızca yönetici ve yalnızca medya için; bekleyen taslaklar ve çöp kutusu da listelenir, Acil kaldır onay penceresi kullanır). Bütün `/api/panel/*` uç noktaları yalnızca yönetici ve editöre açıktır,
  Local API'yi kullanıcının yetkisiyle çağırır (`overrideAccess: false, user: req.user`) ve yanıtlarında hiçbir zaman `location` bulunmaz.

### Adres değişince eski bağlantılar çalışır

- Duyurular, Sayfalar, Medreseler ve Dersler `previousSlugs` (gizli, en fazla 10) taşır. Yayınlanırken kısa ad yayındaki kısa addan farklıysa
  yayındaki ad listeye eklenir (taslaktaki ara değerler eklenmez); denetim kutusu bilgi verir: "Adres değişiyor; eski bağlantılar yeni adrese
  yönlendirilecek."
- `/[dil]/duyurular/<eski>` ve `/[dil]/<eski sayfa>` → `308` ile yeni adrese. `?medrese=<eski>` ve `?ders=<eski>` istemcide yeni ada
  `router.replace` edilir (DTO `previousSlugs` taşır). `/api/harita/<eski>` ve `/api/takvim/medrese-<eski>.ics` de çözülür.
- Site durumu, eski adrese giden iç bağlantıları "güncelleyin" uyarısıyla listeler.

### İçerik kuralı denetimi

`src/lib/denetim/icerik-kurallari.ts`, `05-icerik-kurallari.md` §1'deki yasakları iki listede tutar. Eşleşme dilin küçük harf kuralıyla
(`toLocaleLowerCase`), tam kelime ve öbek olarak yapılır; yanlış pozitifler için gerekçeli izin listesi vardır. Aynı modül `pnpm denetle:icerik`
betiğinde, panelde ve gece denetiminde kullanılır.

- **Kesin (engel):** anlamı bağlamdan bağımsız öbekler — cinsiyetle hedef kitle ("erkeklere yönelik", "erkekler için", "bayanlar için",
  "kız öğrenciler", "hanımlara özel"…), hanımlara yönelik hizmet duyurusu, "herkese açık", "herkes katılabilir", barınma vaadi ("ücretsiz
  barınma", "yurt imkânı"…), form çağrısı ("formu doldurun", "ön başvuru"…), "e-posta bülteni", "canlı ders", "canlı yayın", bağış ve IBAN.
  Ayrıca konum gizliliği: metne yazılmış koordinat çifti (virgül veya boşlukla ayrılmış, en az 4 ondalıklı iki sayı:
  `-?\d{1,3}\.\d{4,}\s*[,; ]\s*-?\d{1,3}\.\d{4,}` — "1.500" gibi binlik ayırıcılar eşleşmez), harita bağlantısı (`google.*/maps`,
  `maps.google`, `goo.gl/maps`, `maps.app.goo.gl`, `maps.apple.com`, `yandex.*/maps`, `geo:`) ve veritabanındaki medrese koordinatlarının 3–5
  ondalıklı biçimleri (sunucuda denetlenir; değer hiçbir iletiye yazılmaz).
- **Bağlamsal (uyarı):** tek başına masum olabilen kelimeler ("kadın", "erkek", "bay", "ücretsiz"…); bağlamı insan değerlendirir, yayın onayı
  penceresinde ayrıca listelenir.
- Liste **beş dilde** tutulur: Türkçe ve İngilizce paketle gelir; Arapça, Kurmancî ve Zazaca karşılıklar (ör. Arapça "للرجال", "للنساء"; Kurmancî
  "ji bo mêran", "ji bo jinan") taslak olarak eklenir ve dilin anadil kontrolüyle tamamlanır (`07-cok-dillilik-ve-rtl.md` → "Çeviri politikası").

### Denetim kutusu, sayaçlar ve yayın onayı

- **Denetim kutusu** (`ReviewBox`): her içerik koleksiyonunda ve tekil kayıtta kenar çubuğunun başında bir `ui` alanı. Formun anlık değerlerini
  (`useAllFormFields`) ve açık dili okur, `src/lib/denetim/kurallar/<kayıt>.ts` kurallarını çalıştırır. Kurallar saf fonksiyondur:
  `(veri, baglam) => Bulgu[]`. Bağlam dili, şimdiki anı, sınırları, kaydın yayındaki hâlini ve ilişkili kayıtları getiren bir çözümleyiciyi içerir
  (tarayıcıda REST, sunucuda Local API). Her bulguda seviye, kısa açıklama, öneri ve "Alana git" bulunur. Kutunun altında **diğer dillerin**
  özeti durur ("English: 1 engel · العربية: temiz"); bu, sunucunun son taslağı bütün dillerde denetlediği `/api/panel/yayin-ozeti`'den gelir.
- **Denetim durumu kaydedilir:** her kayıtta sunucu, bütün dillerin sonucunu gizli `reviewStatus` alanına yazar (`temiz | uyari | engel`);
  liste görünümündeki "Sorun var" süzgeci ve Site durumu bunu kullanır.
- **Karakter sayacı** (`CharacterCounter`): sınırlı her metin alanının `admin.components.Description` bileşeni (`afterInput` yaklaşık 100 alanın her form isteğinde yeniden çizilmesine yol açardı; Description açıklamayı ve sayacı birlikte çizer): "54 / 160 · en fazla 220". Önerilen aşılınca sarı,
  en fazla aşılınca kırmızı olur.
- **Yayın onayı penceresi** (`PublishWithReview`): `admin.components.edit.PublishButton` (koleksiyon) ve `admin.components.elements.PublishButton`
  (tekil kayıt). Payload'ın kendi `PublishButton`'ını sarmalar; zamanlanmış yayın ve "yalnızca bu dilde yayınla" seçenekleri korunur.
  Tıklanınca:
  - Engel varsa (açık dilde **veya başka bir dilde**) pencere engelleri dil dil listeler; "Yine de yayınla" pasiftir. Engel yalnızca başka bir
    dildeyse pencere "Yalnızca bu dilde yayınla"yı önerir.
  - Uyarı varsa ya da başka dillerde bekleyen taslak değişiklik varsa pencere açılır. Pencerede uyarılar ("Alana git" ile), "Bu değişiklik şu
    sayfalarda görünecek" listesi ve "Şu dillerdeki taslak değişiklikler de yayınlanacak: English, Kurdî" satırı bulunur; sonuncusu "Sürümleri
    karşılaştır" bağlantısıyla gelir. `GET /api/panel/yayin-ozeti` son taslağı yayındaki sürümle dil dil karşılaştırır ve engel kurallarını
    bütün dillerde çalıştırır. Düğmeler: "Düzeltmeye dön" ve "Yine de yayınla".
  - Hiçbiri yoksa doğrudan yayınlar. Pencere atlatılsa bile sunucu aynı denetimi yayında yeniden yapar.
  Kurulumda Payload'ın `PublishButton` kaynağına bakılarak varsayılan davranışı bozmayan en sade sarmalama seçilir (`@payloadcms/ui`:
  `PublishButton`, `ConfirmationModal`, `useModal`, `useAllFormFields`, `useDocumentInfo`).

### "Nerede görünür?"

`ImpactBox` (`ui` alanı, kenar çubuğunda denetim kutusunun altında) `src/lib/etki.ts` → `etkilenenAdresler(hedef, veri)` sonucunu açık dilde
listeler: "Ana sayfa · Duyurular · Bu duyurunun sayfası". Her satır sayfayı yeni sekmede açar (önizleme açıksa o sekme de taslağı gösterir ve
bunu alt köşedeki hap belirtir). Aynı fonksiyon yayından sonra hangi adreslerin yenileneceğini belirler (`06-veri-modeli.md` → "Yenileme
tablosu"); panelde gösterilen liste ile yenilenen liste her zaman aynıdır.

## Dayanıklı gösterim

Panel sınırları ilk savunmadır; bileşenler de sınırların dışına çıkan veride (eski kayıt, beklenmedik çeviri, eksik görsel) bozulmaz:

1. **Metin:** panelden gelen her metin kabı `overflow-wrap: anywhere` taşır (uzun kelime ve adres taşmaz). Kart başlıkları ve özetleri tasarımdaki
   satır sayısında kesilir (`line-clamp`; tam metin `title` özniteliğinde değil, ayrıntı sayfasında ve panelde). Metin kabına sabit yükseklik
   verilmez; tasarımda sabit olan yerlerde satır kesme kullanılır.
2. **Görsel:** her görsel `next/image` + `fill` + tasarımdaki ölçüde kutu + `object-fit: cover` ile çizilir; `object-position` görselin odak
   noktasından gelir. Görsel yoksa tasarımdaki yedek kullanılır: duyuruda desenli metin kartı (`.tx`), derste medresenin ilk fotoğrafı, sonra
   desenli zemin; Görünüm ve düzen yuvalarında `public/varsayilan/` kopyası. Görsel adresi yanıt vermezse kutu zemin rengiyle kalır, kırık görsel
   simgesi görünmez.
3. **Boş ve eksik:** her listenin tasarımdaki boş durum metni vardır; isteğe bağlı alan boşsa satırı ve düğmesi gizlenir. "undefined", "NaN",
   "[object Object]" veya `{program}` gibi işlenmemiş yer tutucu asla görünmez (gece denetimi de arar).
4. **Sayılar:** gösterilen öğe sayısı veriden bağımsız sabittir (ana sayfada 3 ders, 4 duyuru, 5 hizmet, 5 eser, 4 faaliyet). Fazlası çizilmez,
   eksiği boş yer bırakmadan düzene oturur.
5. **Sınırda doğrulama:** `src/lib/public-dto.ts` dönüştürücüleri zod şemasıyla çalışır. Geçersiz veya eksik alan öntanımlı değere düşer
   (Görünüm ve düzen için `src/lib/varsayilanlar.ts`) ve hata günlüğe yazılır. Sayfa çökmez, Site durumu bulguyu gösterir.
6. **Bölüm yalıtımı:** ana sayfa ve iç sayfa bölümlerinin veri yükleyicileri `guvenliBolum()` ile sarılır. Bir bölümün verisi hata verirse o bölüm
   çizilmez, hata günlüğe yazılır, sayfanın geri kalanı çizilir.
7. **Sağdan sola ve uzun çeviri:** aynı kurallar Arapçada da geçerlidir; zorlama testi Arapça metinle de çalışır.
8. **Arayüz metni hatası sayfayı bozmaz:** next-intl'in `onError` ve `getMessageFallback` ayarları, biçimlenemeyen bir metinde (bozuk panel
   değişikliği, eksik değişken) o anahtarın **koddaki öntanımlı metnini** gösterir; ham anahtar adı hiçbir zaman görünmez, hata günlüğe yazılır.
9. **Sayılar konum gibi görünmez:** DTO'lardaki odak noktası değerleri tam sayıya yuvarlanır (`focalX: 62`); Malatya'nın enlem ve boylamı
   38 civarında olduğu için ondalıklı yüzdeler konum taramasında yanlış alarm verebilirdi.

## Geri alma

| Yol | Ne geri gelir | Nasıl |
|---|---|---|
| Sürümler | Kaydın önceki hâli | Kayıt → Sürümler: iki sürüm yan yana karşılaştırılır, "Taslak olarak geri yükle" ile istenen sürüm **taslak** olarak geri gelir; önizlenip yayınlanır. Kayıt başına son 50 sürüm |
| Çöp kutusu | Silinen kayıt | Koleksiyon → Çöp kutusu → "Geri yükle" (yönetici ve editör). Kalıcı silme yalnızca yönetici. Çöpteki kaydın sürümü, kayıt geri yüklenmeden geri yüklenemez |
| Varsayılana dön | Görünüm ve düzen, ana sayfa bölüm sırası, tek bir arayüz metni | Kenar çubuğundaki "Varsayılana dön" (`ui` alanı; tekil kayıtlarda Payload 3.92'de belge menüsü yoktur, `beforeDocumentControls` üst çubukta dar kalır): paket varsayılanları (`src/lib/varsayilanlar.ts` = `seed/gorunum.json`; görseller `packageDefault` medyadan, yoksa `public/varsayilan/`) **taslak** olarak yazılır, önizlenip yayınlanır. Arayüz metninde değişiklik kaydı çöpe atılır |
| Değişiklik günlüğü | Kimin neyi ne zaman değiştirdiği | Sistem → Değişiklik günlüğü; her satırdan ilgili sürüme gidilir |

- **Geri yükleme her zaman taslaktır.** Payload 3.92'nin "Geri yükle" düğmesi öntanımlı olarak **yayınlar** ve ana satırı **ezer** (`?draft=false`); "Taslak
  olarak geri yükle" yalnızca yayımlanmış sürümlerde ve yalnızca koleksiyonlarda sunulur. Bu yüzden:
  - `beforeOperation` kancası (`operation: 'restoreVersion'`) yayımlanmış bir sürümün `draft` olmadan geri yüklenmesini reddeder: "Sürümü 'Taslak olarak geri
    yükle' ile geri getirin; önizleyip yayınlayın." (Kanca `draft` değerini değiştiremez — Payload onu kancadan önce okur — yalnızca reddedebilir.)
    Sürüm ekranı sunucu iletisini göstermediği için `version.problemRestoringVersion` Türkçe çevirisi aynı yönlendirmeyi tek cümlede söyler.
  - Özel `POST /<koleksiyon>/versions/:id` ve `POST /globals/<kayıt>/versions/:id` uç noktaları (`src/payload/surum-geri-yukleme.ts`) Payload'ınkinin önüne
    geçer: **taslak sürümün** düz geri yüklemesi (kaydı fiilen yayından kaldırırdı) **taslak olarak geri yükleme**ye çevrilir; **tekil kayıtta** ana satıra
    dokunulmaz, sürümün içeriği yeni bir taslak sürüm olarak yazılır (aksi hâlde Payload ana satırı yayımlanmamış bırakır ve site varsayılana düşerdi). Yanıt
    iletisi "Sürüm taslak olarak geri yüklendi. Önizleyip beğenirseniz yayınlayın" der. Çevirmen sürüm geri yükleyemez (kanca ve uç nokta).
- Çöpe atılmış bir arayüz metni değişikliğinin anahtarı yeniden değiştirilmek istenirse gezgin yeni kayıt açmaz, çöpteki kaydı geri yükleyip açar
  (anahtar benzersizdir; çöpteki kayıt da anahtarı tutar).

**Değişiklik günlüğü** (`audit-logs`) bütün içerik koleksiyonlarının, tekil kayıtların ve medyanın `afterChange` / `afterDelete` kancalarından
yazılır (medyada yükleme, alt metin ve odak noktası değişikliği de):
oluşturma, yayınlama, yayından kaldırma, sürüm geri yükleme, çöpe atma, çöpten geri yükleme, kalıcı silme, acil kaldırma; "zamanlandı" satırını
iş kuyruğu kancası yazar (yukarıda "Zamanlanmış yayın"). Çöpe atma ve geri yükleme `afterChange`'te `previousDoc.deletedAt` ile `doc.deletedAt`
karşılaştırılarak ayırt edilir. Otomatik kayıtlar (taslaklar) yazılmaz (kurulumda Payload'ın otomatik kaydı kancaya nasıl bildirdiği doğrulanır).
Değişen alanlar **yayındaki önceki sürümle** karşılaştırılarak bulunur. Satırda değer değil yalnızca **değişen alanların adları** durur (kişisel
veri kopyalanmaz). Kimse düzenleyemez veya silemez; 365 günden eskileri gece denetimi temizler.

## Site durumu

### Ekran

- **Site durumu** (`/admin/site-durumu`; `admin.components.views` ile özel görünüm, sol menüde `afterNavLinks` bağlantısı) yönetici ve editöre
  açıktır. Sunucu bileşenidir: kontrolleri Local API ile çalıştırır (60 sn bellek önbelleği; "Yenile" düğmesi).
- Bölümler: **özet** (hata · uyarı · bilgi sayıları), **bulgular** (alanlara göre gruplu; her satırda "Neden önemli", "Nasıl düzeltilir" ve
  doğrudan ilgili kayda/alana giden "Düzelt" bağlantısı; düzeltme yeri kullanıcının yazamadığı bir kayıtsa — editör için Görünüm ve düzen,
  Arayüz metinleri, Diller ve yasal metinler — bağlantı yerine "Yöneticiye iletin" yazar), **yakında olacaklar** (zamanlanmış yayınlar, yaklaşan son başvurular, üst şeridin
  bitişi), **gece denetimi** (son çalışma zamanı, sonuç, bulgular), **zamanlanmış işler** (son başarılı çalışmalar), **son değişiklikler**
  (günlükten son 10 satır).
- Pano (`/admin`) başında özet kutusu (`beforeDashboard`): "Site durumu: 1 hata, 4 uyarı · Gece denetimi bugün 00.40'ta temiz" + en önemli üç
  bulgu + hızlı işlemler (Yeni duyuru · Dersler · Üst şerit · Site durumu).

### Kontroller

Kontroller `src/lib/site-durumu/kontroller/<alan>.ts` dosyalarında (kayit, icerik, gorsel, baglanti, dil, sistem; hepsi `index.ts`'te) `{ kimlik, calistir(veri, simdi) => SiteBulgusu[] }` olarak durur: SAF işlevlerdir, Payload'a dokunmaz; veri `veri.ts` tarafından bir kez yüklenir (yayındaki kayıtlar, işler, çöp ve taslak sayıları, kural motorundan geçen bağlantı ve görsel bulguları). Ortak üst veri (alan, seviye, neden, çözüm) `meta.ts`'tedir. Paket görselleri ölçü kuralında Site durumu'nda değerlendirilir (yalnızca uyarı); geliştirme ortamında eksik namaz vakti (seed yalnızca Merkez'i yükler) uyarıdır.

| Kimlik | Seviye | Koşul | Sitede ne olur | Öneri · bağlantı |
|---|---|---|---|---|
| `yer-tutucu` | Uyarı | Yayındaki kayıtta `[…]` biçimli değer | Ziyaretçi köşeli parantezli metin görür | Alanı doldurun · kayıt |
| `alt-metin` | Uyarı | Süs görseli olmayan görselde yayındaki bir dilin alt metni boş | Ekran okuyucu görseli tanıtamaz | Alt metni yazın · Medya |
| `dusuk-cozunurluk` | Uyarı | Kullanılan görsel, kullanıldığı yerin önerilen ölçüsünden küçük | Görsel bulanık görünür | Daha büyük görsel yükleyin · kullanan kayıt |
| `okunurluk` | Uyarı · Hata | Ana gösterim veya sayfa başlığı görseli + örtüyle tahmini kontrast < 4,5:1 (< 3:1 hata) | Başlık zor okunur | Örtüyü artırın veya daha koyu görsel seçin · Görünüm |
| `kayit-tarihi-gecti` | Uyarı | Program "açık" ama son başvuru geçti | Site "Kayıtlar kapandı" gösterir | Programı kapatın veya tarihi uzatın · program |
| `acik-kayit-yok` | Bilgi | Hiçbir program açık değil | Ana gösterimdeki kayıt hapı gizli | — |
| `kayit-iletisimsiz` | Hata | Açık programın varsayılan iletişim noktası yok, yayında değil veya numarasız | Ana sayfa kayıt düğmeleri genel hatta düşer ya da gizlenir | İletişim noktası seçin · program |
| `sorumlu-eksik` | Uyarı | Bir program × bölge birleşiminde sorumlu yok | O seçimde genel hat gösterilir | Sorumlu ekleyin · İletişim noktaları |
| `yayin-onayi` | Bilgi | İletişim noktasında veya medresede yayın onayı yok | Ad ve kişisel numara gizli | Onay alındıysa işaretleyin (yönetici) |
| `genel-hat-yok` | Hata | Site ayarları → telefon veya WhatsApp boş | Ara/WhatsApp düğmeleri ve yedek hat gizli | Doldurun · Site ayarları |
| `ust-serit-suresi` | Bilgi | Üst şerit açık, bitiş tarihi geçti | Şerit gizlendi | Kapatın veya tarihi güncelleyin |
| `kirik-baglanti` | Hata | İç adres alanı veya zengin metin bağlantısı var olmayan, yayında olmayan adrese ya da gizli bir ana sayfa bölümüne gidiyor | 404 sayfası veya olmayan bölüm | Bağlantıyı düzeltin · kayıt |
| `eski-adres` | Uyarı | İç adres eski bir kısa ada gidiyor | Yönlendirmeyle çalışır | Yeni adresi yazın · kayıt |
| `medrese-konum` | Uyarı | Yayındaki medresenin konumu yok | "Haritada aç" gizli, "Bana en yakın"da yer almaz | Konumu girin · medrese |
| `yaklasan-ders-yok` | Uyarı | Önümüzdeki 7 günde aktif ders oturumu yok | Ana sayfada "Bu seçimde yaklaşan ders yok" | Dersleri kontrol edin · Dersler |
| `vecize-yok` | Uyarı | Yayında `showInHero` işaretli vecize yok | Ana gösterimdeki söz kartı gizlenir | Bir vecize işaretleyin · Günün sözleri |
| `ana-sayfa-sayilari` | Uyarı | Ana sayfada gösterilecek hizmet (5) veya eser cildi (5) eksik | Bölümde eksik kart | Vakfımız sayfası → hizmetler · Eser tanıtımları |
| `sabit-duyuru` | Bilgi | Birden çok sabitlenmiş duyuru | Yalnızca en yenisi gösterilir | Diğerlerinin sabitliğini kaldırın |
| `bildirim-gitmedi` | Uyarı | `sendNotification` işaretli, yayında, `notificationSentAt` boş ve 1 saatten eski | Bildirim gönderilmedi | Günlüğe bakın · duyuru |
| `ceviri-eksik` | Bilgi | Yayındaki bir dilde `translationStatus ≠ tamam` kayıtlar | Türkçesi notla gösterilir | Çevirmene iletin · liste |
| `dil-kontrolsuz` | Uyarı | Yayındaki dilin arayüz çevirisi `src/messages/durum.json`'da `tamam` değil | Kontrol edilmemiş çeviri yayında | Dili kapatın veya kontrol ettirin · Diller ve yasal metinler |
| `arayuz-varsayilan-degisti` | Uyarı | Geçersiz kılınan metnin öntanımlısı kod güncellemesiyle değişti | Eski metin görünmeye devam eder | Gözden geçirin · Arayüz metni |
| `arayuz-anahtar-yok` | Bilgi | Geçersiz kılınan anahtar artık kullanılmıyor | Etkisi yok | Silin · Arayüz metni |
| `bitisik-bolum` | Uyarı | Ana sayfada aynı tonda iki bölüm art arda | Koyu-açık ritim bozulur | Sırayı değiştirin · Görünüm |
| `sayfa-baglantisiz` | Bilgi | Yayındaki bir Sayfalar kaydına siteden bağlantı yok | Ziyaretçi sayfayı bulamaz | Alt bilgiye ekleyin · Görünüm |
| `taslak-bekliyor` | Bilgi | 7 günden eski, yayınlanmamış taslak değişiklik | Değişiklik sitede yok | Yayınlayın veya bırakın · kayıt |
| `zamanli-yayin` | Bilgi | İleri tarihli zamanlanmış yayın veya yayından kaldırma | — | Liste |
| `zamanli-yayin-hatasi` | Hata | Bir zamanlanmış yayın işi hata verdi (iş kuyruğunda `hasError`) | Beklenen içerik yayında değil | Kaydı açıp engeli giderin, yeniden yayınlayın veya zamanlayın |
| `eksik-gorsel` | Uyarı | Yayındaki bir kaydın zorunlu görseli boş (ör. acil kaldırmadan sonra) veya Görünüm ve düzen yuvası varsayılan kopyaya düşmüş | Tasarımdaki yedek görsel çiziliyor | Yeni görsel seçin · kayıt |
| `cop-kutusu` | Bilgi | Çöp kutusunda öğe var | — | Geri yükleyin veya kalıcı silin (yönetici) |
| `namaz-vakti` | Hata | 12 yerden birinin yarınki vakti yok | Vakit kartı "Vakitler şu an yüklenemedi" der | Yedek görevi çalıştırın · Coolify |
| `namaz-kaynagi` | Bilgi | Son çekim yedek kaynaktan (Aladhan) | Kaynak satırı "hesaplanmış vakitler" | Diyanet hesabını kontrol edin |
| `is-gecikti` | Hata | Gece yenilemesi, namaz vakitleri veya site denetiminin son başarılı çalışması 26 saatten eski. Hiç çalışmamış iş, uygulama 26 saatten kısa süredir açıksa (Sistem durumu → `firstSeenAt`) yalnızca bilgidir | Saate bağlı içerik eskir | Coolify → zamanlanmış görevler |
| `gece-denetimi` | Hata · Uyarı | Son gece denetiminde bulgu var | Bulguya göre | Bulgu satırındaki bağlantı |

### Gece denetimi

- Her gece 00.40'ta (İstanbul) Coolify zamanlanmış görevi `node scripts/cron.mjs site-denetimi` çalıştırır → `POST /api/cron/site-denetimi` →
  Payload işi `siteDenetimi` kuyruğa girer (yanıt `202`; uzun iş isteği bekletmez).
- İş sırasıyla şunları yapar:
  1. Yukarıdaki veri kontrollerini çalıştırır.
  2. **Siteyi kendi içinden tarar:** `INTERNAL_URL` (öntanımlı `http://127.0.0.1:3000`) üzerinden yayındaki dillerde ana sayfa, 6 sayfa, yasal
     sayfalar, yayındaki her duyuru ve Sayfalar kaydı, `/yok-boyle` (404 beklenir), `/sitemap.xml`. Her yanıtta: durum kodu; HTML'deki iç
     bağlantılar ve görsel adresleri; görünür metinde `undefined`, `NaN`, `[object Object]`, işlenmemiş `{…}` yer tutucusu ve köşeli parantezli
     yer tutucu; `<h1>` ve `<title>` varlığı; `lang`/`dir` doğruluğu; yasak ifadeler (içerik kuralları modülü); **medrese koordinatları** —
     veritabanındaki gerçek değerler 5, 4 ve 3 ondalıkla aranır, bulunursa **hata** (değer günlüğe ve bulguya yazılmaz, yalnızca adres ve medrese
     kısa adı). Tarama, gece yenilemesinden sonra sayfaları önbelleğe de ısıtır.
     - **Beklenen yanıt bağlantı türüne göredir:** sayfa ve görsel `200`; eski kısa ad `308` (bulgu: `eski-adres`, uyarı); `/api/takvim/*` `200`.
       `/api/harita/*` bağlantıları **istenmez** (yönlendirme adresi koordinat içerir; geçerliliği veriden denetlenir: medrese yayında ve konumu var).
     - Tarama istekleri uygulama içi hız sınırına takılmaz: üretimde `CF-Connecting-IP` başlığı olmayan istek yalnızca sunucunun kendi içinden
       gelebilir (güvenlik duvarı yalnızca Cloudflare'e açık) ve sınırdan muaftır (`02-teknik-mimari.md` → "Güvenlik").
  **Sonuç:** "temiz" (`clean`) = hiç hata yok (uyarı ve bilgi olabilir; ör. seed'deki yer tutucular uyarıdır). `warning` yalnızca denetimin eksik kaldığı durumdur (bağlantı sınırı aşıldı, bulgu listesi kesildi); `error` en az bir hata demektir. Tarama bulguları `tarama-` önekiyle saklanır.
  3. Temizlik: 365 günden eski günlük satırları, son 60 çalışmadan eski denetim sonuçları.
  4. Sonucu `site-checks`'e (Denetim sonuçları), son çalışmayı `system-status`'e yazar (`context: { disableRevalidate: true, fromJob: true }`).
- **Uyarı kanalı:** ücretli servis yoktur. `GET /api/saglik/denetim` son gece denetimi 26 saatten yeni ve hatasızsa `200`, değilse `503` döner
  (yalnızca `{ ok }`; ayrıntı yok, `no-store`). Uygulama ilk açılışından (`firstSeenAt`) bu yana 26 saat dolmadıysa ve henüz denetim yoksa `200`
  döner (yeni kurulum e-posta yağdırmaz). Ücretsiz çalışma süresi izleyicisi bu adresi de yoklar ve sorun olunca e-posta gönderir
  (`09-yayin-ve-isletim.md`).
- **Sistem durumu** (`system-status`, gizli tekil kayıt): uygulamanın ilk açılış zamanı (`firstSeenAt`) ve gece yenilemesi, namaz vakitleri,
  bildirim gönderimi ve site denetimi için son çalışma, son başarılı çalışma ve kısa mesaj. Uç noktalar ve işler yazar; Site durumu okur.

### Elle canlı denetim (isteğe bağlı)

`pnpm denetle:canli --url https://<alan>`: geliştiricinin bilgisayarından, Playwright ile yayındaki siteye karşı dayanıklılık denetimlerini
(yatay taşma, taşan öğe, kırık görsel, konsol hatası, axe) çalıştırır. Rapor: `test-results/canli/rapor.md`. Teslimde ve büyük içerik
değişikliklerinden sonra kullanılır. Zamanlanmış değildir; GitHub Actions'tan çalıştırılmaz (Cloudflare bot korumasına takılır).

## Görünüm ve düzen

Tekil kayıt `appearance` (yalnızca yönetici yazar; alanlar `06-veri-modeli.md`). Paneldeki sekmeler: Marka · Tema · Ana gösterim · Sayfa
görselleri · Ana sayfa bölümleri · Alt bilgi. Site düzeni (`[locale]/layout.tsx`) bu kaydı `toPublicAppearance()` ile okur; eksik veya bozuk
alan `src/lib/varsayilanlar.ts`'teki değere düşer.

### Marka

- **Logo** (`logo`, zorunlu; SVG veya PNG): üst çubuk, telefon menüsü, alt bilgi ve `Organization` yapısal verisi. Sitede kendi alanımızdan,
  `/simge/logo?v=<sürüm>` yolundan sunulur (R2'den doğrudan gelseydi CSP `img-src 'self'` engellerdi; Next SVG'yi `/_next/image`'den geçirmez).
  **Marka yazısını göster**
  (`showBrandText`, öntanımlı açık): logo zaten yazı içeriyorsa kapatılır. Marka yazısının metni arayüz metnidir (`brand.line1`, `brand.line2`);
  sekmedeki "Marka yazısını düzenle" düğmesi ilgili Arayüz metinleri kaydını açar.
- **Uygulama simgesi** (`appIcon`, kare PNG ≥ 512): `/simge/<ad>` (`32.png`, `180.png`, `192.png`, `512.png`, kenar boşluklu
  `maskable-512.png`) sharp ile bundan üretilir; `manifest.ts` (`dynamic = 'force-dynamic'`) ve `<head>` bağlantıları `?v=<sürüm>` ekiyle verir
  (Cloudflare önbelleği eski simgeyi göstermez). Boşsa `public/simgeler/` içindeki paket simgeleri kullanılır. Sekme panelde ana ekran ve
  tarayıcı sekmesi önizlemesi çizer.
- **Varsayılana dön** düğmesi kenar çubuğundadır (`ui` alanı; bölüm sırası için ayrıca "Sırayı sıfırla" düğmesi bölüm sekmesindedir).
- **Paylaşım görseli** (`shareImage`, 1200 × 630): kendi SEO görseli olmayan bütün sayfaların `og:image`'ı. Sekme panelde WhatsApp bağlantı
  kartı önizlemesi çizer.

### Tema ve ton

- **Renk teması** (`theme`): `zumrut` (öntanımlı, onaylı) · `lacivert` · `komur`. **Ana gösterim tonu** (`heroTone`): `gunbatimi` (öntanımlı,
  açık camlı söz kartı) · `mavisaat` (koyu camlı söz kartı). Panelde seçim, `public/panel/temalar/` küçük görselleriyle kart olarak yapılır
  (kaynak: `design/goruntuler/temalar/`).
- Site `<html data-tema="…" data-ton="…">` yazar; renkler `design/temalar.css`'ten (`src/app/(frontend)/temalar.css`). **Yalnızca koyu zemin
  tonları ve söz kartının camı değişir**; altın vurgu, açık bölümler, yazı renkleri, yazı tipleri ve ölçüler her temada aynıdır. Ana gösterim
  görseli tondan bağımsız seçilir; Mavi saat tonu mavi saatte çekilmiş bir fotoğrafla en iyi görünür (denetim kutusunda bilgi).
- reference.css'te sabit yazılmış koyu tonlar üretimde belirteçle yazılır (`--color-hero`, `--color-sheet`, `--overlay-rgb`, `--overlay-top-rgb`);
  tema değişince eski renkte kalan yer olmaz.
- Yeni tema eklemek kod değişikliğidir: `temalar.css`'e blok, seçeneğe değer, tema matrisi testine satır.

### Ana gösterim

- **Görsel** (`hero.image`), **konum** (`hero.position`: `tasarim` = reference.css'teki konum, `odak` = görselin odak noktası) ve **örtü
  koyuluğu** (`hero.overlay`, 40–80, 5'er adım, öntanımlı 60; kaydırıcı).
- Örtü: ana gösterimin soldan koyulaşan katmanı `k = overlay / 60` ile ölçeklenir (60'ta tasarımın aynısı):
  `rgb(var(--overlay-rgb) / min(1, calc(.84 * var(--hero-overlay-k))))` … (aynı çarpan 30 % ve 56 % duraklarına, telefondaki dikey örtüye de
  uygulanır; üst ve alt geçiş değişmez). `--hero-overlay-k` ana gösterime satır içi stil olarak yazılır.
- **Okunurluk tahmini** (`src/lib/denetim/okunurluk.ts`): `L` = görselin metin tarafındaki parlaklığı (`luminance`; sol ve sağ bölgeden büyüğü,
  Arapça düzen aynalandığı için). Örtünün metin bölgesindeki etkin saydamlığı `a = min(1, 0,64 × k)`, örtü renginin parlaklığı `Lo`.
  Zemin `Lb = L × (1 − a) + Lo × a`, beyaz metinle kontrast `1,05 / (Lb + 0,05)`. 4,5:1'in altı uyarı, 3:1'in altı engeldir (yalnızca görsel veya
  örtü yayındaki sürüme göre değiştiyse). Öneri, 4,5:1'e ulaşan en küçük örtü değeridir; 80 de yetmiyorsa "daha koyu bir görsel seçin". Sayfa başlıklarında
  aynı hesap sabit `a = 0,70` ile yapılır ve yalnızca uyarı verir. Tahmindir; son karar önizlemededir.

### Sayfa görselleri

`pageImages` altındaki her yuva `{ image, position }` grubudur: `aboutHero`, `programsHero`, `madrasasHero`, `registrationHero` (sayfa başlıkları),
`risaleImage` (Risale-i Nur başlığı ve ana sayfa Risale-i Nur bölümü), `homeLessonsImage` (ana sayfa ders bölümü zemini, `.salon`), `filmImage`
(tanıtım filmi kartı), `bandImage` (geniş bant ve çağrı kutusu zemini), `registrationCtaImage` (Kayıt ve İletişim sayfasındaki "Size en yakın medreseyi bulun" kutusunun zemini; öntanımlı `medrese.webp`).

- **Konum:** aynı fotoğraf tasarımda yerine göre farklı kırpılır (ör. `hero-mavi.webp` Vakfımız'da `64% 56%`, Programlar'da `100% 70%`; telefonda
  bazı yerlerde ayrı değer). `position = tasarim` iken her yuva reference.css'teki masaüstü ve telefon konumlarını aynen kullanır; seed bu
  değerle gelir ve görsel testler bunu karşılaştırır. Yuvaya yuvanın varsayılanı olmayan **farklı bir görsel** seçilince `beforeChange` konumu
  `odak` yapar (denetim kutusunda bilgi: "Konum, görselin odak noktasına göre ayarlandı; odak noktasını Medya'dan değiştirebilirsiniz.").
  Yuvaya kendi varsayılan görseli geri gelince ("Varsayılana dön" dahil) konum yeniden `tasarim` olur.
- Ana gösterimde de aynı kural geçerlidir. Diğer bütün görseller (kartlar, medrese fotoğrafları, duyuru kapakları, blok görselleri) doğrudan odak
  noktasını kullanır (öntanımlı orta).

### Ana sayfa bölümleri

`homeSections`, ana gösterimden sonraki yedi bölümün sırası ve görünürlüğüdür. Panelde satırlar sürüklenerek sıralanır; satır başlığında bölümün
Türkçe adı ve gizliyse "Gizli" etiketi görünür (`RowLabel`). Bölüm türü salt okunurdur.

| `section` | Paneldeki ad | Zemin | Kapatılabilir |
|---|---|---|---|
| `risale` | Risale-i Nur tanıtımı | koyu | ✓ |
| `kayit` | Kayıtlar ve duyurular | açık | — |
| `dersler` | Haftalık program | koyu | — |
| `hizmetler` | Faaliyet alanları ve tanıtım filmi | açık | ✓ |
| `medreseler` | Medreselerimiz | koyu | — |
| `akis` | Faaliyet akışı | açık | ✓ |
| `vecize` | Ayet, hadis, vecize ve namaz vakitleri | koyu | ✓ |

1. Her bölüm listede tam bir kez bulunur. `beforeValidate` listeyi düzeltir: eksik bölüm sona görünür olarak eklenir, tekrar ve bilinmeyen değer
   silinir.
2. `kayit`, `dersler` ve `medreseler` kapatılamaz (engel): sitenin üç işi bu bölümlerdedir.
3. **Ana gösterimden sonraki ilk görünür bölüm koyu olmalıdır (engel).** Ana gösterimin hizmet kısayolları şeridi masaüstünde bir sonraki bölümün
   üstüne taşar (`.hero-panel`, −92 px) ve ana gösterimin alt geçişi o bölümün zeminine bağlanır. İlk bölüm `.after-hero` düzenini alır:
   `.rn`'nin üst boşlukları (≥1101: 176 px, ≤1100: 84 px, ≤700: 56 px). Ana gösterimin alt geçiş rengi `--hero-fade` ile ilk bölümün zeminine
   eşitlenir (`night` veya `night-2`). İlk bölüm `dersler` ise sağ üstteki zemin görseli (`.salon`, `top: 0`) üst kenarında sert bir çizgi
   bırakmasın diye `.after-hero .salon` kuralı görselin üstüne `--hero-fade` renginden saydama bir geçiş ekler. İzin verilen her ilk bölüm (`risale`,
   `dersler`, `medreseler`, `vecize`) için ana sayfanın ilk ekranları dayanıklılık testinde görüntülenip incelenir.
4. Aynı tonda iki bölüm art arda gelirse uyarı verilir (öneri: araya karşıt tonlu bir bölüm). Son bölüm ile alt bilgi arasındaki geçiş tasarımdaki
   gibidir.
5. `vecize` kapalıysa namaz vakitleri kartı sayfada yoktur: telefon üst çubuğundaki vakit çipi bağlantısız gösterilir (`/#vakitler` adresi
   olmaz), üst şeritteki vakitler sürer. `hizmetler` kapalıysa tanıtım filmi kartı da görünmez (aynı bölüm).
6. Bölüm kimlikleri (`id`) sıradan bağımsızdır; sayfa içi bağlantılar sıra değişince bozulmaz. Gizlenen bölüme giden bağlantı varsa (`/#akis`
   gibi) denetim kutusu uyarır ve bağlantıları listeler; yeni bağlantı gizli bölüme verilemez (engel, "Biçim ve tutarlılık").
7. "Sırayı sıfırla" düğmesi tasarımdaki sırayı, hepsi görünür olarak taslağa yazar.

### Alt bilgi bağlantıları

- `footerLinks.about` (Vakfımız sütunu) ve `footerLinks.programs` (Programlar sütunu): sütun başına 1–6 satır; 5'i geçince uyarı ("tasarımdaki
  düzen 5 bağlantıdır"). İletişim sütunu ve sosyal bağlantılar Site ayarları'ndan otomatik gelir; yasal bağlantılar sabittir (metinleri Diller ve
  yasal metinler'de).
- Satır: `href` (iç adres, dil öneki olmadan; `src/lib/adresler.ts` ile denetlenir) ve isteğe bağlı `label` (yerel). **Yazı boşsa otomatiktir:**
  bilinen site adreslerinde arayüz metninden (`/vakfimiz#tarihce` → `footer.historyAims`, `/programlar?tur=kuran` → `footer.quran`,
  `/risale-i-nur` → `nav.risale` …; eşleme `adresler.ts`'te), Sayfalar kaydında sayfanın başlığından gelir. Böylece beş dilde çeviri
  kendiliğinden gelir; yönetici isterse dil dil yazıyı değiştirir. `label` dil yedeği **kapalı** okunur (`fallbackLocale: false`): Türkçe özel
  yazı başka dillere taşmaz, o dilde boşsa otomatik yazı gelir. Seed satırları yalnızca `href` taşır.
- Sütun başlıkları (VAKFIMIZ, PROGRAMLAR, İLETİŞİM) arayüz metnidir.

## Arayüz metinleri

Koleksiyon `ui-texts` (yalnızca yönetici; taslaklı, önizlemeli). Kod içindeki dil dosyaları (`src/messages/*.json`) öntanımlıdır; bu koleksiyon
yalnızca **değiştirilen** anahtarları tutar.

- **Birleştirme** (`src/i18n/request.ts`, `src/lib/arayuz-metinleri.ts`): `L` dili için
  `trÖntanımlı ← trDeğişiklik ← LÖntanımlı ← LDeğişiklik` (sağdaki kazanır). Eksik çeviri Türkçeye düşerken Türkçe değişiklik de geçerli olur.
  Değişiklikler istek başına bir kez okunur (React `cache`); taslak kipinde taslaklar okunur. Bir değişiklik yayınlanınca bütün sayfalar yenilenir.
  Çevrim dışı sayfa ve kök 404 statiktir, değişiklikleri kullanmaz.
- **Kayıt:** `key` (oluşturulduktan sonra salt okunur; oluştururken bilinen anahtarlar arasında arama yapılan seçim), `value` (yerel), `note`
  ("Neden değiştirildi?"), gizli `defaultAtSave` (kaydedildiği andaki öntanımlı metin, dil dil; "öntanımlı değişti" kontrolü için).
- **Doğrulama (engel):** anahtar `tr.json`'da var; ICU sözdizimi geçerli (`@formatjs/icu-messageformat-parser`); yer tutucular (`{program}`,
  `{count, plural, …}` adları) ve zengin metin etiketleri (`<b>…</b>`) öntanımlıdakiyle **aynı**; uzunluk sınırın içinde (yukarıdaki tablo);
  boş değil, başta veya sonda boşluk yok; `<` `>` yalnızca öntanımlıdaki etiketler için. Kesin içerik kuralı ifadeleri engel, bağlamsallar
  uyarıdır. Yayında bütün dillerin değeri denetlenir ("Korumalar" → "Üç seviye"). Buna rağmen biçimlenemeyen bir metin çıkarsa
  site o anahtarın koddaki öntanımlı metnini gösterir ("Dayanıklı gösterim" madde 8).
- **Gezgin:** liste görünümünün üstünde (`beforeListTable`) bütün anahtarlar ad alanına göre gruplu, aranabilir bir tabloda durur: anahtar,
  açık dildeki öntanımlı metin, varsa değişiklik ve durum (değişmedi · değişti · taslak · öntanımlı değişti · çöp kutusunda). "Değiştir" yeni
  kaydı anahtarla açar (anahtarın kaydı çöp kutusundaysa onu geri yükleyip açar); "Varsayılana dön" kaydı çöpe atar. Kayıt ekranında açıklama
  öntanımlı metni, yer tutucuları ve sınırı gösterir.
- `brand.line1` ve `brand.line2` Görünüm ve düzen → Marka sekmesinden de açılır. Çeviri süreci değişmez: dil dosyaları koddadır,
  `src/messages/durum.json` kontrol durumunu tutar (`07-cok-dillilik-ve-rtl.md`).

## Yeni sayfalar ve bloklar

Koleksiyon `pages` (Sayfalar; sürümlü, taslaklı, çöp kutulu). Editör, onaylı bileşenlerden oluşan blokları sıralayarak yeni sayfa kurar. Sayfa
`/[dil]/<kısa-ad>` adresinde yayınlanır, **üst menüye eklenmez**; iç adres alanlarından (blok düğmeleri, üst şerit, hizmet bağlantıları — editör) ve alt
bilgi bağlantılarından (Görünüm ve düzen — yönetici) bağlanır.

- **Adres:** `src/app/(frontend)/[locale]/[...rest]/page.tsx` tek parçalı adresi yayındaki bir Sayfalar kaydında arar; bulursa çizer, eski kısa
  adsa `308` ile yönlendirir, değilse `notFound()`. Ayrılmış kısa adlar kullanılamaz: `vakfimiz`, `risale-i-nur`, `programlar`, `medreseler`,
  `duyurular`, `kayit-ve-iletisim`, `kvkk`, `cerez-politikasi`, `kunye`, `admin`, `api`, `simge`, `panel`, `bilesenler`, dil kodları ve `_`, `~` veya `.` içeren
  adlar.
- **Kayıt:** `title` (yerel, 40/60), `slug`, `layout` (bloklar; 1–20, **ilki `pageHero` olmalı ve yalnızca bir tane olabilir**: ikinci başlık ikinci `h1` üretir), `meta` (SEO), `translationStatus`,
  `previousSlugs`. Site haritasına ve site içi aramaya (yeni "Sayfalar" grubu) girer; `BreadcrumbList` "Ana Sayfa › <başlık>".
- **Bloklar** (`src/blocks/<blok>/config.ts` + bileşen). Her blok tasarımda var olan bir bölümün aynısıdır; zemin tonu blok türüne bağlıdır:

| Blok | Tasarımdaki karşılığı | Alanlar · önerilen / en fazla | Zemin |
|---|---|---|---|
| `pageHero` | Fotoğraflı veya desenli sayfa başlığı (`.phero`, `.patx`) | üst başlık 24/32 · başlık 28/48 · giriş 200/240 · görsel (desende yok) · 0–2 düğme (yazı 20/24 + iç adres) | koyu |
| `richText` | Uzun metin (`.prose`) | zengin metin: h2, h3, paragraf, kalın, italik, bağlantı, liste | açık |
| `imageText` | Vakfımız tarihçe düzeni (metin + görsel) | başlık 40/56 · zengin metin · görsel · görsel yanı (başta/sonda) | açık |
| `cards` | Hizmet kartları (`ServiceCard`) | başlık 40/56 · giriş 160/220 · 2–6 kart: görsel, başlık 28/36, metin 120/160, isteğe bağlı iç adres | açık |
| `steps` | Kayıt adımları (`Steps`) | başlık 40/56 · 2–5 adım: başlık 24/32, metin 100/140 | açık |
| `faq` | Sık sorulanlar (`Faq`, `FAQPage` verisi) | başlık 40/56 · 1–15 soru: soru 100/120, cevap 400/600 | açık |
| `callToAction` | Geniş bant çağrısı (`.band`) | başlık 40/56 · metin 140/180 · eylem: WhatsApp (genel hat) · telefon · iç adres; düğme yazısı 20/24 | bant (açık bölüm içinde) |
| `quote` | Söz kartı (`QuoteCard`) | metin 220/300 · kaynak 48/64 | koyu |
| `contactBox` | Kayıt ve İletişim "Genel iletişim" dört kutusu (`.cways`: telefon, WhatsApp, e-posta, konum; değerler Site ayarları'ndan) | başlık 40/56 | koyu |
| `lessonList` | Ders kartları (`LessonCard`, ana sayfa düzeni) | başlık 40/56 · tür ve dönem süzgeci (dönem boşsa bugünden itibaren 60 günün haftalık ve aylık oturumları, ardından dönemlik programlar) · 3–9 ders | koyu |
| `announcementList` | Duyuru kartları (`NewsCard`) | başlık 40/56 · kategori süzgeci · 3–8 duyuru | açık |

- Kurallar: aynı tonda iki blok art arda gelirse uyarı; görselsiz `pageHero` desenli başlık olur; `richText` içinde görsel ve başka blok yoktur;
  Risale-i Nur metni yayımlanmaz (içerik kuralı); blok düğmelerinde dış adres yoktur.
- Seed'deki `ornek-yaz-okulu` kaydı **taslaktır**, yayımlanmaz; blokların panelde nasıl göründüğünü gösterir.

## Panel düzeni

- **Menü grupları** (`admin.group`): İçerik (Duyurular, Dersler, Takvim notları, Sayfalar, Günün sözleri, Eser tanıtımları) · Medreseler ve kayıt
  (Medreseler, Kayıt programları, İletişim noktaları) · Vakıf (Vakfımız sayfası, Risale-i Nur sayfası, Yönetim kurulu) · Medya · Site (Site
  ayarları, Görünüm ve düzen, Arayüz metinleri, Diller ve yasal metinler, Site durumu) · Sistem (Kullanıcılar, Değişiklik günlüğü, Denetim
  sonuçları, Namaz vakitleri, Bildirim abonelikleri). Sistem durumu gizlidir. Görünüm ve düzen ile Diller ve yasal metinler editöre salt
  okunur görünür; Arayüz metinleri yalnızca yöneticiye görünür; çevirmen bu üçünü hiç görmez.
- **Açıklamalar:** her alanın `admin.description`'ı Türkçedir ve `src/lib/icerik-sinirlari.ts`'ten üretilir (`aciklama('announcements.excerpt')`
  → "Duyuru kartında ve bildirimde görünür. Önerilen 160, en fazla 220 karakter.").
- **Liste görünümleri:** her listede durum (yayında · taslak · zamanlandı), çeviri durumu, denetim durumu (`reviewStatus`) ve son değişiklik
  sütunları; "Sorun var" süzgeci `reviewStatus` alanına göre çalışır.
- Panel arayüzü Payload'ın Türkçe çevirisiyle; özel bileşenlerin metinleri `src/panel/metinler.ts`'tedir.

## Testler

Ayrıntı: `10-test-ve-kabul.md`.

- **Birim:** sınır tablosu ile alan `maxLength`'lerinin eşleşmesi; denetim kuralları (her kural için geçen ve kalan örnek); okunurluk hesabı;
  `adresler.ts` (geçerli ve geçersiz adresler); `etki.ts` ile yenileme tablosunun eşleşmesi; arayüz metni doğrulaması (yer tutucu, ICU, etiket,
  uzunluk); `homeSections` normalleştirmesi ve kuralları; birleştirme sırası.
- **Bütünleşik:** kullanılan kaydı çöpe atma, kalıcı silme ve yayından kaldırma engeli; editörün kalıcı silememesi; çevirmenin yayınlayamaması,
  çöpten geri yükleyememesi, sürüm geri yükleyememesi ve Görünüm'ü, Diller ve yasal metinler'i okuyamaması; "değişti" denetiminin yayındaki sürüme
  göre çalışması (otomatik kayıttan sonra da); başka bir dildeki engelin tüm dillerde yayını durdurması; yayımlanmış sürümün taslaksız geri
  yüklenememesi; kısa ad değişince `previousSlugs` (yalnızca yayında); engelli kaydın zamanlanamaması; taslak ve otomatik kaydın sayfa
  yenilememesi; GPS bilgili bir JPEG yüklemesinde özgün dosyada ve bütün boyutlarda EXIF kalmaması; metne yazılmış koordinat ve harita
  bağlantısının engellenmesi; günlük satırları.
- **Üretim sunucusunda:** zamanlanmış yayının sayfayı yenilemesi (iç istek yolu) `pnpm start:test` üzerinde denenir; geliştirme sunucusu önbellek
  tutmadığı için bu hatayı göstermez.
- **Zorlama ve dayanıklılık:** `pnpm test:dayaniklilik` — sınırların en fazla değerleriyle, görselsiz ve sırası değişmiş verinin (`pnpm seed
  --zorlama`) bütün sayfalarda taşma, kırık görsel ve işlenmemiş yer tutucu üretmediği; Türkçe ve Arapça; masaüstü, tablet, telefon. Ayrıca izin
  verilen her ilk bölüm (`risale`, `dersler`, `medreseler`, `vecize`) için ana sayfanın ilk ekranlarının görüntüsü alınır ve incelenir.
- **Tema matrisi:** 3 tema × 2 ton; ana sayfa, Vakfımız ve medrese paneli açık Medreseler'de axe renk kontrastı.
- **Panel uçtan uca:** rollerle giriş, önizlemenin taslağı göstermesi, engel ve uyarıların görünmesi, yayın onayı penceresi, silme koruması, sürüm geri
  yükleme, arayüz metni değişikliği ve "Varsayılana dön", Görünüm değişikliğinin önizlemede `data-tema` olarak görünmesi, Site durumu bulguları.

## Kod yerleşimi

```
src/
  panel/                         # yalnızca yönetim paneli (Payload import map yolları '/panel/...')
    bilesenler/                  # ReviewBox, CharacterCounter, PublishWithReview, UnpublishWithReview, UsageBox, ImpactBox,
                                 # ThemePicker, OverlaySlider, SectionRowLabel, UiTextExplorer, ResetToDefault, SiteStatusSummary,
                                 # BrandPreview (simge ve paylaşım kartı önizlemesi)
    gorunumler/SiteDurumu.tsx    # /admin/site-durumu
    metinler.ts
  payload/is-kuyrugu.ts          # jobsCollectionOverrides: zamanlarken engel denetimi ve "zamanlandı" günlüğü (jobs.runHooks: true)
  payload/surumler.ts            # taslak ve sürüm ayarı
  blocks/                        # Sayfalar blokları (config + bileşen)
  lib/
    icerik-sinirlari.ts          # bütün sınırlar ve görsel kuralları (tek kaynak)
    etki.ts                      # değişiklik → etkilenen adresler (yenileme + panel)
    iliskiler.ts                 # kullanım haritası (silme ve yayından kaldırma koruması)
    adresler.ts                  # iç adres doğrulaması, tanınan parametre ve çapalar, otomatik bağlantı yazıları
    onizleme.ts                  # önizleme adresleri
    yenile.ts                    # yalnızca yayın değişince; REST → revalidatePath, Local API → /api/cron/yenile iç isteği
    yayindaki.ts                 # kaydın yayındaki sürümü ("değişti" karşılaştırmaları)
    varsayilanlar.ts             # Görünüm ve düzen varsayılanları (= seed/gorunum.json)
    arayuz-metinleri.ts          # değişiklikleri okur, birleştirir, doğrular
    denetim/                     # kurallar/<kayıt>.ts, icerik-kurallari.ts, okunurluk.ts
    site-durumu/                 # kontroller/<alan>.ts, meta.ts, veri.ts, hesapla.ts, tarama.ts, denetim.ts
  jobs/site-denetimi.ts
  app/api/onizleme/route.ts · app/api/onizleme/kapat/route.ts · app/api/saglik/denetim/route.ts · app/simge/[ad]/route.ts (logo ve simgeler)
  app/(frontend)/temalar.css     # design/temalar.css
public/varsayilan/               # paket görsellerinin kopyası (Görünüm ve düzen yedeği)
```

Payload uç noktaları (kök `endpoints`; yalnızca yönetici ve editör, kullanıcının yetkisiyle): `GET /api/panel/kullanim`, `GET /api/panel/yayin-ozeti`,
`POST /api/panel/varsayilana-don` (yalnızca yönetici), `POST /api/panel/acil-kaldir` (yalnızca yönetici). Yeni bağımlılıklar:
`@payloadcms/live-preview-react` (Payload ile aynı sürüm), `@formatjs/icu-messageformat-parser`.

## Kaynaklar

[Live Preview](https://payloadcms.com/docs/live-preview/overview) ·
[Sunucu tarafı canlı önizleme](https://payloadcms.com/docs/live-preview/server) ·
[Taslaklar](https://payloadcms.com/docs/versions/drafts) ·
[Otomatik kayıt](https://payloadcms.com/docs/versions/autosave) ·
[Sürümler](https://payloadcms.com/docs/versions/overview) ·
[Çöp kutusu](https://payloadcms.com/docs/trash/overview) ·
[Belge kilidi](https://payloadcms.com/docs/admin/locked-documents) ·
[Özel görünümler](https://payloadcms.com/docs/custom-components/custom-views) ·
[Belge bileşenleri](https://payloadcms.com/docs/custom-components/edit-view) ·
[Yükleme ve odak noktası](https://payloadcms.com/docs/upload/overview) ·
[Next.js taslak kipi](https://nextjs.org/docs/app/guides/draft-mode) ·
[Payload çöp kutusu kancaları (buildwithmatija)](https://www.buildwithmatija.com/blog/payload-cms-trash-preserve-hooks-soft-delete)
