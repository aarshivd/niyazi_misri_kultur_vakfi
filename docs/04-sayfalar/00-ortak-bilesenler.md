# 04.00 · Ortak bileşenler ve davranışlar

Her sayfada bulunan parçalar ve sitenin her yerinde aynı çalışması gereken davranışlar. Görsel ölçüler
`03-tasarim-sistemi.md`'de; buradaki metinler `messages/tr.json` anahtarlarıyla gelir (bkz. `i18n/tr.json`) ve yönetici panelden
değiştirebilir (Arayüz metinleri). Logo, tema, alt bilgi bağlantıları ve görseller Görünüm ve düzen'den gelir (`12-yonetim-paneli.md`).

## Kök öğe ve tema

`[locale]/layout.tsx`: `<html lang dir data-tema data-ton>`; `data-tema` ve `data-ton` Görünüm ve düzen → `theme`, `heroTone`'dan
(öntanımlı `zumrut`, `gunbatimi`; `design/temalar.css`).

## Üst şerit (yalnızca ≥701 px)

- Sol: **üst şerit duyurusu** — Site ayarları → `topStrip` (metin + bağlantı metni + bağlantı). Örnek:
  "Kur'an-ı Kerim kış dönemi kayıtları açık." + "Son başvuru 15 Kasım" → `/[dil]/kayit-ve-iletisim?program=kuran#kayit`.
  `topStrip.active` kapalıysa veya `endDate` tarihi geçtiyse şerit sol tarafı boş kalır (şerit yine durur).
- Sağ: konum simgesi + "Malatya" + günün altı vakti (İmsak, Güneş, Öğle, İkindi, Akşam, Yatsı). Sıradaki vakit
  vurgulanır. Veri `/api/vakitler?yer=<seçili yer>`; seçili yer ziyaretçinin ana sayfadaki seçiminden (yerel depo), yoksa `merkez`.
  Merkez'de ad "Malatya" (tasarım), başka bir yer seçiliyse yerin adı (ör. "Darende") yazılır. Vakitler yüklenirken veya getirilemediğinde şerit çizilmez.

## Üst çubuk

- Logo (Görünüm ve düzen → `logo`; seed'de amblem; `/simge/logo?v=<sürüm>` adresinden) + marka yazısı "NİYAZİ MISRİ / KÜLTÜR VAKFI" (`brand.line1`, `brand.line2`;
  `showBrandText` kapalıysa çizilmez) → `/[dil]`. `aria-label` = `brand.homeLabel` ("Niyazi Mısri Kültür Vakfı, ana sayfa").
