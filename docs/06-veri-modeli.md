# 06 · Veri modeli (Payload)

Koleksiyon ve alan adları **İngilizce** (kod), panel etiketleri **Türkçe**dir. "Yerel" sütunu ✓ olan alanlar `localized: true`'dur
(tr, en, ar, ku, zza). Panel arayüzü Türkçedir. Seed verisi `seed/*.json` dosyalarında bu alan adlarıyla hazırdır. Panelin davranışı
(önizleme, korumalar, geri alma, Site durumu): `12-yonetim-paneli.md`.

## Ortak kurallar

- **Taslak ve sürüm:** bütün içerik koleksiyonları ve tekil kayıtlar sürümlü ve taslaklıdır (otomatik kayıt 2 sn, zamanlanmış yayın,
  taslakta doğrulama yok, kayıt başına 50 sürüm; ayar `src/payload/surumler.ts`, `12-yonetim-paneli.md` → "Taslak, sürüm ve otomatik kayıt").
  Taslaksız olanlar: `media`, `users` ve sistem koleksiyonları (`prayer-times`, `push-subscriptions`, `audit-logs`, `site-checks`, `system-status`).
- **Çöp kutusu:** içerik koleksiyonlarında (`ui-texts` dahil) ve `media`'da `trash: true` (silinen kayıt `deletedAt` ile saklanır; kalıcı
  silme yalnızca yönetici; çöpten geri yükleme bir güncellemedir ve yalnızca editör ve yöneticiye açıktır). Herkese açık sorgular çöp
  kutusundakileri zaten döndürmez. Kullanılan kaydı çöpe atma, kalıcı silme ve yayından kaldırma engellenir (`src/lib/iliskiler.ts`;
  `12-yonetim-paneli.md` → "Kullanılan kayıt korunur").
- **"Değişti" yayındaki sürüme göredir:** Payload kancalara `originalDoc` olarak son taslağı verir; koşullu engeller, `previousSlugs` ve günlük
  karşılaştırmayı kaydın yayındaki sürümüyle (`findByID({ draft: false })`) yapar (`12-yonetim-paneli.md` → "Taslak, sürüm ve otomatik kayıt").
- **`reviewStatus`** (gizli, salt okunur; içerik koleksiyonları ve tekil kayıtlar): `temiz | uyari | engel` — her kayıtta sunucu bütün dillerin
  denetim sonucunu yazar; liste süzgeci ve Site durumu kullanır.
- **Sınırlar:** metin alanlarının `maxLength`'i, dizi alanlarının `minRows`/`maxRows`'u ve görsel ölçüleri `src/lib/icerik-sinirlari.ts`'ten gelir
  (tablo `12-yonetim-paneli.md` → "Uzunluk sınırları", "Görsel kuralları"). Alan açıklamaları da oradan üretilir.
- `slug` alanları benzersizdir, yerelleştirilmez, Türkçe başlıktan otomatik üretilir (Türkçe karakter dönüştürmeli: ı→i, ş→s, ğ→g, ü→u,
  ö→o, ç→c) — yalnızca kayıt ilk kez yayınlanana kadar; sonra yalnızca elle değiştirilir. Panel etiketi "Kısa ad (adres)". Duyurular, Sayfalar,
  Medreseler ve Dersler ayrıca `previousSlugs` (gizli dizi, en fazla 10) taşır: yayınlanırken kısa ad yayındaki kısa addan farklıysa yayındaki ad
  buraya eklenir ve eski adresler yeni adrese yönlendirilir. Kısa ad, çöp kutusundaki kayıtların ve başka kayıtların `previousSlugs` değerleriyle
  de çakışamaz.
- `translationStatus` ("Çeviri durumu"): yerel seçim alanı, değerler `eksik | taslak | tamam`, öntanımlı `eksik`; Türkçe kayıt oluşturulunca
  Türkçe için `tamam` yapılır. Site haritası ve `hreflang` yalnızca `tamam` olan dilleri listeler. Liste görünümünde sütun olarak görünür.
- `searchText` ("arama metni", gizli, yerel): `beforeChange` kancasında başlık/ad/özet alanlarından Türkçe duyarsız normalleştirilmiş metin
  (`toLocaleLowerCase('tr')`, ı/i, ş/s, ğ/g, ü/u, ö/o, ç/c, â/a, î/i, û/u eşlenmiş; kesme işaretleri `'` `’` silinir — "Kur'an" → "kuran",
  "Lem'alar" → "lemalar"; noktalama boşluğa, art arda boşluk teke iner). Arama sorgusu da **aynı** `lib/normalize.ts` fonksiyonundan geçer.
  Site içi arama bu alanda `like` ile yapılır.
- Saatler `HH.MM` metni olarak girilir (doğrulama: `^([01]\d|2[0-3])\.[0-5]\d$`); tarihler `date` alanıdır ve `Europe/Istanbul`'a göre yorumlanır.
- Telefon/WhatsApp alanları `+90` ile başlayan E.164 biçimindedir (doğrulama: `^\+90\d{10}$`); boş bırakılabilir. Seed'de `[Telefon]` gibi yer
  tutucular bulunduğundan doğrulama yalnızca alan değiştirilirken çalışır ve yer tutucu değere izin verir (`^\[.*\]$`).
