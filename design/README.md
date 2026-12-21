# design/ · Onaylanmış tasarım

Bu klasör sitenin onaylanmış görünümüdür. **Yeni tasarım üretilmez**; her ekran buradaki karşılığına
birebir benzetilir. Ana sayfa, `referans/` klasöründeki iki onaylı görselin aynısıdır; yalnızca sonradan
alınan kararlar (aşağıdaki "Referanstan farklar" listesi) işlenmiştir. Diğer sayfaların ayrıntılı tasarımı
`ekranlar/` ve `goruntuler/` klasörlerindedir.

## Doğruluk sırası

Bir konuda iki kaynak çelişirse yukarıdaki kazanır:

1. `docs/` içindeki kararlar ve sayfa belgeleri (`docs/00-genel-bakis.md` → "Kesinleşen kararlar")
2. `referans/` · ana sayfanın genel görünümü ve havası (onaylı görseller)
3. `ekranlar/*.html` · her ekranın yapısı, metinleri, bölüm sırası (statik HTML anlık görüntüsü)
4. `reference.css` · renk, ölçü, boşluk, gölge, kırılım değerleri
5. `goruntuler/*.jpg` · görsel karşılaştırma için ekran görüntüleri
6. `kaynak/` · tasarım aracının kaynak dosyaları (etkileşim mantığı burada okunabilir; çalıştırılmaz)

## Klasörler

| Klasör / dosya | İçerik |
|---|---|
| `referans/ana-sayfa-masaustu.jpg`, `referans/ana-sayfa-telefon.jpg` | Kullanıcının onayladığı iki ana sayfa görseli (masaüstü uzun sayfa, altı telefon ekranı). |
| `ekranlar/masaustu/*.html` (1440 px), `ekranlar/telefon/*.html` (390 px) | Her ekranın statik HTML kopyası; `reference.css` ile açılır. Tarayıcıda açın; yazı tipleri için internet gerekir. |
| `goruntuler/masaustu/*.jpg` (1440 genişlik, 1800 px dilimler), `goruntuler/telefon/*.jpg` (2x: 780 genişlik, 1688 px dilimler) | Ekran görüntüleri. Uzun sayfalar `-01`, `-02`… diye dilimlenmiştir. `--panel-tam` dosyaları açık panelin tamamıdır. |
| `reference.css` | Tasarımın stil dosyası (yalnızca kullanılan kurallar). Değerlerin kaynağıdır; üretime kopyalanmaz. |
| `tokens.json` | Renk, yazı, ölçü ve kırılım belirteçlerinin okunur listesi. |
| `tailwind-theme.css` | Aynı belirteçlerin Tailwind v4 `@theme` karşılığı; projeye kopyalanır. |
| `temalar.css` | Panelden seçilebilen hazır temaların (Zümrüt, Lacivert, Kömür) ve ana gösterim tonlarının (Gün batımı, Mavi saat) CSS belirteçleri; projeye kopyalanır (`docs/03-tasarim-sistemi.md` → "Temalar ve ana gösterim tonu"). |
| `goruntuler/temalar/` | Tema ve ton birleşimlerinin önizleme görüntüleri (`masaustu--<tema>-<ton>.jpg` 720 px genişlik, `telefon--<tema>-<ton>.jpg`). Panelde tema seçim kartlarında ve tema matrisi incelemesinde kullanılır; görsel karşılaştırma testine girmez. |
| `kaynak/` | `Main.src.html` (kabuk, ana sayfa bölümleri ve etkileşim betiği), `pages/*.html` (iç sayfalar), `pages.css`, `ar.json` (Arapça örnek metinler), `build.py`. |

Öntanımlı tema **Zümrüt**, ana gösterim tonu **gün batımı**dır (`.site.t-zumrut.h-gunbatimi`); ekranlar, görüntüler ve görsel testler bu
birleşimledir. Yönetici panelden hazır temalardan birini seçebilir: `reference.css`'teki `t-lacivert`, `t-komur` ve `h-mavisaat` kuralları
üretimde `temalar.css` belirteçleri olarak uygulanır (yalnızca koyu zemin tonları ve söz kartının camı değişir; ana gösterim görseli tondan
bağımsız seçilir). Yeni tema veya serbest renk yoktur.

