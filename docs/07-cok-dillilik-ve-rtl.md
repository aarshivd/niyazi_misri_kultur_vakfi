# 07 · Çok dillilik ve sağdan sola

Site beş dile hazır kurulur; ana dil Türkçedir ve çevirisi eksik içerik Türkçe gösterilir. Hangi dillerin yayında olacağına vakıf
panelde **Diller ve yasal metinler** (`admin-settings` → `languages`; yalnızca yönetici) ile karar verir (aşağıda "Çeviri politikası").

| Dil | Kod | Adres | Yön | `Intl` yereli | Not |
|---|---|---|---|---|---|
| Türkçe | `tr` | `/tr` | ltr | `tr-TR` | Ana dil; her içerik önce Türkçe girilir |
| English | `en` | `/en` | ltr | `en-GB` | |
| العربية | `ar` | `/ar` | **rtl** | `ar-u-nu-latn` | Düzen aynalanır; Latin rakam; Amiri + Noto Sans Arabic |
| Kurdî (Kurmancî) | `ku` | `/ku` | ltr | `ku` | Latin harfli Kurmancî varsayıldı |
| Zazakî | `zza` | `/zza` | ltr | `tr-TR` | Tarayıcı tarih verisi yok; tarih ve gün adları Türkçe kalıpla |

## Yönlendirme (next-intl 4)

```ts
// src/i18n/routing.ts
export const routing = defineRouting({
  locales: ['tr', 'en', 'ar', 'ku', 'zza'],
  defaultLocale: 'tr',
  localePrefix: 'always',
  localeCookie: { name: 'NEXT_LOCALE', maxAge: 60 * 60 * 24 * 365 },
});
```

