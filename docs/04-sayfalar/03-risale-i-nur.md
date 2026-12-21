# 04.03 · Risale-i Nur · `/[dil]/risale-i-nur`

**Tasarım:** `design/ekranlar/{masaustu,telefon}/Risale-i-Nur.html`, `design/goruntuler/*/Risale-i-Nur-*.jpg`,
telefon açık durum `design/goruntuler/telefon/Risale-i-Nur--acik-durum-*.jpg`.
**Veri:** Risale-i Nur sayfası (tekil), Eser tanıtımları.

Bu sayfa **Risale-i Nur'u ilk kez tanımak isteyenler** için bir tanıtımdır. Kitap okuma, okuma odası, lügat, sesli kitap,
indirme bağlantısı **yoktur**. Risale-i Nur'dan metin yayımlanmaz; yalnızca tanıtım ve en fazla bir-iki cümlelik, kaynak gösterilmiş
alıntı kullanılır (telif 31.12.2030'a kadar; `05-icerik-kurallari.md`).

## Bölümler

1. **Sayfa başlığı** (`.phero.split`): yol "Ana Sayfa › Risale-i Nur", eyebrow "RİSALE-İ NUR KÜLLİYATI", başlık "Risale-i Nur",
   giriş "Kur'an-ı Kerim'in iman hakikatlerini bu asrın insanının anlayacağı bir dille açıklayan eserler bütünü. Bu sayfa,
   Risale-i Nur'u ilk kez tanımak isteyenler için hazırlandı." Düğmeler **Nereden Başlamalı?** (`#baslangic`) ve
   **Bir Derse Katılın** (`/programlar`). Sağ sütunda kütüphane görseli (`.harch`; Görünüm ve düzen → `pageImages.risaleImage`, seed'de `kutuphane.webp`).
2. **Sayfa içi gezinme** (`.subnav`): Nedir? · Bediüzzaman · Tarihçe · Eserler · Nereden başlamalı? · Dersler · sağda **Bir Derse Katılın**
   (altın düğme → `/programlar`).
3. **Nedir?** `#nedir` (açık): eyebrow "RİSALE-İ NUR NEDİR?", başlık "Kur'an'ın bu asra bakan bir tefsiri", iki paragraf ve dört bilgi
   kutusu: YAZARI Bediüzzaman Said Nursî · YAZILDIĞI DÖNEM Büyük bölümü 1926–1949 · DİLİ Türkçe; bazı eserlerin aslı Arapça ·
   YÖNTEMİ Delil, temsil ve tefekkürle tahkiki iman.
4. **Ne içerir?** `#icerik` (açık): eyebrow "NE İÇERİR?", başlık "Başlıca konular", giriş, altı konu kartı: İman esasları ·
   Kur'an'ın mucizeliği · Tefekkür · İbadet ve ahlak · Teselli ve ümit · Hizmet rehberi.
5. **Bediüzzaman** `#bediuzzaman` (koyu): eyebrow "YAZARI", başlık "Bediüzzaman Said Nursî", iki paragraf; yanında "HAYATINDAN ·
   Hayatından önemli tarihler" çizelgesi (6 öğe: 1877, 1907, 1911, 1916, 1926, 1960). **Telefonda** çizelge kapalı gelir;
   "Hayatından" düğmesi (`.bio-btn`, `aria-expanded`) açar/kapatır. Masaüstünde hep açıktır.
6. **Tarihçe** `#tarihce` (açık): eyebrow "TARİHÇE", başlık "Nasıl yazıldı, nasıl yayıldı?", giriş "Elle yazılan nüshalardan matbaa
   baskılarına, Risale-i Nur'un yolculuğu." Sekiz durak: yıl aralığı + yer + başlık + kısa metin (1926 Barla · 1935–1943 Eskişehir ·
   Kastamonu · 1943–1944 Denizli · 1944–1947 Emirdağ · 1948–1949 Afyon · 1951–1952 İstanbul · 1956–1957 Külliyat · Bugün Birçok dilde).
   Masaüstünde ortada çizgi, kartlar iki yana dağılır. **Telefonda** ilk üç durak görünür; "Tüm tarihçeyi göster" / "Daha az göster"
   düğmesi (`.tl-more`) diğerlerini açar. Altında kaynak notu: "Kaynak: TDV İslâm Ansiklopedisi, "Said Nursî" ve "Risâle" maddeleri;
   Kültür ve Turizm Bakanlığı."
7. **Eserler** `#eserler` (koyu): eyebrow "ESERLER", başlık "Külliyattaki başlıca eserler", giriş "Her eserin kısa tanıtımı. Eserleri
   derslerimizde birlikte okuyoruz." Dokuz eser kartı (cilt görünümlü kapak + ad + tek cümle): Sözler, Mektubat, Lem'alar, Şuâlar,
   Asâ-yı Mûsâ, Mesnevî-i Nuriye, İşârâtü'l-İ'câz, Tarihçe-i Hayat, Lâhikalar. **Telefonda** yatay kaydırılır ("Diğer eserler için kaydırın").
   Kaynak: Eser tanıtımları (`kind = eser`, `order`).
8. **Nereden başlamalı?** `#baslangic` (açık): eyebrow "NEREDEN BAŞLAMALI?", başlık "İlk kez okuyacaklar için", giriş "Kısa ve tek başına
   okunabilen risaleler, külliyattaki yerleriyle." Beş kart; ilki büyük (`.st-feat`): Haşir Risalesi (Sözler · Onuncu Söz · "İlk adım için"),
   Gençlik Rehberi (Çeşitli risalelerden derleme · "Gençler için"), Âyetü'l-Kübrâ (Şuâlar · Yedinci Şuâ · "Derinleşmek için"),
   Hastalar Risalesi (Lem'alar · Yirmi Beşinci Lem'a · "Hastalara"), İhtiyarlar Risalesi (Lem'alar · Yirmi Altıncı Lem'a · "Yaşlılara").
   Altında öneri kutusu: "Önerimiz: İlk okumayı bir derste, birlikte yapın. Kitapları nereden edinebileceğinizi medrese sorumlularımıza
   sorabilirsiniz." + **Size En Yakın Medrese** (`/medreseler`). Kaynak: Eser tanıtımları (`kind = baslangic`).
9. **Bir derse katılın** `#dersler` (koyu): eyebrow "BİRLİKTE OKUMA", başlık "İlk adımı bir derste atın", giriş, sağda
   "Ders programı →" bağlantısı, üç adım
   (01 Birlikte okuma · 02 Müzakere · 03 Hayata yansıtma), düğmeler **Ders Programı** (`/programlar`) ve **Medreselerimiz** (`/medreseler`).
10. Ortak haberdar olun kutusu ve alt bilgi.

## Kurallar

- Bölüm çapaları: `#nedir`, `#icerik`, `#bediuzzaman`, `#tarihce`, `#eserler`, `#baslangic`, `#dersler`. Sayfa düzenindeki atlama bağlantısının hedefi `main#ana-icerik`'tir (`#icerik` ile çakışmaz).
- Bilgi kutusu, tarihçe yer çipi ve başlangıç kitle çipi simgeleri panelden seçilir (isteğe bağlı; boşsa tasarımdaki öntanımlı simge). Seed'de tasarımdaki simgeler yazılıdır.
- Telefonda "Hayatından önemli tarihler" ve "Tüm tarihçeyi göster" düğmeleri JavaScript yokken gizlenir ve içerik açık görünür (ilerleyici geliştirme: kapalı hâl yalnızca betik etkinken uygulanır).
- Lem'alar ve Şuâlar'ın bölüm sayıları kaynaklarda farklı geçtiği için **sayı verilmez**.
- Metinlerdeki tarih ve bilgiler kaynaklıdır (TDV İslâm Ansiklopedisi "Said Nursî", "Risâle"; Kültür ve Turizm Bakanlığı);
  panelde değiştirilirse kaynak notu güncellenir.
- Eser kartlarında satın alma veya indirme bağlantısı yoktur.

## Kabul ölçütleri

- [ ] Bölüm sırası ve görünüm tasarımla aynı; telefonda "Hayatından" ve "Tüm tarihçeyi göster" açılır-kapanır (`aria-expanded` doğru).
- [ ] Sayfada "Okumaya Başla", "Okuma Odası", "lügat" veya Risale-i Nur'dan uzun metin yoktur.
- [ ] Eser ve başlangıç kartları panelden yönetilir; sıra değişince sayfa yenilenir.
- [ ] Telefonda eser kartları yatay kaydırılır, sayfada yatay taşma yoktur.