- Menü (≥1101 px): Ana Sayfa, Vakfımız, Risale-i Nur, Programlar, Medreseler, Duyurular (≤1240 px'te gizli), Kayıt ve İletişim.
  Bulunulan sayfa `aria-current="page"` ve altın alt çizgi. Duyuru ayrıntısında "Duyurular" etkin.
- Sağ: **Arama** (`.icon-btn`, `aria-label="Sitede ara"`), **dil seçici**, **"Kayıt Ol"** (`/[dil]/kayit-ve-iletisim#kayit`).
- ≤1100 px: menü yerine menü düğmesi (`aria-label="Menüyü aç"`) → menü sayfası.
- Telefonda (≤700): yapışkan 60 px buzlu cam çubuk; logo + sıradaki vakit çipi ("Akşam 17:40", `aria-label="Sıradaki vakit: Akşam 17:40"`)
  → ana sayfadaki vakitler bölümü (`/[dil]#vakitler`). Ana sayfada `vecize` bölümü kapalıysa çip bağlantısız gösterilir.
- Ana gösterimli sayfalarda (ana sayfa ve fotoğraflı sayfa başlıkları) üst çubuk görselin üstünde saydamdır.

## Dil seçici

- Düğme: küre simgesi + seçili dil kodu (TR) + aşağı ok; `aria-label="Dil seçin: Türkçe"`, `aria-expanded`.
- Açılır liste (`role="menu"`, öğeler `menuitemradio`): Türkçe TR · English EN · العربية AR · Kurdî KU · Zazakî ZZA.
  Her öğe kendi dilinde yazılır ve `lang` özniteliği taşır. Dışarı tıklama ve `Esc` kapatır.
- Seçim, **aynı sayfanın** diğer dildeki adresine gider (`/tr/medreseler?medrese=darende` → `/ar/medreseler?medrese=darende`);
  sorgu parametreleri korunur. Seçim `NEXT_LOCALE` çereziyle hatırlanır (zorunlu çerez).
- Yayında olmayan diller (Diller ve yasal metinler → `languages`) listede görünmez.

## Arama penceresi

Tasarımda ayrı ekranı yoktur; mevcut bileşenlerle kurulur (`03-tasarim-sistemi.md` → `SearchDialog`).

- Üst çubuktaki arama düğmesi açar; `/` tuşu da açar. `role="dialog"`, odak arama alanında.
- Alan: Medreseler sayfasındaki arama kutusu görünümünde; yer tutucu "Sitede arayın: duyuru, ders, medrese, eser".
- 2 karakterden sonra 250 ms gecikmeyle `/api/ara?q=…&dil=…` çağrılır. Sonuçlar türlerine göre gruplanır
  (Duyurular, Dersler, Medreseler, Eserler, Sayfalar); her satır "Son Duyurular" listesi görünümünde: tür etiketi + başlık + kısa bilgi.
- Sonuca tıklanınca: duyuru → ayrıntı sayfası; ders → `/[dil]/programlar?ders=…`; medrese → `/[dil]/medreseler?medrese=…`;
  eser → `/[dil]/risale-i-nur#eserler`; panelden kurulan sayfa ("Sayfalar" grubu) → `/[dil]/<kısa-ad>`.
- Sonuç yoksa: "Sonuç bulunamadı. Farklı bir kelime deneyin." En fazla 5 sonuç / tür.

## Telefon menüsü (alttan açılan)

Tasarım: `design/ekranlar/telefon/Menu.html`, `Arapca-Menu.html`.

- Sekme çubuğundaki "Menü" ve ≤1100 px'teki menü düğmesi açar. Başlık "Menü", × kapatır; tutamaç (`.grab`) ve arka plan tıklaması da kapatır.
- Izgara: Ana Sayfa, Vakfımız, Risale-i Nur, Programlar, Medreseler, Duyurular, Kayıt ve İletişim (simgeleriyle; bulunulan sayfa vurgulu).
- "Dil" başlığı altında beş dil.
- Hızlı eylemler: **Ara** (Site ayarları → genel telefon), **WhatsApp** (genel WhatsApp hattı), **Haritada aç** (vakıf merkezi).
- "Siteyi ana ekrana ekleyin · Uygulama gibi açılır, duyurular bildirim olarak gelir" kutusu (yüklenebilirse).

## Sekme çubuğu (yalnızca ≤700 px)

Ana Sayfa (`/[dil]`) · Program (`/[dil]/programlar`) · **Kayıt** (ortada altın daire, `/[dil]/kayit-ve-iletisim#kayit`) ·
Medreseler (`/[dil]/medreseler`) · Menü (menüyü açar). Bulunulan sayfa altın. Sayfa sonuna sekme çubuğu kadar boşluk bırakılır.

## "Duyurulardan ilk siz haberdar olun" kutusu

Her sayfanın sonunda; alt bilginin en üst parçasıdır (tasarımda `footer.ft` içinde, `.sub`).

- Başlık, açıklama: "Kayıt dönemleri ve ders değişiklikleri için WhatsApp kanalımıza katılın ya da telefonunuza bildirim alın."
- **WhatsApp Kanalına Katıl** → Site ayarları `whatsappChannel` (yeni sekmede). Boşsa düğme gizlenir.
- **Bildirimleri Aç** → bildirim izni ister ve aboneliği kaydeder (`08-entegrasyonlar.md`). Durumlar:
  izin verildi ve abone → düğme "Bildirimler açık" (dokununca abonelikten çıkma seçeneği); tarayıcı desteklemiyor →
  düğme gizli; iPhone'da site ana ekrana eklenmemişse → "Bildirim için önce siteyi ana ekrana ekleyin" kısa açıklaması.
- Alt not: "Bildirimler yalnızca duyurular için gönderilir; istediğiniz zaman kapatabilirsiniz."
- Telefonda kutunun altında hızlı eylemler (Ara · WhatsApp · Haritada aç) ve "Ana ekrana ekleyin" kutusu.

## Alt bilgi

- Logo ve tanıtım: "Adını 1618'de Malatya'da doğan Niyâzî-i Mısrî'den alan vakfımız, Risale-i Nur hizmetini Malatya'nın
  merkez, ilçe ve köylerine ulaştırır."
- **Vakfımız** ve **Programlar** sütunlarının bağlantıları Görünüm ve düzen → `footerLinks`'ten gelir (sütun başına 1–6; bağlantı yazısı boşsa
  adresten otomatik: arayüz metni veya Sayfalar kaydının başlığı). Öntanımlı:
  - **Vakfımız:** Tarihçe ve Amaç (`/vakfimiz#tarihce`), Hizmetlerimiz (`/vakfimiz#neler`), Yönetim Kurulu (`/vakfimiz#yonetim`),
    Risale-i Nur, Duyurular.
  - **Programlar:** Ders Programı (`/programlar`), Kur'an-ı Kerim (`/programlar?tur=kuran`), Gençlik ve Öğrenci (`/programlar?tur=genclik`),
    Medreseler, Kayıt ve İletişim.
