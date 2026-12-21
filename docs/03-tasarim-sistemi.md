# 03 · Tasarım sistemi

Bu belge tasarımı koda çevirirken kullanılacak sözlüktür. **Sayısal değerlerin kaynağı `design/reference.css`'tir**;
burada her bileşenin reference.css'teki sınıf adı verilir. Bir ölçüden emin değilseniz o sınıfı reference.css'te arayın
ve ekranı `design/goruntuler` ile karşılaştırın. Belirteçler: `design/tokens.json`, Tailwind karşılığı: `design/tailwind-theme.css`.

## Temel ilkeler

- **Birebir uygulama.** Renk, boşluk, köşe, gölge, yazı ölçüsü ve bölüm sırası tasarımdaki gibidir. "Daha iyi olur" diye
  değiştirilmez; yeni süs, yeni bölüm, yeni renk eklenmez.
- **İki genişlik referanstır:** 1440 px (masaüstü) ve 390 px (telefon). Ara genişliklerde düzen kırılımlara göre akar,
  yatay kaydırma çubuğu oluşmaz (yalnızca bilinçli yatay kaydırmalı satırlar: ilçe çipleri, kategori çipleri, gün seçici, eser kartları).
- **Koyu-açık ritim:** bölümler koyu (zümrüt gece) ve açık (sis) zemin arasında sırayla değişir; sıra ekranlardaki gibidir. Ana sayfa
  bölümlerinin sırası panelden değişebilir; ritmi koruyan kurallar (ana gösterimden sonra koyu bölüm, `.after-hero`, `--hero-fade`)
  `12-yonetim-paneli.md` → "Ana sayfa bölümleri"ndedir.
- **Dayanıklı gösterim:** panelden gelen her metin, görsel ve liste sınır dışı değerde de düzeni bozmaz (satır kesme, `overflow-wrap`,
  ölçülü görsel kutusu, tasarımdaki yedek ve boş durumlar). Kurallar `12-yonetim-paneli.md` → "Dayanıklı gösterim"; zorlama testi `10-test-ve-kabul.md`.
- **Mantıksal yönler:** soldan-sağa varsayımı yapılmaz; Tailwind'de `ms-/me-/ps-/pe-/start-/end-/text-start` kullanılır
  (Arapça sayfalar aynalanır; ayrıntı `07-cok-dillilik-ve-rtl.md`).

## Renk

| Belirteç | Değer | Kullanım |
|---|---|---|
| `gold` | `#E6B872` | Vurgu: birincil düğme, etkin çip, ince çizgiler, koyu zeminde eyebrow |
| `gold-hi` | gold %78 + beyaz | Altın düğme üzerine gelince, altın vurgulu metin |
| `gold-ink` | `#7A5719` | Açık zeminde altın tonlu yazı (eyebrow, kategori etiketi) · beyaza karşı 6,5:1 |
| `on-gold` | `#1B160D` | Altın zemin üzerindeki yazı |
| `cream` | `#F1E0C4` | Tarih rozeti (`.dbadge`) |
| `ink`, `ink-2`, `ink-3` | `#101917`, `#3D4A47`, `#56625F` | Açık zeminde metin (ana, ikincil, üçüncül) |
| `night`, `night-2`, `night-3` | `#0E1714`, `#12201B`, `#1A2B25` | Koyu bölüm zeminleri (Zümrüt tema) |
| `hero` | `#0A110E` | Ana gösterim ve sayfa başlığı zemini |
| `mist` | `#E3EBF1` | Açık bölüm zemini (+ `sis.webp` dokusu) |
| `flow` | `#EEF2F5` | Faaliyet akışı bölümü |
| `drawer` | `#FBFAF7` | Ders/medrese paneli, dil menüsü |
| `sheet` | `#101C17` | Telefon menüsü (alttan açılan) |

Ders türü renkleri: umumi `#B5832F`, mahalle `#2E7D5B`, gençlik `#3A62A8`, Kur'an-ı Kerim `#8A4B9C` (takvimde sol çizgi ve nokta).
Duyuru kategorileri: zemin/yazı çiftleri `tokens.json` → `renk.duyuru-kategorisi`. Durum rozeti: açık `#DCEFE3/#1C5A39`,
"Veli onayıyla" gibi uyarı tonu `#F3E6CF/#6A4B14`.

Kontrast: koyu zeminde beyaz metin opaklığı en az %72; açık zeminde gövde metni `ink` veya `ink-2`. Altın (`gold`) açık zeminde
**metin rengi olarak kullanılmaz**; onun yerine `gold-ink`.

