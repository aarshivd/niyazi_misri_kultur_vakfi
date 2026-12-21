# 08 · Entegrasyonlar

Dış servislerin hiçbiri ücretli değildir; site her zaman kendi veritabanından okur, dış servis çökse de sayfalar açılır.

## 1. Namaz vakitleri

**Birincil kaynak:** Diyanet İşleri Başkanlığı Namaz Vakti API'si (AwqatSalah) — ilçe düzeyinde resmî vakit.
**Yedek:** Aladhan API, Diyanet yöntemi (`method=13`) — hesaplanmış değer, resmî takvimden birkaç dakika sapabilir.

- Diyanet erişimi kullanıcı adı (e-posta) ve şifreyle; **uç nokta ve parametre başına günlük istek sınırı** vardır (kılavuz 5, hizmet sayfası 10; ilk 15 günde
  daha yüksek) ve verinin kendi sunucumuzda saklanması beklenir. Kod günde en çok **4** aylık vakit isteği atar. Hesap açma yolu ve koşulları
  henüz teyit edilmedi (`11-acik-kararlar.md`).
- Uç noktalar (kılavuz ve `awqatsalah.diyanet.gov.tr/openapi/v1.json` ile doğrulandı):
  - `POST /Auth/Login` gövde `{ email, password }` → `{ data: { accessToken, refreshToken }, success, message }`; erişim belirteci **45 dakika**.
    Belirteç bellekte tutulur (40 dakika sonra veya 401'de yeniden giriş; yenileme belirteci kullanılmaz).
  - `GET /api/Place/Cities/{stateId}` ilçe kimlikleri; `GET /api/PrayerTime/Monthly/{cityId}` aylık vakitler, `Authorization: Bearer <belirteç>`.
  - Satır alanları: `fajr sunrise dhuhr asr maghrib isha` (`"06:11"`) ve `gregorianDateLongIso8601` (`"2022-11-29T00:00:00.0000000+03:00"`; gün ilk 10
    karakterdir). `gregorianDateShortIso8601` adına rağmen `"29.11.2022"` döner, **kullanılmaz**. Eşleme: İmsak ← fajr, Güneş ← sunrise, Öğle ← dhuhr,
    İkindi ← asr, Akşam ← maghrib, Yatsı ← isha.
  - Yer kimlikleri bir kez bulunup `src/lib/vakitler/yerler.ts` içine sabit yazılır (hesap açılana kadar `null`: o yer yalnızca Aladhan'dan alınır).
- **İş planı** (`jobs/namaz-vakitleri`, Payload `schedule`: her gece 00.05 İstanbul = `5 21 * * *` UTC; `jobs.autoRun` çalıştırır): her gün Diyanet'te
  "hedef günde" resmî kaydı olmayan ve kimliği bilinen en fazla **4 yer** için aylık vakitler çekilir. Hedef gün, ayın 20'sinden itibaren **gelecek ayın ilk
  günü**, öncesinde bugündür (kaçırılan gün sonraki gün kendiliğinden telafi edilir). Sıra her gün 4 yer ilerler (12 yer → üç günde bir tur: yanıtı hedef günü
  kapsamayan veya hata veren yerler diğerlerini aç bırakmaz). Yanıttaki bugünden sonraki bütün günler yazılır; resmî (`diyanet`) kayıt hesaplanmışın
  (`aladhan`) üstüne yazar, tersi olmaz. Her gün ayrıca eksik gün kontrolü yapılır: bugünün veya yarının vakti olmayan her yer için ayın vakitleri Aladhan'dan
  hesaplanıp eksik günler `source: 'aladhan'` ile yazılır. Diyanet hata verirse (günlük hak bitti, 5xx…) o yer için Aladhan devreye girer.
  İş yazarken `context: { disableRevalidate: true, fromJob: true }` geçer; vakitler sayfa HTML'inde değil `/api/vakitler`'den geldiği için
  sayfa yenilemesi gerekmez.
- **Yedek tetikleyici:** `POST /api/cron/namaz-vakitleri` (Bearer `CRON_SECRET`) aynı işi yapar; bugün/yarın hâlâ eksik kalan yer varsa `502` döner
  (`scripts/cron.mjs` çıkış kodu 1). Aynı uç noktanın `yenile` işi gece yenilemesidir (`docs/06` → "Ortak kurallar").
- `DIYANET_EMAIL` / `DIYANET_PASSWORD` tanımlı değilse yalnızca Aladhan kullanılır.
- Aladhan isteği: `GET https://api.aladhan.com/v1/calendar/{yıl}/{ay}?latitude={lat}&longitude={lng}&method=13&timezonestring=Europe/Istanbul`.
  Eşleme: İmsak ← `Fajr`, Güneş ← `Sunrise`, Öğle ← `Dhuhr`, İkindi ← `Asr`, Akşam ← `Maghrib`, Yatsı ← `Isha`
  (`" (+03)"` ekleri temizlenir; Aladhan'ın `Imsak` alanı **kullanılmaz**).
- 12 yerin hesap koordinatları (ilçe merkezleri; kamuya açık bilgi, medrese konumu değildir):

  | Yer | Enlem | Boylam | Yer | Enlem | Boylam |
  |---|---|---|---|---|---|
  | merkez | 38.3554 | 38.3335 | doganyol | 38.3075 | 39.0347 |
  | akcadag | 38.3383 | 37.9708 | hekimhan | 38.8158 | 37.9300 |
  | arapgir | 39.0414 | 38.4942 | kale | 38.4022 | 38.7542 |
  | arguvan | 38.7814 | 38.2639 | kuluncak | 38.8800 | 37.6736 |
  | darende | 38.5469 | 37.5061 | puturge | 38.1964 | 38.8714 |
  | dogansehir | 38.0931 | 37.8786 | yazihan | 38.5947 | 38.1767 |

- `/api/vakitler?yer=<kod>` → `{ yer, kaynak, bugun: { tarih, imsak, gunes, ogle, ikindi, aksam, yatsi }, yarin: {…} }` (İstanbul tarihine göre;
  `yer` verilmezse `merkez`, geçersizse `400`). Kayıt yoksa ve Aladhan erişilebilirse anlık hesaplanıp kaydedilir (aynı yer için eşzamanlı istekler tek
  Aladhan isteği atar; başarısız olursa o yer 5 dakika yeniden denenmez); o da olmazsa `503` (`no-store`). Başarılı yanıt
  `Cache-Control: public, s-maxage=<en çok 3600, gece yarısına kalan süreyi aşmaz>`. Yanıt koordinat ve kayıt kimliği taşımaz.
- **İstemci** (`components/kabuk/usePrayerTimes.ts` + `vakit-deposu.ts`): üst şerit, telefon çipi ve ana sayfa kartı aynı depoyu paylaşır. Seçili yer
  `localStorage`'da (`vakit-yeri`; erişilemezse yalnızca bellekte) hatırlanır, geçersiz kayıt `merkez`'e düşer; sunucu çıktısı ve ilk istemci çizimi her zaman
  `merkez`'dir (hidrasyon). Sayfanın gömdüğü Malatya · Merkez bugün ve yarın vakitleri tohumdur: bugün ve yarın tohumda varsa ağ isteği atılmaz; başka yer
  seçilince veya sayfa bayatlamışsa (bugün ya da yarın yok) `/api/vakitler` çağrılır. Yüklenirken kartta saatler `--:--` (`aria-busy`), getirilemezse kart
  "Vakitler şu an yüklenemedi." der; şerit ve çip bu durumlarda gizlidir (başka yerin saati yeni yerin adıyla görünmez). Şeritte Merkez "Malatya", diğer
  yerler kendi adıyla yazılır.
- **Sıradaki vakit ve kalan süre** istemcide hesaplanır; yatsıdan sonra yarının imsakı "sıradaki" olur. Dakikada bir güncellenir.
- Sayfadaki kaynak satırı `kaynak` değerine göre "Kaynak: Diyanet İşleri Başkanlığı" veya "Kaynak: hesaplanmış vakitler (Diyanet yöntemi)".

## 2. Haritada aç

- Medresenin konumu panelde `location.lat` (enlem) ve `location.lng` (boylam) sayı alanlarına girilir. Alan açıklaması: "Google Haritalar'da
  yere sağ tıklayın; çıkan `38.35540, 38.33350` değerinin ilki enlem, ikincisi boylamdır." Kolaylık olarak tek kutuya yapıştırılan
  "enlem, boylam" metnini iki alana bölen küçük bir admin bileşeni eklenebilir. Konum sayfaya, gömülü veriye ve herkese açık API'ye **yazılmaz**.
- Düğme `/api/harita/<slug>` adresine gider (`target="_blank" rel="nofollow noopener"`). Sunucu yayımlanmış medreseyi bulur ve
  **302** ile yönlendirir:
  - iPhone/iPad (`User-Agent` iOS): `https://maps.apple.com/?ll=<lat>,<lng>&q=<medrese adı>`
  - diğerleri: `https://www.google.com/maps/search/?api=1&query=<lat>%2C<lng>`
- Yanıt başlıkları: `Cache-Control: private, no-store`, `X-Robots-Tag: noindex, nofollow`. Bilinmeyen, taslak (`publishedWhere`) veya
  konumsuz medrese → 404. IP başına dakikada 20 istek (`CF-Connecting-IP`); aşımda `429`.
- Vakıf merkezi için aynı uç nokta Site ayarları → `headquarters` medresesinin slug'ıyla kullanılır.
- Ne sağlar, ne sağlamaz: düğmeye basan herkes konumu haritada görür. Yönlendirme koordinatı sayfa kaynağından, arama motorlarından ve
  toplu indirmeden uzak tutar; hız sınırı toplu taramayı **zorlaştırır**, imkânsız kılmaz. Hiç paylaşılmaması gereken bir yerin konumu
  panele girilmez (düğme o zaman görünmez).

## 3. "Bana en yakın"

- `POST /api/en-yakin` gövde `{ lat: number, lng: number }` (zod; Türkiye sınırları kaba kutusu dışında `400`).
- Sunucu yayımlanmış ve konumu olan medreselere Haversine mesafesi hesaplar → `[{ slug, km }]` (km tam sayıya yuvarlanır, 1'in altı `0`).
- Yalnızca yayımlanmış medreseler (`publishedWhere`). İstek gövdesi **günlüğe yazılmaz**, saklanmaz; yanıt `no-store`. IP başına dakikada
  10 istek (`CF-Connecting-IP`). Arayüz: `km: 0` → "1 km'den yakın", diğerleri "≈ {km} km".

## 4. WhatsApp ve telefon

- Sohbet bağlantısı: `https://wa.me/<ülke kodu + numara, yalnız rakam>?text=<encodeURIComponent(mesaj)>` (ör. `https://wa.me/905321234567?text=...`).
  API, işletme hesabı veya ücret yoktur.
- Hazır mesajlar seçili dilde `messages.whatsapp.*` şablonlarından (veya iletişim noktasının `messageTemplate` alanından) üretilir.
- WhatsApp kanalına duyuru paylaşımı **elle** yapılır; panelde duyuru ekranındaki "WhatsApp metnini kopyala" düğmesi metni hazırlar.
- Telefon: `tel:+90…`; görüntüde `0 (532) 123 45 67` biçimi (`lib/telefon.ts`).

## 5. Bildirim (Web Push)

- Servis çalışanı Serwist ile (`src/sw.ts`, `@serwist/turbopack`; `/serwist/sw.js`, kapsam `/`, yalnızca üretim derlemesinde kayıtlıdır). `push` olayında
  bildirim gösterir (başlık, gövde, simge, abonenin dili ve yönü, `tag` = duyuru adresi: aynı duyurunun ikinci bildirimi birincinin yerini alır);
  `notificationclick` yalnızca aynı kökenli adresi açar (aksi hâlde ana sayfa) veya açık sekmeye odaklanır/yönlendirir.
- VAPID anahtarları: `npx web-push generate-vapid-keys` → `VAPID_PUBLIC_KEY`, `VAPID_PRIVATE_KEY`, `VAPID_SUBJECT` (`mailto:` adresi).
  Açık anahtar istemciye `lib/config.ts` üzerinden sunucu bileşeninden prop olarak geçer (`NEXT_PUBLIC_` kullanılmaz).
- Abonelik: "Bildirimleri Aç" → `Notification.requestPermission()` (yalnızca dokunma ile) → `pushManager.subscribe({ userVisibleOnly: true,
  applicationServerKey })` → `POST /api/bildirim { subscription, locale }`. Kapatma ("Bildirimleri kapat"): `DELETE /api/bildirim { endpoint }` + `unsubscribe()`.
  Durum tek bir tarayıcı deposundadır (alt bilgideki kutu ve Duyurular yan kutusu aynı durumu paylaşır). Sunucuya kaydedilemeyen yeni abonelik tarayıcıda
  geri alınır ("Bildirimler şu an açılamadı" notu); farklı VAPID anahtarıyla alınmış eski abonelik bırakılıp yenisi alınır; site dili değişince abonelik
  yeni dille bir kez güncellenir. İzin reddedilmişse düğme yerine açıklama görünür. Servis çalışanı kayıtlı değilse (geliştirme sunucusu) düğme çizilmez.
- `POST/DELETE /api/bildirim` (zod, en çok 4 KB gövde, IP başına dakikada 10 istek, `204`, `no-store`): abonelik adresi yalnızca bilinen push
  servislerinin (`fcm.googleapis.com`, `*.push.services.mozilla.com`, `*.push.apple.com`, `*.notify.windows.com`) `https` adresi olabilir (gönderim işi bu adrese
  sunucudan istek atar; rastgele adres kabul edilseydi sunucu başka adreslere istek atmaya yöneltilirdi). Aynı adres yeniden gelirse kayıt güncellenir.
  Adres, anahtar ve IP günlüğe yazılmaz.
- Gönderim: duyuru ilk kez yayınlanırken `sendNotification` işaretliyse Payload işi kuyruğa eklenir (`jobs/bildirim-gonder.ts`, `lib/bildirim/duyuru-gonder.ts`);
  iş abonelikleri kimliğe göre 100'lük gruplar hâlinde `web-push` ile gönderir. **Bir duyuru için yalnızca bir kez:** iş göndermeden önce `notificationSentAt`'i
  koşullu ve tek adımda yazarak (`UPDATE … WHERE notification_sent_at IS NULL`) sahiplenir; sahiplenemezse hiçbir şey göndermez. Bu yazım sürüm üretmez, ama Payload kaydı
  son taslaktan kurduğu için bekleyen bir taslağı kaydetmek veya yayınlamak işareti sıfırlardı (ikinci bildirim): `hooks/bildirim-isareti.ts` alan kancası işareti
  ana satırdan her kayıtta geri yazar. Yayından kaldırılıp yeniden yayınlanan duyuru da yeniden bildirim göndermez. `VAPID_*` eksikse iş uyarı yazar ve duyuruyu
  "gönderildi" işaretlemez (anahtarlar eklendikten sonra eski duyuru için otomatik yeniden deneme yoktur). İçerik abonenin dilinde (o dilde çeviri `tamam` değilse Türkçe): başlık = duyuru başlığı, gövde = özet,
  `url` = duyuru adresi. `TTL: 86400`. 404/410 dönen abonelik silinir; diğer hatalarda `failures` artar, 5'e ulaşınca silinir.
  İş, duyuruya `notificationSentAt` ve aboneliklere `failures` yazarken `context: { disableRevalidate: true, fromJob: true }` geçer
  (yeni bildirim veya sayfa yenilemesi tetiklenmez).
- iPhone ve iPad'de bildirim **iOS 16.4 ve üstünde ve site ana ekrana eklenmişse** çalışır; değilse arayüz "Bildirim için önce siteyi ana ekrana
  ekleyin." der.

## 6. Uygulama gibi kullanım (PWA)

- `app/manifest.ts` (`/manifest.webmanifest`, `force-dynamic`): ad "Niyazi Mısri Kültür Vakfı", kısa ad "NM Vakfı", `start_url: '/tr'` (`/` bir yönlendirmedir; yönlendirilmiş
  yanıt çevrim dışı sunulamaz, bu yüzden başlangıç adresi doğrudan Türkçe sayfadır), `display: 'standalone'`, `background_color` ve `theme_color` `#0E1714` (`lib/marka.ts`;
  `theme.css` → `--color-night` ile aynı, testle denetlenir), simgeler 192/512 (`any`) ve 512 (`maskable`).
- Simgeler `/simge/32.png`, `180.png`, `192.png`, `512.png`, `maskable-512.png?v=<sürüm>`: Görünüm ve düzen → uygulama simgesinden sharp ile üretilir (saydam görsel koyu zemine
  oturtulur); maskable'da içerik %80 güvenli alana küçülür, kenarlar yinelenir. Simge yok veya bozuksa paketteki `public/simgeler/uygulama-simgesi-512.png` (`?v=0`; bozuk özel simgede kısa önbellek).
  Sürüm (medyanın `updatedAt`'i) adreslere `?v=` olarak yazılır; sürüm eşleşirse `immutable`. Aynı adresler `<head>`'de favicon (32) ve `apple-touch-icon` (180) olarak da verilir
  (`[locale]/layout.tsx` → `generateMetadata`; simge değişince Görünüm ve düzen yayını sayfaları yeniler). `viewport.themeColor` aynı renktir.
- **Servis çalışanı önbelleği** (`src/sw.ts`): kesin önbellekte yalnızca `/~offline` ve amblemi (`globPatterns: []`; Serwist'in varsayılanı bütün `public/` görsellerini ve yönetim paneli
  dahil `.next/static`'i ~5,5 MB indirirdi). Çalışma anı: `/_next/static/**` önbellek önce (200 girdi, 30 gün); görseller ve yazı tipleri önbellek önce (60 görsel, 30 gün); sayfalar ağ önce
  (5 sn zaman aşımı, 50 sayfa, 30 gün) — yalnızca `200`, yönlendirilmemiş ve `Cache-Control`'de `private`/`no-store` olmayan yanıtlar yazılır (taslak önizleme, oturuma bağlı sayfa
  önbelleğe girmez; altın kural 4). `/admin`, `/api/` ve `/serwist/` hiçbir kurala girmez. `SerwistProvider` istemci içi gezinmede de sayfayı önbelleğe aldırır (`cacheOnNavigation`).
  Çevrim dışı sayfası kurulumda kendi CSS, betik ve yazı tipi dosyalarıyla birlikte alınır.
  **Payload başlıkları:** `withPayload` her yanıta `Accept-CH`, `Vary` ve `Critical-CH: Sec-CH-Prefers-Color-Scheme` ekler (yalnızca yönetim paneli teması için). `Critical-CH`, Chrome'a isteği
  ipucuyla yeniden göndertir; önbellekten sunulan yanıtta bu yeniden deneme çevrim dışında ağa gider ve CSS/betik yüklenemez. Servis çalışanı önbellekten verdiği yanıtlardan bu üç başlığı atar
  ve `ignoreVary` ile eşleştirir (Cloudflare önünde aynı başlıkların önbellek bölünmesine yol açıp açmadığına görev 21'de bakılır).
  **Görev 20'den beri bu üç başlık yalnızca `/admin` yollarında gider** (`next.config.ts` → `src/lib/payload-basliklari.ts`): site sayfalarında Chrome'un ipucuyla ikinci istek atması (Lighthouse `redirects`, ~0,6 sn) ve `Vary` ile önbellek bölünmesi ortadan kalktı. Servis çalışanındaki başlık atma mantığı zararsız olarak kalır.
- "Ana ekrana ekleyin" kutusu (alt bilgide telefonda ve alttan açılan menüde): `beforeinstallprompt` (sayfa yüklenirken de yakalanır) gelirse "Ekle" düğmesi yükleme penceresini açar (olay başına
  bir kez); iPhone/iPad'de (olay yok) "Ekle" yerine yönerge ("Paylaş düğmesine dokunup Ana Ekrana Ekle'yi seçin") yazılır; zaten yüklüyse (`display-mode: standalone`) veya `appinstalled`
  geldiyse kutu görünmez. `VISUAL_TEST=1` iken tarayıcı desteğine bakılmadan tasarımdaki hâliyle görünür.
- Çevrim dışı: `04-sayfalar/08-yasal-ve-hata-sayfalari.md`.

## 7. Takvim (.ics)

- `/api/takvim/tumu.ics` (tüm aktif dersler), `/api/takvim/medrese-<slug>.ics`, `/api/takvim/ders-<slug>.ics[?tarih=YYYY-MM-DD]`
  (tek oturum; tarih yoksa sıradaki oturum). `Content-Type: text/calendar; charset=utf-8`. İsteğe bağlı `?dil=<kod>` etkinlik metnini (okunan eser etiketi, panel bağlantısı) o dilde üretir; arayüz Türkçe dışındaki sayfalarda ekler. Eski kısa ad `308` ile güncel adrese yönlenir; `?tarih` yalnızca 2000–2100 arası gerçek tarihtir.
- RFC 5545: haftalık dersler `RRULE:FREQ=WEEKLY;BYDAY=MO…`, iptaller `EXDATE`, taşınan oturum ayrı `VEVENT`; aylık ders tek etkinlik; dönemlik
  program başlangıç gününde tüm gün etkinliği. Saatler UTC'ye çevrilerek yazılır (Türkiye UTC+3 sabit, yaz saati yok).
- Etkinlik: `SUMMARY` ders adı, `LOCATION` "Medrese adı · İlçe" (**adres yok, `GEO` özelliği yazılmaz**), `DESCRIPTION` okunan eser + panel bağlantısı, `URL`,
  kalıcı `UID` (`<ders-id>-<tarih>@<alan>`), süre öntanımlı 90 dk. Takvim adı `X-WR-CALNAME: Niyazi Mısri Kültür Vakfı · Ders Programı`.
- "Takvime abone ol": `webcal://<alan>/api/takvim/tumu.ics`; altında küçük "Bağlantıyı kopyala" metin bağlantısı (`https://` biçimi; Programlar ve ana sayfa bandında).

## 8. İlçe haritası

- `assets/geo/malatya-ilceler.json`: `{ w: 600, h: 525, districts: { <kod>: { name, d (SVG yolu), c: [x, y] etiket noktası } } }` —
  geoBoundaries ADM2 verisinden sadeleştirilmiştir. Harita servisi, kütüphane veya karo gerekmez; SVG olarak çizilir.
- Atıf her haritanın altında: "Harita verisi: geoBoundaries (CC BY 4.0)".
- Medresesi olan ilçede nokta (`.pr` halka + `.pc` merkez) etiket noktasının üstündedir; nokta **medrese konumunu değil ilçeyi** gösterir.

## 9. Tanıtım filmi

- Site ayarları → `promoVideo` (YouTube adresi). Oynatma düğmesine basılınca pencere açılır ve
  `https://www.youtube-nocookie.com/embed/<id>?autoplay=1&rel=0` yüklenir; öncesinde YouTube'a hiçbir istek gitmez.

## 10. Site içi arama

- `GET /api/ara?q=<metin>&dil=<kod>`: `q`, `searchText` ile aynı `lib/normalize.ts` fonksiyonundan geçer (≥ 2 karakter; "Kur'an",
  "kuran", "KURAN" aynı sonucu verir), duyurular (yayımlanmış), dersler (yayımlanmış ve aktif), medreseler (yayımlanmış), eserler (yayımlanmış) ve panelden kurulan
  sayfalar (yayımlanmış) içinde `searchText like` ile aranır; tür başına en fazla 5 sonuç `{ tur, baslik, alt, href }`. `no-store`, IP başına dakikada 30 istek.

## 11. Medya deposu (Cloudflare R2)

- `@payloadcms/storage-s3` → R2 S3 uç noktası (`https://<hesap-id>.r2.cloudflarestorage.com`), bölge `auto`, `forcePathStyle: true`.
- Herkese açık okuma özel alan adıyla (`R2_PUBLIC_URL`, ör. `https://medya.<alan>`); `next.config.ts` `images.remotePatterns` bu alanı içerir
  (bu yüzden `R2_PUBLIC_URL` derlemede de tanımlıdır). Site görselleri `next/image` ile aynı alandan sunulur.
- Geliştirmede R2 değişkenleri yoksa yerel disk kullanılır (`public/media`), yayında R2 zorunludur.