## Ekran listesi

| Sayfa | Masaüstü | Telefon | Not |
|---|---|---|---|
| Ana sayfa | `Ana-Sayfa` | `Ana-Sayfa`, `Menu` | Telefon menüsü alttan açılır. Masaüstünde ayrıca `Ana-Sayfa--dil-secici-acik.jpg`. |
| Ana sayfa (Arapça, sağdan sola örneği) | — | `Arapca-Ana-Sayfa`, `Arapca-Menu` | Yalnızca yön ve yazı tipi örneğidir; Arapça ana sayfa Türkçe ana sayfayla aynı bölümlerden oluşur (aynalanmış). |
| Vakfımız | `Vakfimiz` | `Vakfimiz` | |
| Risale-i Nur | `Risale-i-Nur` | `Risale-i-Nur` | Telefonda açık durum: `Risale-i-Nur--acik-durum-*.jpg` ("Hayatından" ve "Tüm tarihçeyi göster" açılmış). |
| Programlar | `Programlar` | `Programlar` | Masaüstü liste görünümü: `Programlar--liste-gorunumu-*.jpg`. |
| Programlar · ders paneli | `Programlar-Ders-Paneli` | `Programlar-Ders-Paneli` | Masaüstünde sağdan, telefonda alttan açılır. |
| Medreseler | `Medreseler` | `Medreseler` | |
| Medreseler · medrese paneli | `Medreseler-Medrese-Paneli` | `Medreseler-Medrese-Paneli` | Medresenin ayrı sayfası yoktur; ayrıntı bu paneldedir. |
| Duyurular | `Duyurular` | `Duyurular` | |
| Duyuru ayrıntısı | `Duyuru-Ayrintisi` | `Duyuru-Ayrintisi` | Ayrı sayfadır (`/[dil]/duyurular/[duyuru]`). |
| Kayıt ve İletişim | `Kayit-ve-Iletisim` | `Kayit-ve-Iletisim` | Lise + Darende seçili durum: `Kayit-ve-Iletisim--lise-darende.jpg`. |

Yasal sayfalar, 404 ve arama penceresi için ayrı ekran yoktur; mevcut bileşenlerle kurulur
(bkz. `docs/04-sayfalar/08-yasal-ve-hata-sayfalari.md`, `docs/04-sayfalar/00-ortak-bilesenler.md`).

## Referanstan farklar (kararlarla değişenler)

Onaylı görsellerde bulunan ama sonraki kararlarla değişen öğeler. `ekranlar/` bu değişiklikleri zaten içerir;
referans görsele bakarken bunları uygulamayın:

| Referans görselde | Sitede |
|---|---|
| "Ön Başvuru Yap" düğmesi, ön başvuru formu, KVKK onay kutusu | "WhatsApp ile Kayıt" ve "Ara" düğmeleri. Sitede hiç form yok. |
| Kayıt adımları "Ön başvuru → Görüşme → Kesin kayıt" | "WhatsApp veya telefon → Tanışma görüşmesi → Kesin kayıt" |
| Üst menüde ayrı "İletişim", telefonda "Kayıt ve Duyuru" / "İletişim" / "Namaz Vakitleri" | Tek sayfa: **Kayıt ve İletişim**. Menü: Ana Sayfa, Vakfımız, Risale-i Nur, Programlar, Medreseler, Duyurular, Kayıt ve İletişim + dil seçimi. |
| Üst çubukta "Ön Kayıt" | "Kayıt Ol" düğmesi ve dil seçici (TR · EN · AR · KU · ZZA) |
| "Duyurulardan ilk siz haberdar olun" kutusunda e-posta alanı ve onay kutusu | WhatsApp kanalı ve "Bildirimleri Aç". E-posta bülteni ve SMS yok. |
| Medrese kartlarında açık adres ("[Açık adres], Battalgazi / Malatya") | Yalnızca "[Mahalle] Mah. · İlçe". Tam konum yalnızca "Haritada aç" ile haritalar uygulamasında. |
| Telefon menüsünde "Yol tarifi" | "Haritada aç" |
| Duyuru kategorileri "PROGRAM", "GENÇLİK" | Beş kategori: Duyuru, Kayıt, Etkinlik, Haber, Faaliyet |
| Alt bilgide "Video ve Galeri", "Açık Rıza Metni" | Ayrı galeri yok; yasal bağlantılar: KVKK Aydınlatma Metni, Çerez Politikası, Künye |
| İnsan figürlü fotoğraflar (sohbet halkası, gençlik buluşması, salon) | Mekân, kitap, şehir ve manzara fotoğraflarıyla değiştirildi (`ekranlar/` ve `assets/images` güncel). Gerçek fotoğraflar panelden; hanım görünen fotoğraf kullanılmaz (`docs/05-icerik-kurallari.md`) |