- Her koleksiyonda `afterChange` ve `afterDelete` kancaları etkilenen sayfaları beş dilde yeniler (tablo aşağıda) — **yalnızca yayındaki hâl
  değişince**: yayınlama (zamanlanmış dahil), yayından kaldırma, yayındaki kaydın çöpe atılması veya geri yüklenmesi, kalıcı silme. Taslak ve
  otomatik kayıtlar yenileme yapmaz. Adresleri `src/lib/etki.ts` hesaplar (panelin "Nerede görünür?" kutusu da aynı fonksiyonu kullanır),
  yenilemeyi `src/lib/yenile.ts` yapar. Yenileme yolu isteğin kaynağına göre **açıkça** seçilir (hata fırlatmasına güvenilmez):

  | Yazan | `context` / kaynak | Etkisi |
  |---|---|---|
  | Panelden kaydetme | `req.payloadAPI === 'REST'` | `revalidatePath` doğrudan çağrılır |
  | Seed betiği | `{ disableRevalidate: true, seed: true }` | Yenileme yok, bildirim kuyruğa girmez, engeller atlanır (sınır dışı değerler raporlanır) |
  | Bizim Payload işlerimiz (namaz vakti, bildirim gönderimi, site denetimi) | `{ disableRevalidate: true, fromJob: true }` | Yenileme yok, yeni bildirim tetiklenmez |
  | Diğer Local API yazmaları (Payload'ın zamanlanmış yayın görevi, panel uç noktalarımız) | `req.payloadAPI === 'local'`, bayraksız | `POST <INTERNAL_URL>/api/cron/yenile` (gövde `{ "yollar": [...] }`, Bearer `CRON_SECRET`); yenileme o istekte yapılır. Bildirim normal kuraldır (yayınlanan duyuru `sendNotification` işaretliyse gider) |

  Yenileme hatası kaydı engellemez; `try/catch` ile sarılır ve günlüğe yazılır.
- **Değişiklik günlüğü:** içerik koleksiyonlarının, tekil kayıtların ve `media`'nın kancaları `audit-logs`'a yazar (otomatik kayıt hariç;
  medyada yükleme, alt metin / odak noktası değişikliği, çöpe atma, geri yükleme, kalıcı silme ve acil kaldırma; ayrıntı
  `12-yonetim-paneli.md` → "Geri alma"). Seed ve işler yazmaz.
- `seedKey` ("seed anahtarı", gizli metin, dizinli): doğal anahtarı olmayan koleksiyonlarda (`contact-points`, `board-members`, `daily-quotes`,
  `calendar-notes`, `works`) seed betiğinin kaydı bulup güncellemesi için. Panelde gösterilmez; editör kayıtlarında boş kalır.
- **Yayımlanmamış kayıt asla siteye çıkmaz.** Local API erişim kurallarını atladığı için (`overrideAccess`) herkese açık her sorgu
  `src/lib/queries.ts` → `publishedWhere()` ile `_status = 'published'` koşulunu ekler (sayfalar, `/api/ara`, `/api/harita`, `/api/en-yakin`,
  site haritası, takvim). Tek istisna panelin **taslak kipidir**: giriş yapmış kullanıcı `/api/onizleme` üzerinden taslak kipini açınca sayfalar
  `draft: true` ile okur (`12-yonetim-paneli.md` → "Canlı önizleme"); API uç noktaları, site haritası ve takvim taslak kipini hiçbir zaman
  kullanmaz. Bütünleşik test: taslak duyuru/medrese/eser/sayfa hiçbir herkese açık çıktıda görünmez.

## Koleksiyonlar

### `users` · Kullanıcılar (auth)

| Alan | Tür | Not |
|---|---|---|
| `name` | text | Ad soyad |
| `role` | select `admin \| editor \| translator` | Etiketler: Yönetici, Editör, Çevirmen. Öntanımlı `editor` |
| `languages` | select hasMany `en \| ar \| ku \| zza` | Yalnızca çevirmende görünür; düzenleyebileceği diller |

`auth: { maxLoginAttempts: 5, lockTime: 600000 }`, `useAsTitle: 'name'`. Kullanıcıları yalnızca yönetici yönetir; herkes kendi kaydını görür.

### `media` · Medya (upload)

| Alan | Tür | Yerel | Not |
|---|---|---|---|
| `alt` | text | ✓ | Alt metin; `decorative` işaretli değilse zorunlu |
| `decorative` | checkbox | | "Süs görseli" — alt metin boş kalır (`alt=""`) |
| `credit` | text | | Fotoğraf sahibi (isteğe bağlı) |
| `rulesConfirmed` | checkbox, yüklemede zorunlu | | "Fotoğraf kurallarına uygun": hanım görünen fotoğraf yok; reşit olmayanların yüzü veli onayı olmadan tanınmıyor (`05-icerik-kurallari.md` §4) |
| `luminance` | group: `start`, `end` (number 0–1), gizli, salt okunur | | Yüklemede sharp ile hesaplanır: görselin sol ve sağ %55'lik bölgesinin ortalama bağıl parlaklığı (okunurluk tahmini) |
| `packageDefault` | checkbox, gizli, salt okunur | | Paketle gelen yer tutucu görsel (seed işaretler). Her zaman "kullanılıyor" sayılır (çöpe atılamaz, silinemez, dosyası değiştirilemez); ölçü engeli uygulanmaz ("Varsayılana dön" her zaman yayınlanabilsin); dosyası değişirse işaret kalkar; Site durumu düşük çözünürlük uyarısı verir |
| `focalX`, `focalY` | Payload'ın odak noktası alanları | | Paneldeki odak noktası seçicisi; öntanımlı orta. Sitede `object-position` olur (DTO'da tam sayıya yuvarlanır) |