### Temalar ve ana gösterim tonu

Öntanımlı tema **Zümrüt**, ana gösterim tonu **Gün batımı**dır; onaylı görseller ve görsel testler bu birleşimledir. Yönetici panelden
(Görünüm ve düzen → Tema) **Lacivert** veya **Kömür** temasını ve **Mavi saat** tonunu seçebilir (önizleme: `design/goruntuler/temalar/`).

- Değerler `design/temalar.css`'tedir; `src/app/(frontend)/temalar.css` olarak `theme.css`'ten sonra içe aktarılır. Site kök öğeye
  `<html data-tema="zumrut|lacivert|komur" data-ton="gunbatimi|mavisaat">` yazar.
- Temalar **yalnızca koyu zemin tonlarını** (`night`, `night-2`, `night-3`, `hero`, `sheet`, örtü rengi) değiştirir; ton yalnızca ana gösterimdeki
  söz kartının camını (`--qcard-*`) değiştirir. Altın vurgu, açık zeminler, yazı renkleri, yazı tipleri ve ölçüler değişmez.
- Bu yüzden reference.css'te **sabit yazılmış koyu tonlar** üretimde belirteçle yazılır: `#0A110E` → `--color-hero`, `#101C17` → `--color-sheet`,
  `rgba(6,11,9,a)` → `rgb(var(--overlay-rgb) / a)`, `rgba(4,8,7,a)` → `rgb(var(--overlay-top-rgb) / a)`, söz kartı renkleri → `--qcard-*`.
  Zümrüt'te sonuç reference.css'in aynısıdır.
- Ana gösterimin yan örtüsü panelden ayarlanan koyuluğa göre `--hero-overlay-k` ile ölçeklenir (60 = tasarım; `12-yonetim-paneli.md` →
  "Ana gösterim").
- Tema matrisi testi her tema × ton birleşiminde renk kontrastını denetler (`10-test-ve-kabul.md`).

## Yazı

| Rol | Yazı tipi | Masaüstü | Telefon (≤700) | Sınıf |
|---|---|---|---|---|
| Ana gösterim başlığı | Playfair Display 600 | 104/1.06, −0.012em (≤1100: 84) | 46 | `.hero h1` |
| Sayfa başlığı | Playfair Display 600 | 80/1.04 (≤1100: 64) | 44 | `.phero h1` |
| Bölüm başlığı | Playfair Display 600 | 56/1.08 | 36 | `.sec-hd h2` |
| İçerik başlığı | Playfair Display 600 | 52/1.1 | 34 | `.h2` |
| Kart başlığı | Playfair Display 600 (ders kartında Inter 600) | 21–26 | 16–21 | `.mcard h3`, `.ncard h3`, `.card h3` |
| Eyebrow (üst başlık) | Inter 600, büyük harf | 14.5, .24em, önünde 40px çizgi | 12.5, .2em, 26px çizgi | `.eyebrow` |
| Giriş metni | Inter 400 | 19–20/1.6 | 16–16.5 | `.sec-hd p`, `.phero .lead` |
| Uzun metin | Inter 400 | 18.5/1.78 | 16.5/1.72 | `.prose` |
| Gövde | Inter 400 | 17/1.6 | 16/1.6 | `.site` |
| Arapça başlık / metin | Amiri / Noto Sans Arabic | satır yüksekliği başlıkta 1.35 | — | `[dir=rtl]` |

Ayet ve hadislerin Arapça metni her dilde Amiri ile yazılır (`.arb`). Eyebrow'lar CSS ile büyük harfe çevrilir
(`text-transform: uppercase`); Türkçe büyük harf için `lang` özniteliği doğru olmalıdır (`i → İ`).

## Yerleşim

- Kapsayıcı `.wrap`: en fazla 1440 px, yan boşluk 60 px (≤1240: 40, ≤700: 20).
- Bölüm `.sec`: dikey 80 px (telefon 64; Risale-i Nur sayfası `.sec.rs` 56).
- Bölüm başlığı `.sec-hd`: eyebrow + h2 + giriş; sağda "Tümü →" bağlantısı veya seçim; altında 44 px (telefon 28).
- Kırılımlar: ≤1240 (menüde "Duyurular" gizlenir, aralık daralır), ≤1100 (üst menü gizlenir, menü düğmesi çıkar; iki sütunlu
  düzenler tek sütuna iner), ≤700 telefon (üst şerit gizlenir, üst çubuk 60 px ve yapışkan, alt sekme çubuğu görünür).