- `src/proxy.ts` (Next 16'da middleware'in yeni adı) next-intl ara yazılımını çalıştırır. Eşleştirici `/admin`, `/api`, `/_next`, `/simge` (logo ve uygulama simgeleri),
  `/~offline` ve uzantılı dosyaları **dışarıda bırakır** (Payload yönetim paneli ve API'si dil öneki almaz).
- Kök `/` → çerezdeki dil, yoksa `Accept-Language`, yoksa `/tr`.
- Sayfa kısa adları her dilde Türkçedir (`/ar/medreseler`); `pathnames` yerelleştirmesi yapılmaz.
- Yayında olmayan bir dile (Diller ve yasal metinler → `languages`) gelen istek `/tr` karşılığına yönlendirilir ve dil seçicide görünmez. Her sayfa başında
  `await liveLocaleOrRedirect(locale, '/programlar')` (duyuru ayrıntısında `/duyurular/${slug}`) çağrılır; geçersiz dil kodu `notFound()`.
- `generateStaticParams` boş döner, `dynamicParams` açıktır: sayfalar ilk ziyarette dil başına üretilip önbelleğe alınır (`02-teknik-mimari.md`).
  Dil açılıp kapanınca `admin-settings` kancası tüm düzeni yeniler (yalnızca yayında; taslak kaydı yenileme yapmaz).

## Arayüz metinleri

- `src/messages/{tr,en,ar,ku,zza}.json` ← paketteki `i18n/` dosyaları (görev 03'te kopyalanır; **bundan sonra doğruluk kaynağı
  `src/messages/`'tır**, `i18n/` güncellenmez). Türkçe kaynaktır.
- `src/i18n/request.ts`: `messages = deepmerge(trMessages, localeMessages)` — eksik anahtar Türkçeye düşer. Yönetici panelden bir metni
  değiştirdiyse (Arayüz metinleri, `ui-texts`) değişiklikler araya girer; `L` dili için sıra
  `trÖntanımlı ← trDeğişiklik ← LÖntanımlı ← LDeğişiklik` (sağdaki kazanır; ayrıntı ve doğrulama `12-yonetim-paneli.md` → "Arayüz metinleri").
  Panel değişiklikleri dil dosyalarını değiştirmez; bir anahtarın öntanımlısı kodda değişirse Site durumu değişikliği gözden geçirmeyi önerir.
- Bileşenlerde `useTranslations` / `getTranslations`; sunucu bileşenlerinde `setRequestLocale(locale)` çağrılır (statik üretim için).
- Gün adları ve ilçe adları dil dosyasından gelir (`days`, `districts`, `places`, `regions`); tarih biçimi `Intl.DateTimeFormat` ile
  (Zazaca için `tr-TR`).

## İçerik metinleri (Payload)

```ts
// payload.config.ts (özet)
localization: {
  locales: [
    { code: 'tr', label: 'Türkçe' },
    { code: 'en', label: 'English' },
    { code: 'ar', label: 'العربية', rtl: true },
    { code: 'ku', label: 'Kurdî' },
    { code: 'zza', label: 'Zazakî' },
  ],
  defaultLocale: 'tr',
  fallback: true,
},
i18n: { supportedLanguages: { tr } },   // panel arayüzü Türkçe
```

- Sayfalar `payload.find({ locale, fallbackLocale: 'tr' })` ile okur. Türkçeye düşen metnin doğru okunması için (ekran okuyucu, Arapçada
  yazı yönü) `lib/public-dto.ts` yerel alanları gerektiğinde `locale: 'all'` ile alıp alan alan seçer: değer o dilde yoksa Türkçesi
  kullanılır ve alan `{ text, lang: 'tr' }` olarak işaretlenir; bileşen metni `lang="tr"` (Arapça sayfada ayrıca `dir="ltr"`) ile sarar.
  En azından duyuru, Vakfımız ve Risale-i Nur gövdeleri, medrese "Hakkında" metni ve ders/duyuru başlıkları bu kurala uyar.
- **"Bu içerik henüz çevrilmedi." notu:** kaydın o dildeki `translationStatus` değeri `tamam` değilse ve dil Türkçe değilse,
  içerik bloğunun başında küçük not olarak gösterilir (duyuru ayrıntısı, Vakfımız, Risale-i Nur gövdeleri; kart ve listelerde gösterilmez).
- Ayet ve hadislerin Arapça metni (`arabicText`) yerelleştirilmez; meal her dil için ayrıdır.
- Medrese adları çevrilebilir; çevrilmezse Türkçe ad görünür.

## Çeviri politikası

| Metin | Kim çevirir | Durum işareti |
|---|---|---|
| Arayüz metinleri (`src/messages/*.json`; paneldeki değişiklikler hariç) | **Taslak** çeviri hazırlanır (en, ku, zza; ar'da eksik anahtarlar), vakfın anadil konuşuru kontrol eder | `src/messages/durum.json` → `{ "en": { "durum": "taslak", "kontrolBekleyen": [] }, … }`; kontrol edilince `tamam`. `tamam` bir dile sonradan eklenen anahtar taslakla eklenir ve `kontrolBekleyen` listesine yazılır |
| İçerik (duyuru, sayfa gövdeleri, medrese ve ders metinleri) | Vakfın çevirmenleri panelden | Kayıt başına `translationStatus` (`eksik · taslak · tamam`) |
| Ayet ve hadis mealleri, eser adları | Yayımlanmış mealler ve resmî adlar; uydurma meal yok | `gunun-sozleri` → `translationSource` |

- Arayüz taslağı ziyaretçiye "taslak" etiketiyle gösterilmez; kontrol edilmemiş dil **yayına alınmaz**: yayın öncesi listede, `durum.json`'u
  `tamam` olmayan dil Diller ve yasal metinler → `languages`'ten kapatılır (`09-yayin-ve-isletim.md`). Seed'de beş dil de açıktır (tasarımdaki gibi).
- Çeviriler Türkçe kaynaktaki anlamı korur; `05-icerik-kurallari.md` her dilde geçerlidir (cinsiyet belirtilmez, "herkese açık" vaadi yok).
- Kurmancî ve Zazaca taslaklar özellikle kontrol ister; emin olunmayan terimde Türkçe terim bırakılır (ör. medrese adları, "Risale-i Nur").

## Sağdan sola (Arapça)

- `<html lang="ar" dir="rtl">` kök düzende ayarlanır (`[locale]/layout.tsx`).
- Stillerde yalnızca mantıksal özellikler: `ms-/me-/ps-/pe-/start-/end-/text-start/text-end/border-s/border-e/rounded-s/rounded-e`.
  `left/right`, `ml/mr`, `pl/pr`, `text-left/right` **kullanılmaz** (lint kuralı veya kod incelemesiyle denetlenir).
- Aynalanır: yönlü oklar (`i-arrow`, `i-right`) `rtl:-scale-x-100`; panel masaüstünde **soldan** açılır; dil menüsü sola hizalanır; yatay
  kaydırmalı satırlar sağdan başlar; zaman çizelgesinin çizgisi sağa geçer.
- Aynalanmaz: Malatya haritası, saatler ve rakamlar, telefon numaraları, logo amblemi, fotoğraflar, oynatma simgesi.
- Yazı tipleri: başlıklarda Amiri, metinde Noto Sans Arabic (`[dir=rtl]` tema değişkenleri, `design/tailwind-theme.css`); RTL'de harf aralığı 0,
  italik yok, başlık satır yüksekliği 1.35.
- Arapça ana sayfa Türkçe ana sayfayla **aynı bölümlerden** oluşur. `design/ekranlar/telefon/Arapca-Ana-Sayfa.html` yön, yazı tipi ve
  metin örneğidir. Ana gösterimdeki söz kartında Arapçada günün ayeti gösterilir (etiket "آية اليوم"), çünkü Türkçe beyitler çevrilmez.
- Karışık yönlü metinlerde (Arapça içinde Latin adlar, telefon numarası) `<bdi>` veya `dir="auto"` kullanılır.

## Yazı tipleri (yerel, kırpılmış dosyalar)

`next/font/google` kullanılmaz (görev 20, performans): Google'ın dosyaları büyüktü (ör. Inter latin-ext 85 KB yalnızca birkaç Türkçe harf için iniyordu) ve derleme internete bağlıydı.
Yazı tipleri `src/app/(frontend)/yazi/*.woff2` dosyalarıdır (OFL-1.1, değişken yazı tiplerinin kırpılmış hâli) ve `globals.css` → `@font-face` ile tanımlanır; CSS'teki `url()` Next tarafından
hash'li, değişmez önbellekli dosyaya çevrilir. Dosyalar `python scripts/yazi/yazi-kirp.py` ile (kaynaklar ve kullanım betiğin başında) yeniden üretilir; `fonttools` yalnızca bu betik içindir, çalışma zamanı bağımlılığı değildir.

| Yazı tipi | Ağırlıklar | Dosyalar (KB) | Yükleme |
|---|---|---|---|
| Inter (değişken) | 400–900 | latin 38 · Latin Extended-A 11 | CSS'ten keşfedilir (önceden yükleme yok) |
| Playfair Display (normal ve italik, değişken) | 400–700 | latin 37 · Latin Extended-A 13 (her stil için) | CSS'ten keşfedilir |
| Amiri (statik) | 400, 700 | Arapça 109 / 100 · Latin yalnızca boşluk, rakam, noktalama 5 | Arapça sayfada hemen; öteki sayfalarda **yükleme sonrası** (aşağıda) |
| Noto Sans Arabic (değişken) | bildirim 400–900 (Arapça dosya 700'de sabitlenir) | Arapça 90 · Basic Latin + Latin-1 22 | Arapça sayfada hemen; öteki sayfalarda yalnızca dil adı çipi için ve yükleme sonrası |

Latin Extended-A (U+0100–017F) Türkçe Ğ ğ İ Ş ş ile Kürtçe/Zazaca harflerini karşılar; başka Latin-ext harfleri (ör. Vietnamca) yedek yazı tipine düşer. `tests/unit/yazi-kapsami.test.ts` sitenin
metinlerindeki (tr, en, ku, zza arayüz metinleri ve seed) her harfin kapsandığını doğrular. Yedek yazı tipleri (`Inter Fallback`, `Playfair Display Fallback`) metriği ayarlı yerel Arial / Times New Roman'dır:
yazı tipi gelince yerleşim kaymaz. Arapça için de aynısı vardır (`Amiri Fallback`, `Noto Sans Arabic Fallback`).

**İki kural (yanlış yapılırsa sessizce bozulur; `tests/unit/yazi-kapsami.test.ts` denetler):** (1) Aynı ailenin `unicode-range` ile bölünmüş parçaları AYNI `font-weight` ve `font-style` bildirimini taşır; farklı bildirimli iki `@font-face` ayrı yüz sayılır, tarayıcı karakter aralığına bakmadan ağırlığa göre tek yüz seçer ve öbür parça hiç kullanılmaz. (2) Yerel `Fallback` yüzleri her karakteri kapsadığı için `font-family` zincirinde web yazı tiplerinden SONRA yazılır; önce yazılırsa web yazı tipinin kapsamadığı harfleri (ör. ş) o çizer. Arapça sayfa zincirlerinde (`theme.css` → `[dir="rtl"]`) Latin Extended-A harfleri için Playfair (serif) ve Inter (sans) de bulunur.

**Ertelenmiş Arapça yazı tipleri (görev 20, performans).** Tarayıcı, `font-family` zincirinde adı geçen bir yazı tipini görünürlüğe bakmadan ilk yerleşimde indirir; Türkçe, İngilizce,
Kürtçe ve Zazaca sayfalarda ekran altındaki ayet/hadis ve alt bilgideki dil çipi için ~300 KB Arapça yazı tipi ilk boyamanın yanında inip Lighthouse LCP'yi bozuyordu. Bu yüzden
`theme.css` → `html:not([dir="rtl"]):not([data-yazi-tam])` kuralı `--font-arabic` ve `--font-arabic-display` değişkenlerini sistemin Arapça yazı tiplerine çevirir (zincirde
"Amiri"/"Noto Sans Arabic" adları **geçmemelidir**: Turbopack aile adlarını hash'lemez, ad @font-face'e eşleşir ve indirmeyi tetikler); `ArapcaYaziTipiYukleyici` sayfa `load` olduktan
ve tarayıcı boşa çıktıktan sonra `<html data-yazi-tam>` ekler ve web yazı tipleri devreye girer. Arapça sayfada (`dir=rtl`) kural yoktur, yazı tipleri hemen yüklenir. Görsel testler
(`tests/visual/compare.ts`) bu geçişi bekler. JavaScript kapalıysa Arapça metin sistem yazı tipinde kalır.

Kurmancî ve Zazacadaki ê, î, û, ç, ş harfleri latin-ext ile karşılanır.

## Arama motorları

- Her sayfada `<link rel="alternate" hreflang="tr|en|ar|ku|zza">` (+ `x-default` → `/tr/...`); yalnızca yayındaki ve içeriği `tamam` olan diller.
- `sitemap.xml`: dil başına bölüm (`/sitemap/tr.xml` …) veya tek dosyada `alternates`; çevirisi `tamam` olmayan içerik o dilde listelenmez.
- `<html lang>` doğru; Open Graph `og:locale` (`tr_TR`, `en_GB`, `ar_AR`, `ku_TR`, `zza_TR`).

## İlçe ve yer kodları

| Kod | İlçe | Medreseler | Namaz vakti yeri |
|---|---|---|---|
| `akcadag` | Akçadağ | ✓ | `akcadag` |
| `arapgir` | Arapgir | | `arapgir` |
| `arguvan` | Arguvan | | `arguvan` |
| `battalgazi` | Battalgazi | ✓ | `merkez` |
| `darende` | Darende | ✓ | `darende` |
| `dogansehir` | Doğanşehir | ✓ | `dogansehir` |
| `doganyol` | Doğanyol | | `doganyol` |
| `hekimhan` | Hekimhan | ✓ | `hekimhan` |
| `kale` | Kale | | `kale` |
| `kuluncak` | Kuluncak | | `kuluncak` |
| `puturge` | Pütürge | | `puturge` |
| `yazihan` | Yazıhan | | `yazihan` |
| `yesilyurt` | Yeşilyurt | ✓ | `merkez` |

Namaz vakitlerinde Battalgazi ve Yeşilyurt tek yer olarak "Malatya · Merkez" (`merkez`) gösterilir; toplam 12 yer.
Kayıt bölgeleri (`regions`): `merkez` (Battalgazi · Yeşilyurt), `darende`, `akcadag`, `dogansehir`, `hekimhan`, `diger` (diğer ilçeler).