`imageSizes`: `thumb` 400w, `card` 800w, `wide` 1600w (WebP) ve `og` 1200 × 630 (JPEG, ~%80 kalite; `og:image` için); biçim her boyutun kendi
`formatOptions`'ındadır (kök `formatOptions` YOKTUR: PNG özgünler `.webp`'ye çevrilip dosya adı değişirdi). Yükleme sırasında EXIF ve GPS silinir (özgün dosya
dahil): özgün dosya biçimi ve adı korunarak sharp ile yeniden kodlanır (`beforeOperation`; Payload özgün dosyayı yalnızca biçim/boyut seçeneği varken işler).
SVG işlenmez ve boyutu üretilmez (DTO özgün adrese düşer). Seed'in yüklediği dosyanın özgün adı gizli `seedKey` alanında tutulur (disk çakışmasında dosya
adına sayı eklenebilir). **Kullanılan bir görselin dosyası değiştirilemez** (yeni görsel yüklenip kullanan
kayıtta seçilir; böylece değişiklik o kaydın taslak ve önizleme akışından geçer). Acil kaldırma: `12-yonetim-paneli.md` → "Görsel kuralları".
`mimeTypes`: `image/jpeg`, `image/png`, `image/webp`, `image/svg+xml` (SVG yalnızca Görünüm ve düzen → logo alanında seçilebilir; Payload SVG'deki
betiği, `foreignObject`'i ve `javascript:` adreslerini reddeder). Kök ayarda `upload.limits.fileSize: 10_000_000` (10 MB). `trash: true`.
Görselin ölçü uygunluğu onu seçen alanda denetlenir (`12-yonetim-paneli.md` → "Görsel kuralları").
Dosyalar R2'de; `storage-s3` eklentisi `disablePayloadAccessControl: true` ve herkese açık medya alanı (`R2_PUBLIC_URL`) ile sunar.

### `announcements` · Duyurular

| Alan | Tür | Yerel | Not |
|---|---|---|---|
| `title` | text, zorunlu | ✓ | |
| `slug` | text, benzersiz | | + `previousSlugs` |
| `category` | select `duyuru \| kayit \| etkinlik \| haber \| faaliyet`, zorunlu | | Etiketler: Duyuru, Kayıt, Etkinlik, Haber, Faaliyet |
| `publishedAt` | date (gün) | | Yayınlanınca boşsa bugün |
| `coverImage` | upload → media | | Yoksa metin kartı |
| `excerpt` | textarea (≤ 220) | ✓ | Kart ve bildirim metni |
| `content` | richText (Lexical: başlık h2–h3, liste, kalın, bağlantı) | ✓ | |
| `pinned` | checkbox | | Sabitle |
| `summary` | group: `deadline` (date+saat), `term` (text ✓), `place` (text ✓), `phone` (text) | | Özet bilgi kutusu |
| `program` | relationship → registration-programs | | Kayıt duyurusunda WhatsApp düğmesi için |
| `madrasa` | relationship → madrasas | | İsteğe bağlı |
| `gallery` | upload hasMany → media | | Metin altında küçük galeri |
| `sendNotification` | checkbox | | "Yayınlanınca bildirim gönder" |
| `notificationSentAt` | date, salt okunur | | Gönderim bir kez: iş göndermeden önce koşullu yazarak sahiplenir; alan kancası (`hooks/bildirim-isareti.ts`) işareti her kayıtta ana satırdan geri yazar, bekleyen taslak veya yeniden yayın sıfırlamaz (`08-entegrasyonlar.md` → "Bildirim") |
| `translationStatus`, `searchText`, `meta` (plugin-seo) | | ✓ | |

Panel: `useAsTitle: 'title'`, varsayılan sütunlar başlık · kategori · yayın tarihi · durum · sabit; düzenleme ekranında
"WhatsApp metnini kopyala" düğmesi (özel admin bileşeni).

### `lessons` · Dersler

| Alan | Tür | Yerel | Not |
|---|---|---|---|
| `title` | text, zorunlu | ✓ | |
| `slug` | text, benzersiz | | `?ders=` için; + `previousSlugs` |
| `type` | select `umumi \| mahalle \| genclik \| kuran` | | Umumi ders, Mahalle / cemaat, Gençlik / öğrenci, Kur'an-ı Kerim |
| `period` | select `haftalik \| aylik \| donemlik` | | Haftalık, Aylık, Dönemlik |
| `day` | select `pzt…paz` | | `period = haftalik` iken zorunlu |
| `time` | text `HH.MM` | | Haftalık ve aylıkta zorunlu |
| `date` | date | | `period = aylik` iken zorunlu |
| `startDate`, `endDate` | date | | Dönemlik; başlangıç zorunlu |
| `timeText` | text | ✓ | Dönemlik: "Hafta sonları", "Yarıyıl tatili" |
| `durationText` | text | ✓ | Dönemlik: "12 hafta", "Mart–Haziran" |
| `madrasa` | relationship → madrasas | | Dönemlikte isteğe bağlı |
| `placeText` | text | ✓ | Medrese yoksa veya üstüne yazmak için: "Merkez ve ilçe medreseleri" |
| `book` | text | ✓ | Okunan eser: "Sözler · Yirmi Üçüncü Söz" |
| `teacher` | text | | Dersi veren (boşsa satır gizli) |
| `exceptions` | array: `date` (date), `status` (`cancelled \| moved`), `newDate`, `newTime`, `note` (text ✓) | | İptal / taşıma; not örn. "29 Ekim yerine" |
| `image` | upload → media | | Yoksa medresenin ilk fotoğrafı |
| `featuredEvent` | checkbox | | "Yaklaşan etkinliklerde göster" (Duyurular yan sütunu) |
| `active` | checkbox, öntanımlı ✓ | | Pasif ders hiçbir yerde görünmez |
| `translationStatus`, `searchText` | | ✓ | |

### `calendar-notes` · Takvim notları

| Alan | Tür | Yerel | Not |
|---|---|---|---|
| `date` | date, zorunlu | | |
| `title` | text, zorunlu | ✓ | "Cumhuriyet Bayramı" |
| `description` | text | ✓ | "Mahalle dersleri cuma gününe alındı" |

### `madrasas` · Medreseler

| Alan | Tür | Yerel | Not |
|---|---|---|---|
| `name` | text, zorunlu | ✓ | Çevirisi yoksa Türkçe ad |
| `slug` | text, benzersiz | | `?medrese=` ve `/api/harita/<slug>`; + `previousSlugs` |
| `district` | select (13 ilçe kodu) | | `07-cok-dillilik-ve-rtl.md` → ilçe kodları |
| `neighborhood` | text | | Mahalle adı ("Mah." eki arayüzden gelir) |
| `location` | group: `lat` (number, −90…90, 6 ondalık), `lng` (number, −180…180) | | **Gizli alan**: grup düzeyinde `read`/`update` yalnızca yönetici ve editör; public DTO'ya girmez. `point` alanı **kullanılmaz** (Payload'ın Postgres adaptörü bunun için PostGIS ister); mesafe hesabı uygulamada yapılır |
| `photos` | upload hasMany → media, en az 1 | | İlki kart ve panel kapağı |
| `about` | textarea | ✓ | Panel tanıtımı |
| `cardTag` | text | ✓ | Kart etiketi: "Umumi ders · Kur'an-ı Kerim" |
| `cardTime` | text | ✓ | Kart zamanı: "Salı 20.00", "Ayda bir pazar" |
| `services` | array: `name` (text ✓), `time` (text ✓) | | Boşsa derslerden türetilir |
| `contactName` | text | | Sorumlu |
| `contactConsent` | checkbox | | Sorumlunun adı ve numarasının sitede yayınlanmasına onay (**yalnızca yönetici değiştirir**). İşaretsizse DTO bu üç alanı boş döner; sitedeki medrese panelinde sorumlu satırı ve Ara/WhatsApp düğmeleri gizlenir (genel hatta düşmez, `04-sayfalar/05-medreseler.md`) |
| `phone`, `whatsapp` | text | | |
| `visitingHours` | text | ✓ | "[Ziyaret saatleri]" |
| `order` | number | | Liste sırası |
| `translationStatus`, `searchText`, `meta` | | ✓ | |

