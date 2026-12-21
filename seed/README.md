# seed/ · Başlangıç verisi

Panel ilk açılışta dolu gelsin ve site tasarımdaki gibi görünsün diye hazırlanmış örnek veri. İçerik **tasarımdaki verinin aynısıdır**
(aynı medreseler, dersler, duyurular, kayıt programları, sözler). Görsel karşılaştırma testleri bu veriye ve sabit saate
(27 Ekim 2026 Salı 16.28, İstanbul) dayanır (`docs/10-test-ve-kabul.md`).

## Biçim

- Koleksiyon dosyaları `{ "_not": "...", "kayitlar": [ ... ] }`, tekil kayıt dosyaları `{ "_not": "...", "veri": { ... } }` biçimindedir.
- **Yerel alanlar** dil anahtarlı nesnedir: `{ "tr": "…", "ar": "…" }`. Seed betiği her dili ayrı `locale` ile yazar
  (önce `tr`, sonra diğerleri). Olmayan dil yazılmaz (Türkçeye düşer).
- **İlişkiler** kimlik yerine okunur anahtarla verilir: medrese `slug`, kayıt programı `key` (`kuran | universite | lise`),
  iletişim noktası `seedKey`, medya **dosya adı** (`assets/images/<dosya>`; `medya.json`'da `klasor: "logo"` olanlar `assets/logo/<dosya>`).
- `…Markdown` ile biten alanlar (`contentMarkdown`, `historyMarkdown`, `whatIsMarkdown`, `bioMarkdown`, `legal.*Markdown`) Lexical zengin metne
  çevrilip son eki olmayan alana yazılır (`content`, `history`, `whatIs`, `bio`, `legal.kvkk|cookies|imprint`). Çeviri için
  `@payloadcms/richtext-lexical` içindeki `convertMarkdownToLexical` ve projenin editör yapılandırması kullanılır.
- Tarihler `YYYY-MM-DD` (İstanbul günü), tarih-saatler `+03:00` ofsetlidir. Saatler `HH.MM` (dersler) ve `HH:MM` (namaz vakitleri).
- `location` = `{ "lat": 38.42597, "lng": 38.36257 }` (Payload `group` alanı; `point` ve PostGIS kullanılmaz). Değerler ilçe merkezine yakın
  **örnek** koordinatlardır ve `pnpm denetle:konum` testinin "sayfada geçmemeli" diye aradığı değerlerdir.
- `seedKey`: doğal anahtarı olmayan kayıtlarda (iletişim noktaları, yönetim kurulu, eserler, günün sözleri, takvim notları) seed'in kaydı
  bulmak için kullandığı gizli alan (`docs/06-veri-modeli.md`).
- Bütün içerik taslaklıdır (`docs/12-yonetim-paneli.md`); seed kayıtları **yayımlanmış** yazar (`_status: 'published'`; dosyada yoksa betik
  ekler). Tek istisna `sayfalar.json`'daki örnek sayfadır: `_status: 'draft'` taşır ve taslak kalır.
- Sınırlar (`src/lib/icerik-sinirlari.ts`): paket verisi bütün "en fazla" sınırlarının içindedir. Seed engelleri atlar (`context.seed`) ama sınır
  dışı bir değer görürse konsola yazar. Yer tutucu görseller düşük çözünürlüklüdür; panelde Site durumu bunları uyarı olarak gösterir.

## Yükleme sırası (`scripts/seed.ts`, `pnpm seed`)

1. `medya.json` → `assets/images` (ve `klasor: "logo"` için `assets/logo`) dosyaları Medya'ya yüklenir (dosya adı → kimlik eşlemesi tutulur;
   `rulesConfirmed: true`, `packageDefault: true`; `luminance` yükleme kancasıyla hesaplanır).
2. `medreseler.json` → `kayit-programlari.json` (önce `defaultContact` boş) → `iletisim-noktalari.json` → kayıt programlarının
   `defaultContact` alanı güncellenir.
3. `dersler.json`, `takvim-notlari.json`, `duyurular.json`, `eser-tanitimlari.json`, `gunun-sozleri.json`, `yonetim-kurulu.json`.
4. Tekil kayıtlar: `site-ayarlari.json`, `diller-ve-yasal.json` (Diller ve yasal metinler), `gorunum.json` (Görünüm ve düzen),
   `vakfimiz-sayfasi.json`, `risale-sayfasi.json`.
4a. `sayfalar.json` (taslak örnek sayfa).
5. `namaz-vakitleri.json` **yalnızca** `APP_ENV=development` iken (deneme/üretimde vakitleri iş doldurur).
6. Yerel geliştirmede `SEED_ADMIN_EMAIL` / `SEED_ADMIN_PASSWORD` tanımlıysa bir yönetici kullanıcı oluşturulur.