- Tailwind karşılığı **mobil önceliklidir**: öntanımlı stil telefondur, `md:` ≥701, `lg:` ≥1101, `xl:` ≥1241 (`design/tailwind-theme.css`).
  reference.css masaüstünden aşağı (`max-width`) yazılmıştır; bir kuralı birebir taşımak gerekirse `max-md:` / `max-lg:` / `max-xl:` kullanılır.
- Telefonda sayfanın altında sekme çubuğu kadar boşluk bırakılır (`.tab-space`, 69 px + güvenli alan).

## Bileşenler

Ad sütunu önerilen React bileşen adıdır; sınıf sütunu reference.css'te bakılacak yerdir.

### Kabuk

| Bileşen | Sınıf | Özellikler |
|---|---|---|
| `TopStrip` üst şerit | `.tb`, `.tb-news`, `.tb-pt`, `.tb-city` | 44 px; solda üst şerit duyurusu (Site ayarları, boşsa gizli), sağda şehir + günün 6 vakti; sıradaki vakit vurgulu. Telefonda gizli. |
| `Header` | `.masthead`, `.hdr`, `.brand`, `.nav`, `.hdr-act` | 104 px, ana gösterimin üstünde saydam. Logo (Görünüm ve düzen) + "NİYAZİ MISRİ / KÜLTÜR VAKFI" (arayüz metni; logo yazı içeriyorsa panelden gizlenir). Menü 7 bağlantı; etkin olanın altında 28×2 altın çizgi. Sağda arama (`.icon-btn`), dil seçici (`.lang-btn`), "Kayıt Ol" (`.btn-gold.btn-sm`). Telefonda yapışkan, 60 px, buzlu cam; sağda sıradaki vakit çipi (`.pchip`). |
| `LanguageMenu` | `.lang-btn`, `.lang-pop` | Beş dil, kendi adlarıyla (Türkçe, English, العربية, Kurdî, Zazakî) ve kısa kodla. Seçili dil `#F3E6CF`. Telefonda menü sayfasında ızgara. |
| `MobileMenuSheet` | `.sheet`, `.sheet-scrim`, `.grab`, `.sheet-grid`, `.sheet-lang`, `.sheet-acts` | Alttan açılan menü: 7 sayfa ızgarası, dil seçimi, Ara / WhatsApp / Haritada aç, "Siteyi ana ekrana ekleyin" kutusu. |
| `TabBar` | `.tabbar`, `.tcta` | Yalnızca telefonda; 5 öğe: Ana Sayfa, Program, Kayıt (ortada 52 px altın daire, yukarı taşar), Medreseler, Menü. Etkin öğe altın. |
| `Footer` | `.ft`, `.ft-top`, `.ft-acc`, `.ft-quick`, `.ft-bot`, `.ft-lang`, `.soc` | Logo ve kısa tanıtım; Vakfımız / Programlar / İletişim sütunları (telefonda akordeon; ilk ikisinin bağlantıları Görünüm ve düzen → Alt bilgi'den, 1–6 satır); sosyal bağlantılar (boş olan gizlenir); dil listesi; yasal bağlantılar (KVKK, Çerez Politikası, Künye); © yıl. |
| `PwaBanner` | `.pwa` | Telefonda alt bilgide "Ana ekrana ekleyin" kutusu; yükleme mümkün değilse veya zaten yüklüyse görünmez. |

### Sayfa başlığı ve gezinme

| Bileşen | Sınıf | Özellikler |
|---|---|---|
| `PageHero` | `.phero` (+ `.patx` desenli, `.split` iki sütunlu), `.phero-bg.bg-vakif/bg-prog/bg-med/bg-ilet` | Fotoğraflı başlık (Vakfımız, Programlar, Medreseler, Kayıt ve İletişim), desenli başlık (Duyurular, duyuru ayrıntısı), iki sütunlu başlık (Risale-i Nur). Min. yükseklik 560 / 500 / 640. Görseller Görünüm ve düzen → `pageImages` yuvalarından (panelden değiştirilebilir; konum tasarımdaki gibi veya görselin odak noktası). Panelden kurulan sayfalarda `pageHero` bloğu aynı bileşendir. |
| `Breadcrumb` | `.crumb` | "Ana Sayfa › Sayfa"; ok RTL'de aynalanır. `BreadcrumbList` yapısal verisi. |
| `SubNav` | `.subnav` | Sayfa içi bölüm bağlantıları (Vakfımız, Risale-i Nur, Kayıt ve İletişim); kaydırınca etkin bölüm vurgulanır. |
| `SectionHeader` | `.sec-hd`, `.eyebrow` | Eyebrow + başlık + giriş + sağ bağlantı/seçim. |

### Düğmeler ve seçimler

| Bileşen | Sınıf | Özellikler |
|---|---|---|
| `Button` | `.btn` + `.btn-gold / .btn-ghost / .btn-ink / .btn-line`, `.btn-sm` | 58 px (sm 48, telefon 54), hap biçimi, 600 17 px, simge 19 px. Üzerine gelince 1 px yukarı. Bağlantı da düğme de olabilir. |
| `IconButton` | `.icon-btn` | 46 px daire; mutlaka `aria-label`. |
| `FilterChip` | `.chip` (.on) | 48 px (telefon 40); etkin altın. Dönem ve tür filtreleri. |
| `DistrictChip` | `.dchip` (.on) | 34 px (telefon 38); 13 ilçe + "Tümü"; telefonda yatay kaydırılır. |
| `Segmented` | `.seg` (koyu), `.seg.lt` (açık), `.tabs` (kayıt kartı sekmeleri), `.vsw` (Takvim/Liste) | Tek seçimli düğme grubu, `role="tablist"` veya `radiogroup`. `.vsw` telefonda gizli. |
| `Tag`, `StatusBadge`, `CategoryLabel` | `.tag`, `.status`(.warm), `.cat`, `.ncat`, `.dtag` | 28 / 32 px etiketler. Durum: yeşil nokta "Kayıtlar açık", sıcak ton "Veli onayıyla". |
| `DateBadge` | `.dbadge` | 66 px genişlik, krem, gün (24 px) + ay. |
| `PrayerChip` | `.pchip` | Telefon üst çubuğunda sıradaki vakit. |

### Kartlar

| Bileşen | Sınıf | Kullanıldığı yer |
|---|---|---|
| `LessonCard` | `.card`, `.card-ph`, `.card-bd`, `.card-ft`, `.ltype` | Ana sayfa haftalık program (masaüstü dikey, telefonda yatay satır), "Detaylar" ve takvime ekle. |
| `ProgramRow` / takvim | `.wk`, `.wday`, `.wh`, `.pt`, `.prow`, `.hol`, `.agenda`, `.aday` | Programlar: takvim görünümü (7 gün sütunu), liste görünümü, telefonda gün gün ajanda, gün notu (`.hol`). |
| `MedreseCard` | `.mcard` (.sel), `.mtags`, `.addr`, `.row` | Medreseler ve ana sayfa listesi: fotoğraf, ilçe etiketi, ad, "[Mahalle] Mah. · İlçe", hizmet etiketi + saat, düğmeler (Medreseyi İncele / Haritada aç / Ara / WhatsApp). |
| `NewsCard` | `.ncard` (+ `.tx` metin kartı), `.pinned`, `.ngrid` | Duyurular ızgarası, sabitlenmiş duyuru, diğer duyurular. Fotoğrafsız duyuru `.tx` desenli kart olur. |
| `ServiceCard` | `.scard`, `.feat` | Faaliyet alanları (ana sayfa), Neler yapıyoruz (Vakfımız). |
| `WorkCard` | `.work`, `.book`, `.cover` | Eser kartları (renkli cilt görünümü). |
| `StarterCard` | `.st`, `.st-feat`, `.who`, `.where`, `.st-tip` | Risale-i Nur → Nereden başlamalı? |
| `QuoteCard` | `.qcard`, `.vz`, `.ayet`, `.hadis`, `.vecz`, `.arb` | Günün vecizesi (ana gösterim), ayet-hadis-vecize kaydırmalı kartları. |
| `ContactCard` | `.ccard`, `.cc-hd`, `.cc-meta`, `.cc-acts`, `.wab` | Kayıt sorumlusu: ad, görev, bölge, saatler, telefon, hazır mesaj, WhatsApp'tan Yaz / Ara. |

### Paneller ve katmanlar

| Bileşen | Sınıf | Özellikler |
|---|---|---|
| `DetailPanel` | `.drawer`, `.dscrim`, `.dr-ph`, `.dr-bd`, `.dr-acts`, `.dr-sub`, `.dr-rows` | Masaüstünde sağdan açılır (ders 500 px, medrese `.drawer.mdr` 620 px), arkası `rgba(3,6,5,.55)` + 2 px bulanıklık. Telefonda alttan açılır: tam genişlik, en fazla %88 (medrese %92) yükseklik, üst köşeler 26 px. Kapatma: × düğmesi, arka plana tıklama, `Esc`, geri tuşu. Odak panelin içinde tutulur, kapanınca açan öğeye döner, sayfa kaydırması kilitlenir. |
| `SearchDialog` | `.gl` + `.msearch` + `.nlist` görünümü | Üst çubuktaki arama düğmesi açar. Tasarımda ayrı ekranı yok: cam yüzeyli bir pencere, Medreseler sayfasındaki arama kutusu görünümünde bir alan ve "Son Duyurular" listesi görünümünde sonuçlar (tür etiketiyle). |
| `VideoDialog` | `.film`, `.play` | Tanıtım filmini oynatma düğmesiyle açılır; YouTube çerezsiz gömme yalnızca tıklanınca yüklenir. |

### Diğer

| Bileşen | Sınıf | Not |
|---|---|---|
| `MalatyaMap` | `.mapc`, `.mapbig`, `.mapmini`, `.lgnd` | `assets/geo/malatya-ilceler.json`'dan SVG; ilçeye dokununca filtrelenir; medresesi olan ilçede nokta; altında "Harita verisi: geoBoundaries (CC BY 4.0)". |
| `PrayerTimes` | `.pt` (ana sayfa), `.tb-pt` (şerit) | 6 vakit, sıradaki vurgulu ("SIRADAKİ"), kalan süre, ilçe seçimi, "Kaynak: Diyanet İşleri Başkanlığı". |
| `Steps` | `.steps`, `.ksteps`, `.step3` | Kayıt adımları (1-2-3). |
| `Faq` | `.faq` | `<details>/<summary>` ile; `FAQPage` yapısal verisi. |
| `Timeline` | `.htl`, `.hi`, `.vtl`, `.bio-tl` | Risale-i Nur tarihçe ve hayat çizelgesi; "Tüm tarihçeyi göster" / "Hayatından" açılır. |
| `EmptyState` | `.mempty`, `.mw-empty`, `.empty` | "Bu ilçede henüz medrese yok", "Bu gün için ders yok". |
| `Photo` | `.ph` | Arka plan görseli gibi görünür ama `next/image` ile `fill` + `object-fit: cover` uygulanır; `object-position` görselin odak noktasından (Görünüm ve düzen yuvalarında `position = tasarim` ise reference.css'teki konum); `alt` panelden. Görsel yoksa veya yüklenmezse kutu zemin rengiyle kalır. |

## Simgeler

`assets/icons/icons.svg` (53 simge) `public/icons.svg` olarak kopyalanır; `<svg class="ico"><use href="/icons.svg#i-wa"/></svg>`.
Stil: 20×20, `fill: none`, `stroke: currentColor`, kalınlık 1.6, yuvarlak uç ve birleşim. Yönlü simgeler (`i-arrow`, `i-right`)
RTL'de `scaleX(-1)` ile aynalanır; saat, telefon, harita simgeleri aynalanmaz. Logo panelden gelir (Görünüm ve düzen → `logo`,
`/simge/logo`); paketteki `assets/logo/amblem.svg` (altın) seed'in yüklediği geçici logodur, `amblem-currentcolor.svg` (renk devralır) panel markasıdır.

## Hareket

- Geçişler: renk ve zemin `.2s ease`; kart kalkışı `.25s ease` (−3/−4 px); düğme −1 px.
- Panel ve menü açılışı: 200–250 ms kayma + saydamlık (tasarımda süre yok; bu değer kullanılır).
- `prefers-reduced-motion: reduce` iken kayma, kalkış ve otomatik kaydırma kapatılır.

## Erişilebilirlik kontrol listesi

- Her etkileşimli öğe klavyeyle erişilebilir; odak halkası görünür (altın, 2 px, 3 px uzaklık).
- Simge düğmelerinde `aria-label` (tasarımdaki etiketler `design/ekranlar/*.html` içinde hazır, örn. "Vakıf Merkezi konumunu haritalar uygulamasında aç").
- Paneller `role="dialog"` + `aria-modal="true"` + başlığa bağlı `aria-labelledby`.
- Sekmeli seçimler `role="tablist"`/`tab`/`tabpanel` veya radyo grubu; filtre değişince sonuç sayısı `aria-live="polite"` ile duyurulur.
- Dokunma hedefi en az 44×44 px.
- Fotoğrafların alt metni panelde zorunlu; süs görselleri `alt=""`.