Koleksiyon ayarı: `defaultPopulate: { slug: true, name: true, district: true, neighborhood: true }` — ders, duyuru veya Site ayarları bir medreseyi
ilişkiden doldurduğunda yalnızca bu alanlar gelir; `location` hiçbir doldurmada yer almaz (ikinci güvenlik katmanı).

### `registration-programs` · Kayıt programları

| Alan | Tür | Yerel | Not |
|---|---|---|---|
| `key` | select `kuran \| universite \| lise`, benzersiz | | Adres parametresi |
| `tabLabel` | text | ✓ | Sekme: "Kur'an-ı Kerim" |
| `title`, `subtitle` | text | ✓ | |
| `status` | select `open \| closed` | | |
| `statusText` | text | ✓ | "Kayıtlar açık", "Başvurular açık", "Veli onayıyla" |
| `statusTone` | select `green \| warm` | | Rozet rengi |
| `deadline` | date + saat | | Geri sayım ve "Son başvuru" metni buradan biçimlenir |
| `stamp` | text | ✓ | Görsel üstündeki damga: "Müftülük iş birliğiyle" (boşsa gizli) |
| `image` | upload → media | | Kart görseli |
| `showHousingItem` | checkbox | | "Varsa barınma ihtiyacınız" maddesi (Üniversite) |
| `showParentItem` | checkbox | | "Veli bilgisi…" maddesi (Lise) |
| `registrationNote` | textarea | ✓ | Kart altı ve yan kutu notu |
| `defaultContact` | relationship → contact-points | | Ana sayfa kayıt kartı düğmeleri |
| `order` | number | | Sekme sırası |

### `contact-points` · İletişim noktaları

| Alan | Tür | Yerel | Not |
|---|---|---|---|
| `role` | text, zorunlu | ✓ | "Kur'an-ı Kerim kayıt sorumlusu" |
| `personName` | text | | |
| `publishConsent` | checkbox | | Yayın onayı (**yalnızca yönetici değiştirir**). İşaretsizse ad ve kişisel numara gösterilmez; genel hat kullanılır |
| `programs` | relationship hasMany → registration-programs | | |
| `regions` | select hasMany `merkez \| darende \| akcadag \| dogansehir \| hekimhan \| diger` | | Bölge etiketleri arayüz dilinden |
| `areaText` | text | ✓ | "Battalgazi ve Yeşilyurt" |
| `phone`, `whatsapp` | text | | |
| `hours` | text | ✓ | "[Görüşme saatleri]" |
| `messageTemplate` | textarea | ✓ | `{program}` ve `{bolge}` yer tutuculu; boşsa öntanımlı mesaj |
| `order` | number | | |

### `works` · Eser tanıtımları

| Alan | Tür | Yerel | Not |
|---|---|---|---|
| `name` | text, zorunlu | ✓ | |
| `kind` | select `eser \| baslangic` | | Eserler bölümü / Nereden başlamalı? |
| `placeInCollection` | text | ✓ | "Sözler · Onuncu Söz" |
| `description` | textarea | ✓ | Tek cümle (eser) veya kısa paragraf (başlangıç) |
| `audience` | text | ✓ | Başlangıç: "İlk adım için", "Gençler için" |
| `audienceIcon` | select (simge listesi) | | Başlangıç: kitle çipinin simgesi; boşsa sıraya göre kandil · kep · yıldız · kişi · kişiler |
| `coverColor` | select `c1…c9` | | `reference.css` `.c1`–`.c9` degradeleri |
| `highlight` | checkbox | | Başlangıçta büyük kart |
| `showOnHome` | checkbox | | Ana sayfadaki 5 cilt |
| `order` | number | | |
| `translationStatus`, `searchText` | | ✓ | |