- **İletişim:** "[Mahalle] Mah. / Battalgazi / Malatya" (vakıf merkezinin ilçe-mahallesi), telefon, e-posta, WhatsApp hattı
  (Site ayarları). Tam adres yazılmaz.
- Sosyal medya: YouTube, Instagram, X, Facebook (Site ayarları; boş olan gizlenir).
- Dil listesi (beş dil), © yıl Niyazi Mısri Kültür Vakfı, yasal bağlantılar: **KVKK Aydınlatma Metni · Çerez Politikası · Künye**.
- Telefonda sütunlar akordeon olur.
- Alt bilgiye `id` verilmez (tasarım dosyalarındaki `footer#iletisim`, Kayıt ve İletişim sayfasındaki `#iletisim` bölümüyle çakışır).

## Panel davranışı (ders ve medrese)

- Açılış: karttaki başlık, "Detaylar" veya "Medreseyi İncele". Adres `?ders=<kısa-ad>` / `?medrese=<kısa-ad>` olur
  (`router.push`, kaydırma konumu korunur). Doğrudan bu adresle gelen ziyaretçi sayfayı panel açık görür.
- Kapanış: × (`aria-label="Kapat"`), arka plan, `Esc`, tarayıcının geri tuşu. Kapanınca odak açan öğeye döner.
- Masaüstünde sağdan (RTL'de soldan), telefonda alttan açılır. Panel kendi içinde kayar; arkadaki sayfa kaymaz.
- Bilinmeyen kısa adla gelinirse panel açılmaz, parametre sessizce silinir.

## Bağlantı biçimleri

| Eylem | Biçim |
|---|---|
| Ara | `tel:+90XXXXXXXXXX` (numara panelde `+90` ile saklanır, görüntüde `0 (5XX) XXX XX XX`) |
| WhatsApp | `https://wa.me/90XXXXXXXXXX?text=<encodeURIComponent(mesaj)>` — artı ve baştaki sıfır olmadan |
| Haritada aç | `/api/harita/<medrese-kısa-adı>` (yeni sekme, `rel="nofollow noopener"`) |
| Takvime ekle | `/api/takvim/ders-<kısa-ad>.ics` |
| Takvime abone ol | `webcal://<alan>/api/takvim/tumu.ics` (yanında "bağlantıyı kopyala" seçeneği) |
| Paylaş | `navigator.share` varsa onu kullanır; yoksa bağlantıyı panoya kopyalar ve "Bağlantı kopyalandı" bildirir |

Hazır WhatsApp mesajları dil dosyasından gelir ve seçili dildedir (`whatsapp.*`). Kayıt mesajı:
"Merhaba, {program} için kayıt olmak istiyorum. Bölgem: {bolge}." (`{program}` = programın sekme adı, `{bolge}` = seçili bölgenin adı;
iletişim noktasının `messageTemplate` alanı da aynı iki değişkeni kullanır). Ders sorusu (`whatsapp.lesson`): "Merhaba, {lesson} ({when})
hakkında bilgi almak istiyorum." Medrese (`whatsapp.madrasa`): "Merhaba, {madrasa} hakkında bilgi almak istiyorum." İlçe (`whatsapp.district`)
ve genel hat (`whatsapp.general`) mesajları da aynı dosyadadır.

## Ortak hesaplar (tek fonksiyon, her yerde aynı)

- **Kayıt durumu** (`lib/kayit.ts` → `isOpen(program, now)`): `status === 'open'` **ve** `now <= deadline`. Ana gösterimdeki hap,
  ana sayfa kayıt kartı ve Kayıt ve İletişim sayfası yalnızca bu fonksiyonu kullanır. Hap: `order` sırasına göre `isOpen` olan **ilk**
  program ("Kur'an-ı Kerim kayıtları açık"); hiçbiri açık değilse hap gizlenir. `isOpen` değilse ana sayfada rozet "Kayıtlar kapandı"
  (geri sayım gizli), Kayıt ve İletişim'de "Kayıtlar kapalı" (program yine seçilebilir).
- **Yer etiketi** (`lib/yer.ts` → `placeLabel(ders)`): dersin `placeText` alanı doluysa o metin ("Malatya geneli"); değilse medrese adı +
  " · " + ilçe adı. Medrese adı ilçe adını zaten içeriyorsa (Türkçe duyarsız karşılaştırma) yalnızca ad yazılır: "Vakıf Merkezi · Battalgazi",
  "Gençlik Medresesi · Yeşilyurt", "Yeşilyurt Medresesi", "Hekimhan Ders Halkası". Medresesi boş ders → yalnızca `placeText`.
- **Sıralama** (`lib/ders-takvimi.ts`): oturumlar tarih → saat → başlık (`Intl.Collator('tr')`); dönemlik programlar başlangıç tarihine göre.

## Tarih ve saat

- Tüm hesaplar `Europe/Istanbul` saat dilimindedir (sunucu UTC olsa bile).
- Saat biçimi tasarımdaki gibidir: derslerde "19.30" (nokta), namaz vakitlerinde "17:40" (iki nokta).
- Tarih: "27 Ekim 2026, Salı", kısa "27 Ekim", rozet "27 / Ekim". `Intl.DateTimeFormat` ile; Zazaca (`zza`) için Türkçe biçim kullanılır.
- Arapçada rakamlar Latin (0–9) kalır (`11-acik-kararlar.md`).

## Yer tutucu ve boş içerik

- Köşeli parantezli değerler (`[Telefon]`) seed verisinde durur; panelden doldurulur. Kodda sabit yer tutucu yazılmaz.
- Bir alan boşsa ilgili satır/düğme gizlenir (ör. telefon yoksa "Ara" düğmesi çıkmaz); boş başlık veya "undefined" görünmez.
- Panelden gelen uzun metin, eksik görsel veya sınır dışı değer düzeni bozmaz: satır kesme, `overflow-wrap`, ölçülü görsel kutusu ve tasarımdaki
  yedekler (`12-yonetim-paneli.md` → "Dayanıklı gösterim").
- Çevirisi eksik içerikte Türkçe gösterilir ve içerik bloğunun başında küçük not çıkar: "Bu içerik henüz çevrilmedi."

## SEO ve paylaşım

- Her sayfada `<title>` "Sayfa · Niyazi Mısri Kültür Vakfı", açıklama (plugin-seo alanından, yoksa sayfanın giriş metni, o da yoksa Site
  ayarları → `meta.description`), `canonical`, beş dil için `hreflang` (+ `x-default` → `/tr`), Open Graph görseli (kaydın SEO görseli, yoksa
  sayfanın başlık görseli, yoksa Görünüm ve düzen → `shareImage`; her zaman görselin `og` boyutu, 1200 × 630 JPEG). Simgeler
  `/simge/<ad>?v=<sürüm>` (`32.png`, `180.png`, `192.png`, `512.png`, `maskable-512.png`; Görünüm ve düzen → `appIcon`).
- Yapısal veri: ana sayfada `Organization` (ad, logo, sosyal bağlantılar; adres yalnızca şehir/ilçe), duyuru ayrıntısında `NewsArticle`,
  Kayıt ve İletişim'de `FAQPage`, iç sayfalarda `BreadcrumbList`.
- `sitemap.xml` dil başına; çevirisi olmayan içerik o dilin haritasına girmez; yayındaki Sayfalar kayıtları da girer. `robots.txt` `/admin`
  ve `/api/` dışlar.

## Taslak önizleme

Yalnızca panelin taslak kipinde (`/api/onizleme`; `12-yonetim-paneli.md` → "Canlı önizleme"): sayfalar taslak veriyle çizilir, sayfanın alt
köşesinde sabit "Taslak önizleme · Çık" hapı görünür (telefonda sekme çubuğunun üstünde; düzeni kaydırmaz) ve panel her otomatik kayıtta
sayfayı tazeler. Ziyaretçi bu kipe giremez; taslak kipi kapalıyken bu parçalar hiç çizilmez.