## Veriye bağlı kabul edilen farklar

Ekranlar elle dizilmiş örnek veriyle çizildi; uygulama aynı seed'den **kurala göre** hesaplar. Aşağıdaki farklar görsel karşılaştırmada
düzeltilmez, raporda "veri farkı" diye geçer (yerleşim, ölçü ve satır sayısı yine aynı olmalıdır):

| Yer | Tasarımda | Uygulamada | Neden |
|---|---|---|---|
| Ana sayfa · Son Duyurular | 24, 20, 16 ve 9 Ekim duyuruları | Son 4 yayımlanmış duyuru: 26, 24, 20, 18 Ekim | Kural "son 4"; seed Duyurular sayfasıyla uyumlu |
| Ana sayfa · Faaliyet akışı | Örnek başlık ve aylar | Faaliyet/haber kategorisindeki görselli son 4 duyuru | Veri duyurulardan gelir |
| Ana sayfa · Risale-i Nur ciltleri | Elle seçilmiş tonlar | Her eserin `coverColor` değeri (`c1…c9`) | Panelden seçilir; yakın tonlar seçildi |
| Ders kartları · Dönemlik | İlk kartta örnek gün etiketi | Programın başlangıç tarihinden hesaplanan gün ("Pazar") | Hesaplanan değer |

## Bilmeniz gerekenler

- **Köşeli parantezli metinler** (`[Mahalle]`, `[Telefon]`, `[Ad Soyad]`, `[kuruluş yılı]`…) yer tutucudur.
  Kod içine yazılmaz; panelden girilen içerikten gelir. Seed verisinde aynı yer tutucular durur.
- **Örnek tarihler** (27 Ekim 2026 Salı, "26 Ekim – 1 Kasım 2026 haftası", 19 gün…) tasarım anıdır.
  Üretimde bugünün tarihine göre hesaplanır (saat dilimi `Europe/Istanbul`).
- **Fotoğraflar** (`assets/images`) onaylı görsellerden kırpılmış, düşük çözünürlüklü yer tutuculardır.
  Vakıf gerçek fotoğrafları panelden yükleyince değişir; kurallar `docs/05-icerik-kurallari.md`'de.
- **Yazı tipleri** anlık görüntülerde Google Fonts'tan yüklenir; üretimde `next/font` ile kendi sunucumuzdan
  yüklenir (Google'a istek gitmez). Görsel testler Google Fonts isteklerini `page.route` ile yakalayıp `@fontsource` paketlerindeki
  aynı yazı tiplerini verir; böylece karşılaştırma internetsiz ve her seferinde aynıdır (`docs/10-test-ve-kabul.md`).
- **Simgeler** `assets/icons/icons.svg` içindeki 53 `<symbol>`dür (`#i-arrow`, `#i-wa`…); tek tek SVG'ler
  `assets/icons/tek/` içinde. Anlık görüntülerde aynı set sayfanın içine gömülüdür.
- `ekranlar/` dosyalarındaki bağlantılar ekranlar arasında gezinir; `onClick` gibi davranışlar çalışmaz.
  Davranışlar `docs/04-sayfalar/` belgelerinde ve `kaynak/Main.src.html` betiğinde tanımlıdır.