### `daily-quotes` · Günün sözleri

| Alan | Tür | Yerel | Not |
|---|---|---|---|
| `kind` | select `ayet \| hadis \| vecize` | | |
| `arabicText` | textarea | | Ayet ve hadiste zorunlu; her dilde aynı |
| `text` | textarea, zorunlu | ✓ | Meal veya vecize |
| `source` | text | ✓ | "Tâhâ Sûresi, 114. âyet", "Niyâzî-i Mısrî" |
| `translationSource` | text | | Meal kaynağı |
| `date` | date | | Gösterileceği gün (boşsa havuzdan) |
| `showInHero` | checkbox | | Ana gösterimdeki "Günün vecizesi" kartı adayı |

Seçim kuralı: tür başına `date = bugün` olan kayıt; yoksa o türün en son eklenen kaydı.

### `board-members` · Yönetim kurulu

`name` (text), `role` (text ✓), `photo` (upload, isteğe bağlı), `order` (number), `seedKey`.

### `pages` · Sayfalar

Panelden kurulan yeni sayfalar (`/[dil]/<kısa-ad>`); davranış ve blok sınırları `12-yonetim-paneli.md` → "Yeni sayfalar ve bloklar".

| Alan | Tür | Yerel | Not |
|---|---|---|---|
| `title` | text, zorunlu | ✓ | Sayfa adı (`<title>`, yol gösterici, otomatik alt bilgi yazısı) |
| `slug` | text, benzersiz | | Ayrılmış adlar kullanılamaz; + `previousSlugs` |
| `layout` | blocks, 1–20 | | İlk blok `pageHero` olmalı |
| `translationStatus`, `searchText` (başlık + `pageHero` başlığı ve girişi), `meta` | | ✓ | |