Betik **tekrar çalıştırılabilir** olmalıdır: kayıtlar `slug` / `key` / `seedKey` / dosya adıyla bulunup güncellenir, yinelenmez.
Kancaların (yenileme, bildirim) seed sırasında çalışmaması için `context: { disableRevalidate: true, seed: true }` geçilir.

| Bayrak | İş | Nerede çalışır |
|---|---|---|
| (yok) | Yükle veya güncelle | Her yerde |
| `--reset` | Koleksiyonları boşaltıp baştan yükler | `APP_ENV` `development` değilse reddedilir |
| `--gorsel-test` | Normal seed + `gorsel-test.json` katmanı (WhatsApp kanalı, sosyal bağlantılar, tanıtım filmi, ders veren `[İsim]`): onaylı ekranlarda dolu görünen ama gerçek seed'de boş kalan alanlar | Yalnızca görsel testler; `APP_ENV` `development` değilse reddedilir |
| `--zorlama` | Normal seed + uç değer katmanı: sınırların en fazla değerleri (Türkçe ve Arapça), en fazla dizi satırı, kaldırılmış isteğe bağlı görseller, değişmiş ana sayfa sırası, bütün blokları kullanan yayımlanmış sayfa, en uzun arayüz metni değişiklikleri. Değerler `src/lib/icerik-sinirlari.ts`'ten çalışma anında üretilir (dosyası yoktur; `docs/10` → "Zorlama verisi ve dayanıklılık") | Yalnızca dayanıklılık testleri (test veritabanı); `APP_ENV` `development` değilse reddedilir |
| `--panel-test` | Test kullanıcıları: `yonetici@ornek.test`, `editor@ornek.test`, `cevirmen@ornek.test` (en, ar); şifre `PANEL_TEST_PASSWORD` | Yalnızca panel ve dayanıklılık testleri (test veritabanı); `APP_ENV` `staging` veya `production` ise reddedilir |

## Dosyalar

| Dosya | İçerik |
|---|---|
| `medya.json` | 17 dosya: 14 görsel (`assets/images`; süs görselleri `decorative`) + `klasor: "logo"` olan amblem, uygulama simgesi ve paylaşım görseli (`assets/logo`); Türkçe alt metin ve kullanım yeri; insan figürlü görsel yoktur |
| `medreseler.json` | 7 medrese (Vakıf Merkezi, Yeşilyurt, Gençlik, Darende, Akçadağ, Doğanşehir, Hekimhan) |
| `dersler.json` | 9 haftalık, 4 aylık, 3 dönemlik ders; Hekimhan'da 29 Ekim taşıma istisnası |
| `takvim-notlari.json` | 29 Ekim 2026 Cumhuriyet Bayramı notu |
| `duyurular.json` | 10 duyuru (1 sabitlenmiş; 1 metin kartı; kayıt duyurusunun tam metni ve özet bilgisi) |
| `kayit-programlari.json` | Kur'an-ı Kerim, Üniversite, Lise |
| `iletisim-noktalari.json` | 6 iletişim noktası (her program için Merkez ve İlçeler) |
| `eser-tanitimlari.json` | 9 eser + 5 başlangıç önerisi |
| `gunun-sozleri.json` | Ayet, hadis, iki vecize (biri ana gösterim için) |
| `yonetim-kurulu.json` | 5 üye (yer tutucu adlar) |
| `site-ayarlari.json` | İletişim, ziyaret saatleri, üst şerit, SSS, varsayılan sayfa açıklaması |
| `diller-ve-yasal.json` | `admin-settings`: yayındaki diller (beşi de açık) ve yasal metin taslakları (KVKK, Çerez Politikası, Künye) |
| `gorunum.json` | Görünüm ve düzen: logo, uygulama simgesi, paylaşım görseli, tema (`zumrut`) ve ton (`gunbatimi`), ana gösterim (örtü 60), sayfa görselleri (`position: tasarim`), ana sayfa bölüm sırası (öntanımlı, hepsi görünür), alt bilgi bağlantıları (yazısız: yazı otomatik). `src/lib/varsayilanlar.ts` bu dosyayla aynı tutulur ("Varsayılana dön") |
| `sayfalar.json` | Bütün temel blokları gösteren **taslak** örnek sayfa (`ornek-yaz-okulu`); yayımlanmaz |
| `gorsel-test.json` | Yalnızca `--gorsel-test` ile uygulanan katman (yukarıda) |
| `vakfimiz-sayfasi.json` | Tarihçe, kilometre taşları, 4 ilke, 6 hizmet |
| `risale-sayfasi.json` | Risale-i Nur tanıtım sayfasının tüm metinleri |
| `namaz-vakitleri.json` | Geliştirme/test için 27–28 Ekim 2026 Malatya · Merkez vakitleri |

Köşeli parantezli değerler (`[Telefon]`, `[Ad Soyad]`, `[Mahalle]`…) vakıftan gelecek bilgilerdir; yayından önce panelden doldurulur
(`docs/11-acik-kararlar.md`).