| Blok (`blockType`) | Alanlar (✓ = yerel) |
|---|---|
| `pageHero` | `eyebrow` ✓, `title` ✓ (zorunlu), `lead` ✓, `background` (`photo \| pattern`), `image` (upload; `photo` iken zorunlu), `buttons` (dizi 0–2: `label` ✓, `href`) |
| `richText` | `content` (richText ✓: h2, h3, paragraf, kalın, italik, bağlantı, liste) |
| `imageText` | `title` ✓, `content` (richText ✓), `image` (upload, zorunlu), `imageSide` (`start \| end`) |
| `cards` | `title` ✓, `lead` ✓, `items` (dizi 2–6: `image`, `title` ✓, `text` ✓, `href`) |
| `steps` | `title` ✓, `items` (dizi 2–5: `title` ✓, `text` ✓) |
| `faq` | `title` ✓, `items` (dizi 1–15: `question` ✓, `answer` ✓) |
| `callToAction` | `title` ✓, `text` ✓, `action` (`whatsapp \| phone \| link`), `buttonLabel` ✓, `href` (`link` iken) |
| `quote` | `text` ✓, `source` ✓ |
| `contactBox` | `title` ✓ (içerik Site ayarları'ndan) |
| `lessonList` | `title` ✓, `type` (boş = tümü), `period` (boş = tümü), `limit` (3–9) |
| `announcementList` | `title` ✓, `category` (boş = tümü), `limit` (3–8) |

`href` alanları iç adrestir (dil öneki olmadan; `src/lib/adresler.ts`). Seed'deki `ornek-yaz-okulu` taslaktır (`seed/sayfalar.json`).

### `ui-texts` · Arayüz metinleri

Dil dosyalarındaki (`src/messages/*.json`) öntanımlı metinlerin panelden değiştirilen hâlleri; yalnızca yönetici. Davranış:
`12-yonetim-paneli.md` → "Arayüz metinleri".

| Alan | Tür | Yerel | Not |
|---|---|---|---|
| `key` | text, benzersiz, zorunlu | | `tr.json`'daki anahtar (`home.hero.lead`); oluşturulduktan sonra salt okunur |
| `value` | textarea | ✓ | Yeni metin; bir dilde boşsa o dilin öntanımlısı kullanılır |
| `note` | text | | "Neden değiştirildi?" |
| `defaultAtSave` | text, gizli | ✓ | Kaydedildiği andaki öntanımlı metin ("öntanımlı değişti" kontrolü) |

Okurken dil yedeği **kapalıdır** (`fallbackLocale: false`): İngilizce değişiklik yoksa İngilizce öntanımlı metin kullanılır, Türkçe değişiklik
değil (birleştirme sırası `12-yonetim-paneli.md`'de). `trash: true`; anahtar benzersizliği çöpteki kayıtları da kapsar (aynı anahtar yeniden
değiştirilmek istenince çöpteki kayıt geri yüklenir). Yayında bütün dillerin değeri doğrulanır.

### Sistem koleksiyonları (panelde salt okunur veya gizli)

| Koleksiyon | Alanlar | Not |
|---|---|---|
| `prayer-times` · Namaz vakitleri | `place` (12 yer kodu), `date` (`YYYY-MM-DD` metin), `imsak`, `gunes`, `ogle`, `ikindi`, `aksam`, `yatsi` (`HH:MM`), `source` (`diyanet \| aladhan`) | `place + date` benzersiz dizin. Yalnızca işler yazar. |
| `push-subscriptions` · Bildirim abonelikleri | `endpoint` (benzersiz), `keys` (json), `locale`, `failures` (number), `lastSuccessAt` | Yalnızca yönetici sayıyı görür; ziyaretçi uç noktası yazar/siler. |
| `audit-logs` · Değişiklik günlüğü | `action` (`create \| update \| publish \| unpublish \| schedule \| restoreVersion \| trash \| restore \| delete \| emergencyRemove`; Türkçe etiketli), `entity` (koleksiyon veya tekil kayıt), `docId`, `docTitle` (o anki başlık), `locale`, `changedFields` (json: alan adları), `entityType` (`collection \| global`), `user` (→ users; isteğe bağlı: kullanıcısız betik/iş satırlarında boş), `userName`, `versionId` | Yalnızca kancalar yazar; değer kopyalanmaz. Yönetici ve editör okur; kimse değiştiremez. 365 günden eskileri gece denetimi siler. |
| `site-checks` · Denetim sonuçları | `startedAt`, `finishedAt`, `result` (`clean \| warning \| error`; `clean` = hata yok, `warning` = tarama eksik kaldı), `findings` (dizi: `check`, `level` (`error \| warning \| info`), `message`, `url`, `fix`, `adminUrl`), `stats` (json) | Yalnızca `siteDenetimi` işi yazar; son 60 çalışma tutulur. |

## Tekil kayıtlar (globals)

### `site-settings` · Site ayarları

| Grup / alan | Tür | Yerel |
|---|---|---|
| `contact`: `phone`, `whatsapp`, `email` | text | |
| `headquarters` → madrasas (vakıf merkezi olan medrese; ilçe, mahalle ve "Haritada aç" bundan) | relationship | |
| `visitingHours`: array `label` + `hours` (Hafta içi / Cumartesi / Pazar) | text | ✓ |
| `social`: `youtube`, `instagram`, `x`, `facebook` | text (URL) | |
| `whatsappChannel` | text (URL) | |
| `topStrip`: `active`, `text`, `linkText`, `link` (iç adres, ör. `/kayit-ve-iletisim?program=kuran#kayit`), `endDate` | | `text`, `linkText` ✓ |
| `promoVideo` | text (YouTube adresi) | |
| `educationTerm` | text ("2026–2027") | |
| `faq`: array `question`, `answer` | text / textarea | ✓ |
| `meta`: `description` (varsayılan sayfa açıklaması; paylaşım görseli Görünüm ve düzen → `shareImage`) | text | ✓ |

Site ayarları'nı editör de yayınladığı için yalnızca yöneticinin yazdığı bölümler burada **değildir**: görseller **Görünüm ve düzen**'de
(`appearance`), diller ve yasal metinler **Diller ve yasal metinler**'dedir (`admin-settings`). Taslak durumu belge düzeyinde olduğundan, aynı
kayıtta dursalardı editör yöneticinin yarım taslağını da yayınlayabilirdi.

### `admin-settings` · Diller ve yasal metinler (yalnızca yönetici)

| Grup / alan | Tür | Yerel |
|---|---|---|
| `languages`: `en`, `ar`, `ku`, `zza` yayında mı (checkbox, öntanımlı ✓) | | |
| `legal`: `kvkk`, `cookies`, `imprint` (richText), `updatedAt` (date) | | metinler ✓ |
| `translationStatus` | | ✓ |

Taslaklıdır; canlı önizleme `/kvkk`'dan açılır. Seed: `seed/diller-ve-yasal.json`. Diller değişince bütün sayfalar yenilenir.

### `appearance` · Görünüm ve düzen (yalnızca yönetici)

Davranış: `12-yonetim-paneli.md` → "Görünüm ve düzen". Paneldeki sekmeler: Marka · Tema · Ana gösterim · Sayfa görselleri · Ana sayfa bölümleri ·
Alt bilgi. Seed: `seed/gorunum.json` (= `src/lib/varsayilanlar.ts`).

| Grup / alan | Tür | Yerel | Not |
|---|---|---|---|
| `logo` | upload (SVG veya PNG), zorunlu | | Üst çubuk, telefon menüsü, alt bilgi, `Organization` verisi |
| `showBrandText` | checkbox, öntanımlı ✓ | | Logonun yanındaki marka yazısı (metni arayüz metnidir: `brand.line1`, `brand.line2`) |
| `appIcon` | upload (kare PNG ≥ 512) | | `/simge/<ad>` simgeleri (`32.png`, `180.png`, `192.png`, `512.png`, `maskable-512.png`) bundan üretilir; boşsa paket simgeleri |
| `shareImage` | upload (1200 × 630) | | Kendi SEO görseli olmayan sayfaların `og:image`'ı |
| `theme` | select `zumrut \| lacivert \| komur`, öntanımlı `zumrut` | | `design/temalar.css` |
| `heroTone` | select `gunbatimi \| mavisaat`, öntanımlı `gunbatimi` | | Söz kartının camı |
| `hero` | group: `image` (upload, zorunlu), `position` (`tasarim \| odak`), `overlay` (number 40–80, adım 5, öntanımlı 60) | | |
| `pageImages` | group: `aboutHero`, `programsHero`, `madrasasHero`, `registrationHero`, `risaleImage`, `homeLessonsImage`, `filmImage`, `bandImage`, `registrationCtaImage` — her biri `image` (upload, zorunlu) + `position` (`tasarim \| odak`) | | Görsel değişince konum `odak` olur |
| `homeSections` | array, 7 satır: `section` (select `risale \| kayit \| dersler \| hizmetler \| medreseler \| akis \| vecize`, salt okunur), `visible` (checkbox) | | Normalleştirme ve kurallar `12-yonetim-paneli.md` |
| `footerLinks` | group: `about`, `programs` — her biri dizi 1–6: `label` (text, isteğe bağlı), `href` (iç adres, zorunlu) | `label` ✓ | Boş yazı adresten otomatik gelir (o dilin arayüz metninden). Okurken dil yedeği kapalı (`fallbackLocale: false`): Türkçe yazı Arapça sayfaya düşmez |
| `translationStatus` | | ✓ | |

### `system-status` · Sistem durumu (gizli)

`firstSeenAt` (date; uygulama ilk açılışta yoksa yazar — yeni kurulumda "iş gecikti" bulgusu ve sağlık yanıtı buna göre) ve `jobs` grubu:
`nightlyRefresh`, `prayerTimes`, `notifications`, `siteCheck` — her biri `lastRunAt`, `lastSuccessAt` (date), `ok` (checkbox), `message` (text). Yalnızca uç noktalar ve işler yazar (`context: { disableRevalidate: true, fromJob: true }`); Site durumu ekranı okur.

### `about-page` · Vakfımız sayfası (taslaklı)

`history` (richText ✓) · `milestones` (array: `yearLabel` text ✓ — "[YIL]", "BUGÜN"; `text` ✓) · `principles` (array: `icon` select — simge setinden
`book | lamp | mosque | users | star | mushaf | sun | shield | grad | user | cal | pin | globe`; liste `src/lib/simgeler.ts`, `title` ✓, `text` ✓) · `services` (array: `title` ✓, `shortTitle` ✓ (ana sayfa kartı; boşsa `title`), `description` ✓, `shortDescription` ✓,
`image` upload, `linkLabel` ✓, `href` text — dil öneki otomatik eklenir, `showOnHome` checkbox) · `meta` ✓ · `translationStatus`.

### `risale-page` · Risale-i Nur sayfası (taslaklı)

`heroLead` ✓ · `whatIs` (richText ✓) · `facts` (array: `icon` (isteğe bağlı; boşsa sıraya göre kişi · takvim · kitap · kandil), `label` ✓, `value` ✓) · `topicsLead` ✓ · `topics` (array: `icon` (aynı liste), `title` ✓, `text` ✓) ·
`bio` (richText ✓) · `lifeEvents` (array: `year` text, `text` ✓) · `historyLead` ✓ · `history` (array: `years` text, `place` ✓, `icon` (isteğe bağlı; boşsa konum), `title` ✓,
`text` ✓) · `sourcesNote` ✓ · `startersTip` ✓ · `joinSteps` (array: `title` ✓, `text` ✓) · `meta` ✓ · `translationStatus`.

Bölüm başlıkları ve eyebrow'lar arayüz metnidir (`messages`), tekil kayıtta değil.

## Erişim

| | Yönetici | Editör | Çevirmen | Ziyaretçi (REST) |
|---|---|---|---|---|
| announcements, lessons, calendar-notes, madrasas, registration-programs, contact-points, works, daily-quotes, board-members, pages | tam | oluşturur, günceller, yayınlar, zamanlar, çöpe atar ve geri yükler; **kalıcı silemez** | kendi dilindeki yerel alanlarda taslak; yayınlayamaz | yok |
| media | tam | oluşturur, günceller, çöpe atar ve geri yükler (kullanılan görselin dosyası değiştirilemez) | kendi dilindeki alt metni günceller (medya taslaksızdır: hemen geçerli olur, günlüğe yazılır) | **okur** (dosya ve alt metin; görseller zaten herkese açık) |
| site-settings, about-page, risale-page | tam | günceller ve yayınlar | kendi dilindeki yerel alanlar, taslak | yok |
| admin-settings, appearance | tam | okur | — | yok |
| ui-texts | tam | — | — | yok |
| users | tam | kendi kaydı | kendi kaydı | yok |
| audit-logs, site-checks, system-status | okur | okur | — | yok |
| prayer-times | okur | okur | — | yok |
| push-subscriptions | sayı | — | — | yalnızca `/api/bildirim` üzerinden ekle/sil |

- **Alan düzeyi:** `madrasas.contactConsent` ve `contact-points.publishConsent` alanlarını yalnızca yönetici günceller; `madrasas.location`
  grubunu yönetici ve editör okur ve günceller.
- **Yayın ve silme:** yayın, gelen veride `_status: 'published'` olan güncellemedir; `access.update` bunu çevirmene kapatır (Payload "Yayınla"
  düğmesini göstermez), `beforeChange` ayrıca reddeder. `access.delete` içinde `data?.deletedAt` doluysa istek çöpe atmadır (editöre açık),
  `data` yoksa kalıcı silmedir (yalnızca yönetici). Çöpten geri yükleme `access.update`'e gider (`data.deletedAt === null`); yalnızca editör ve
  yönetici. Sürüm geri yükleme: `beforeOperation('restoreVersion')` yayımlanmış sürümün taslaksız geri yüklenmesini ve çevirmenin geri yüklemesini
  reddeder; özel `POST …/versions/:id` uç noktaları taslak sürümü ve tekil kaydı ana satırı ezmeden taslak olarak geri yükler (`12-yonetim-paneli.md` → "Geri alma").
- **Çevirmen kuralı:** `update` erişimi `req.locale` kullanıcının `languages` listesindeyse verilir; yerelleştirilmemiş alanlarda alan düzeyi
  `update` erişimi çevirmene kapalıdır. Bütün içerik taslaklı olduğundan çevirmenin değişikliği yayına ancak editör veya yönetici yayınlayınca
  girer (yayın onayı penceresi diğer dillerdeki taslak değişiklikleri gösterir). Tek istisna medya alt metnidir: medya taslaksız olduğundan
  hemen geçerli olur ve günlüğe yazılır.
- Site sayfaları veriyi Local API ile sunucuda okur; ziyaretçiye açık Payload REST/GraphQL okuması yoktur (GraphQL kapalı).

## Herkese açık veri dönüştürücüleri (`lib/public-dto.ts`)

Sayfalara ve istemci bileşenlerine yalnızca bu fonksiyonların çıktısı gider. Dönüştürücüler **izin listesiyle** çalışır (yalnızca sayılan alanları
kopyalar; `...doc` yayma yasak).

- `toPublicMadrasa(doc, locale)` → `{ slug, previousSlugs, name, district, districtName, neighborhood, photos[{url, alt, width, height,
  focalX, focalY}], about, cardTag, cardTime, services[], contactName, phone, whatsapp, visitingHours, hasLocation }` — **`location` yoktur**,
  yalnızca `hasLocation: boolean`; `contactConsent` işaretsizse `contactName`, `phone`, `whatsapp` boş.
- `toPublicLesson` (medrese yerine `{ slug, name, district, districtName }`; `previousSlugs` var), `toPublicAnnouncement` (medrese yine özet),
  `toPublicProgram`, `toPublicContact` (yayın onayı yoksa `personName`, `phone`, `whatsapp` boş), `toPublicWork`, `toPublicQuote`, `toPublicPage`
  (bloklar; liste blokları kendi DTO'larıyla doldurulur).
- Görsel nesneleri her yerde `{ url, alt, width, height, focalX, focalY }` biçimindedir; Görünüm ve düzen yuvalarında ayrıca `position`.
- `toPublicSettings(settings, locale)` → iletişim, sosyal, kanal, üst şerit, SSS ve
  `headquarters: { slug, district, districtName, neighborhood, hasLocation }` — vakıf merkezi medresesinin konumu **gelmez**.
- `toPublicLanguages(adminSettings)` → yayındaki diller (`liveLocaleOrRedirect` ve dil seçici); yasal sayfalar `legal` metnini kendi sorgusuyla okur.
- `toPublicAppearance(appearance, locale)` → tema, ton, logo, `showBrandText`, simge sürümü, paylaşım görseli, ana gösterim, sayfa görselleri,
  `homeSections` (normalleştirilmiş), `footerLinks` (yazısı çözümlenmiş). zod ile doğrulanır; eksik veya bozuk alan `src/lib/varsayilanlar.ts`'teki
  değere düşer (site çökmez, hata günlüğe yazılır). Diğer dönüştürücüler de zod şemasıyla çalışır.
- Herkese açık sorgular `depth: 0` (veya en fazla 1) ve açık `select` ile yapılır; `depth: 1` gerekiyorsa Payload'ın `populate` seçeneğiyle
  ilişkili koleksiyonların yalnızca gereken alanları alınır (ör. `populate: { media: { url: true, alt: true, width: true, height: true,
  sizes: true, focalX: true, focalY: true } }`); ilişkili medrese ayrıca seçilip `toPublicMadrasa` ile özetlenir. Local API alan erişim kurallarını uygulamadığı için
  koruma bu kurallar + medresenin `defaultPopulate` ayarı + DTO testidir.
- Birim testi: tüm DTO çıktıları derinlemesine taranır; `location`, `lat`, `lng`, `coordinates` anahtarı ve `seed/medreseler.json`'daki
  koordinat değerleri hiçbir yerde bulunmaz.

## Yenileme tablosu (`afterChange` / `afterDelete`)

Uygulaması `src/lib/etki.ts`'tir; panelin "Nerede görünür?" kutusu aynı listeyi gösterir. Birim testi tablo ile fonksiyonun eşleştiğini denetler.
Liste blokları (`lessonList`, `announcementList`) taşıyan Sayfalar kayıtları da ders ve duyuru değişikliklerinde yenilenir.

| Değişen | Yenilenen adresler (beş dil) |
|---|---|
| announcements | `/`, `/duyurular`, `/duyurular/<slug>` (eski slug da), yayındaki bütün duyuruların ayrıntı adresleri ("Diğer duyurular" bölümü başka duyuru değişince bayatlar), duyuru listesi bloğu olan sayfalar |
| lessons, calendar-notes | `/`, `/programlar`, `/medreseler`, `/duyurular`, ders listesi bloğu olan sayfalar |
| madrasas | `/`, `/medreseler`, `/programlar`, `/duyurular` ("Yaklaşan etkinlikler" medrese adını taşır), `/kayit-ve-iletisim` (vakıf merkezinin konum kutusu), ders listesi bloğu olan sayfalar (ders kartı medrese adını ve fotoğrafını gösterir) |
| registration-programs, contact-points | `/`, `/kayit-ve-iletisim`, `/duyurular/<ilgili>` |
| works | `/`, `/risale-i-nur` |
| daily-quotes | `/` |
| board-members, about-page | `/vakfimiz` (about-page hizmetleri için `/` de) |
| risale-page | `/risale-i-nur` |
| pages | `/<slug>` (eski slug da); sayfa alt bilgide bağlıysa (güncel veya eski kısa adıyla) ve başlığı ya da kısa adı değiştiyse ya da sitede görünmez olduysa (yayından kalktı, çöpe gitti) tüm sayfalar |
| site-settings, admin-settings, appearance, ui-texts | tüm sayfalar (`revalidatePath('/', 'layout')`) |
| media | tüm sayfalar (alt metin veya odak noktası değişince; seyrek olur — kullanılan görselin dosyası değiştirilemez) · Acil kaldır: tüm sayfalar |
| users, audit-logs, site-checks, system-status, prayer-times, push-subscriptions | yok |

Saate bağlı içerik (bu hafta, sıradaki dersler, kayıt durumu, yaklaşan etkinlikler) için ayrıca: ilgili sayfalarda `revalidate = 3600` ve
her gece 00.01'de `/api/cron/yenile` (Coolify zamanlanmış görevi, `Authorization: Bearer $CRON_SECRET`) **tüm sayfaları** yeniler
(`revalidatePath('/', 'layout')`; site küçük olduğundan tek çağrı yeterli).
