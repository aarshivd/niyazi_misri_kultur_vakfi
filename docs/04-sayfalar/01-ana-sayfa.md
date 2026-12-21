# 04.01 · Ana sayfa · `/[dil]`

**Tasarım:** `design/referans/ana-sayfa-masaustu.jpg`, `design/referans/ana-sayfa-telefon.jpg` (onaylı görseller),
`design/ekranlar/masaustu/Ana-Sayfa.html`, `design/ekranlar/telefon/Ana-Sayfa.html`, `design/goruntuler/*/Ana-Sayfa-*.jpg`.
Ana sayfa onaylı görsellerin aynısıdır; kararlarla değişen öğeler `design/README.md` → "Referanstan farklar".

Bölümler **öntanımlı sırasıyla** aşağıdadır. Her bölümün kimliği (`id`) sayfa içi bağlantılar için kullanılır ve sıradan bağımsızdır.
Ana gösterimden sonraki yedi bölümün (2–8) sırası ve görünürlüğü Görünüm ve düzen → `homeSections`'tan gelir; ana gösterimden sonraki ilk
görünür bölüm `.after-hero` düzenini alır ve ana gösterimin alt geçişi (`--hero-fade`) onun zeminine bağlanır. Kurallar:
`12-yonetim-paneli.md` → "Ana sayfa bölümleri". Görsel testler öntanımlı sırayla yapılır.

## 1. Ana gösterim (`.hero`)

- Arka plan: `hero-malatya.webp` (panelde Görünüm ve düzen → `hero`: görsel, konum, örtü koyuluğu), soldan koyulaşan örtü (`--hero-overlay-k`;
  60 = tasarım). Yükseklik görseldeki gibi; görsel `priority`.
- Üstte hap biçimli duyuru: "Kur'an-ı Kerim kayıtları açık" (`home.hero.pill`, `{program}` = sekme adı) + "Başvur" →
  `/kayit-ve-iletisim?program=<key>#kayit`. Kaynak: `order` sırasına göre `isOpen` olan ilk kayıt programı (`00-ortak-bilesenler.md` →
  "Ortak hesaplar"); açık program yoksa gizli.
- Eyebrow "RİSALE-İ NUR HİZMETİNDE", başlık "İlim, Ahlak ve **Hizmet**" ("Hizmet" altın), giriş metni
  "Malatya'da, Risale-i Nur'un insanlığa sunduğu manevi değerleri yaşatmak, yaymak ve gelecek nesillere aktarmak için çalışıyoruz."
- Düğmeler: **Vakfımızı Tanıyın →** (`/vakfimiz`), **▶ Tanıtım Filmi** (video penceresi; Site ayarları `promoVideo` boşsa gizli).
- Sağda (masaüstü) cam kart: **günün vecizesi** — Günün sözleri'nden türü "vecize" olan ve `showInHero` işaretli kayıt
  (`docs/06` → seçim kuralı). Örnek: "Derman arardım derdime, derdim bana derman imiş." — Niyâzî-i Mısrî · "Günün vecizesi".
  Vecizenin seçili dilde çevirisi yoksa (ör. Arapça) kartta günün **ayeti** gösterilir: Arapça metin + kaynak, etiket "Günün ayeti"
  (`home.hero.ayahLabel`; Arapçada "آية اليوم", `design/ekranlar/telefon/Arapca-Ana-Sayfa.html`). Telefonda kart gösterilmez (onaylı telefon görseli gibi).
- Altta dört hizmet kısayolu (cam şerit): Risale-i Nur Dersleri (Umumi, mahalle ve gençlik dersleri → `/programlar`),
  Kur'an-ı Kerim (Yüzüne okuma ve tecvid eğitimi → `/kayit-ve-iletisim?program=kuran#kayit`), Medreseler (Malatya genelinde ders mekânları → `/medreseler`),
  Gençlik ve Öğrenci (Lise ve üniversite programları → `/kayit-ve-iletisim?program=universite#kayit`). Telefonda yatay kaydırılır.

## 2. Risale-i Nur tanıtımı · `#risale` (`.sec.dark.rn`)

- Eyebrow "RİSALE-İ NUR KÜLLİYATI", başlık "Asrın idrakine hitap eden bir iman tefsiri", giriş metni ve üç madde
  (Haftalık derslerde birlikte okuma ve müzakere · Yeni başlayanlar için rehberli okuma halkaları · Gençlere ve ailelere özel sohbet programları).
- Düğmeler: **Risale-i Nur'u Tanıyın** (`/risale-i-nur`), **Bir Derse Katılın** (`/programlar`).
- Sağda kütüphane görseli (`pageImages.risaleImage`) üzerinde beş eser cildi (`.books`): Eser tanıtımları'ndan `showOnHome` işaretli ilk 5 (sıraya göre),
  cilt rengi eserin `coverColor` alanından. Eser adları metin olarak yazılır (görsel değil).

## 3. Kayıtlar ve duyurular · `#kayit` (`.sec.light`)

- Başlık "Kayıtlar ve Duyurular", giriş: "Kur'an-ı Kerim eğitimi, lise ve üniversite programlarına kayıtlar WhatsApp veya telefonla
  yapılır; dönem duyurularını buradan takip edin."
- **Kayıt kartı** (sol, geniş): üstte program görseli ve damga (programın `stamp` alanı: "Müftülük iş birliğiyle", "2026–2027 dönemi",
  "Veli onayıyla"); sekmeler **Kur'an-ı Kerim · Üniversite · Lise** (Kayıt programları, `order` alanına göre). Seçili programın:
  durum rozeti (`statusText`, `statusTone`), başlık, alt başlık, **geri sayım** (son başvuru tarihinin günü − bugünün günü, İstanbul takvim günü olarak: 27 Ekim → 15 Kasım = "19 gün";
  0 ise "Son gün"; program `isOpen` değilse — durumu kapalı ya da son başvuru anı geçmiş — rozet "Kayıtlar kapandı" olur ve geri sayım gizlenir), "Son başvuru · 15 Kasım 2026 Pazar, saat 23.59",
  üç adım (1 WhatsApp veya telefon · 2 Tanışma görüşmesi · 3 Kesin kayıt), düğmeler **WhatsApp ile Kayıt** ve **Ara**,
  bağlantı "Bölgenize göre iletişim bilgileri" (`/kayit-ve-iletisim?program=<key>#kayit`), alt not (programın `registrationNote`).
  Düğmeler programın **varsayılan iletişim noktasını** kullanır (merkez sorumlusu); hazır mesaj bölge olarak "Merkez"i yazar.
- **Son duyurular** (sağ, cam kart): "Son Duyurular" + "Tümü →" (`/duyurular`). Son 4 yayımlanmış duyuru; her satırda tarih rozeti,
  kategori etiketi (KAYIT, DUYURU, HABER, FAALİYET, ETKİNLİK) ve başlık → duyuru ayrıntısı.

## 4. Haftalık program · `#dersler` (`.sec.dark`)

- Başlık "Haftalık Ders Programı", giriş "Malatya'nın merkez, ilçe ve köylerinde düzenlenen umumi, mahalle ve gençlik derslerini
  takip edin; size en yakın dersi bulun."
- Sağda dönem seçimi **Haftalık · Aylık · Dönemlik**; altında tür çipleri **Tümü · Umumi · Mahalle / Cemaat · Gençlik / Öğrenci · Kur'an-ı Kerim**.
- Bilgi satırı: haftalıkta "26 Ekim – 1 Kasım 2026 haftası · Malatya geneli" (bu haftanın pazartesi–pazar aralığı), aylıkta
  "Kasım 2026 aylık programları", dönemlikte Site ayarları `educationTerm` + " eğitim dönemi".
- **Üç ders kartı:** seçili dönem ve türde, bugünden sonraki ilk üç oturum (geçmiş saatler elenir; iptal edilenler çıkmaz, taşınanlar
  yeni gününde). Kart: fotoğraf (medresenin ilk fotoğrafı veya dersin görseli), tarih rozeti, tür etiketi, başlık, yer
  ("Vakıf Merkezi · Battalgazi"), gün ve saat ("Salı · 20.00"), **Detaylar** (→ `/programlar?ders=<kısa-ad>`), takvime ekle simgesi.
  Telefonda kartlar yatay satır olur (onaylı telefon görseli).
- Uygun ders yoksa: "Bu seçimde yaklaşan ders yok." + "Tüm programı görün" bağlantısı.
- "Haftanın tüm dersleri →" (`/programlar`).
- Alttaki geniş kart: "Tüm Program Takvimine Göz Atın · Haftalık, aylık ve dönemlik dersleri ilçe ilçe inceleyin, hatırlatma alın."
  Düğmeler **Program Takvimi** (`/programlar`) ve **Takvime Abone Ol** (webcal).

## 5. Faaliyet alanlarımız · `#hizmetler` (`.sec.light`)

- Başlık "Faaliyet Alanlarımız", giriş "Toplumun her kesimine ulaşan çalışmalarımızla ilim, ahlak ve hizmet yolunda ilerliyoruz."
  + "Tüm Hizmetler →" (`/vakfimiz#neler`).
- Beş kart (görsel + başlık + tek cümle + "Detaylı Bilgi"): Risale-i Nur Dersleri → `/programlar` · Kur'an-ı Kerim ("Yüzüne okuma ve tecvid;
  müftülük iş birliğiyle.") → kayıt sayfası (program=kuran) · Medreseler → `/medreseler` · Gençlik ve Öğrenci → kayıt sayfası (program=universite) ·
  Kültür ve Sohbet → `/duyurular?kategori=etkinlik`. Kartlar Vakfımız sayfasının "Neler yapıyoruz" listesinden ilk beşini kullanır
  (aynı kayıt, kısa açıklama alanı).
- **Vakıf Tanıtım Filmi** kartı (`#film`): oynatma düğmesi, başlık, "Niyazi Mısri Kültür Vakfı'nı daha yakından tanımak için tanıtım filmimizi izleyin."
  ve vecize "Ben taşrada arar idim, / ol cân içinde cân imiş." — Niyâzî-i Mısrî. Film bağlantısı boşsa oynatma düğmesi gizlenir, vecize kalır.

## 6. Medreselerimiz · `#medreseler` (`.sec.med`)

- Sol: **Malatya haritası** (13 ilçe; "MALATYA · 13 İLÇE", "Haritada ilçeye dokunun"); medresesi olan ilçelerde nokta; lejant
  "Medrese ve ders mekânı"; kaynak "Harita verisi: geoBoundaries (CC BY 4.0)". İlçeye tıklamak o ilçeyi seçer, tekrar tıklamak kaldırır.
- Sağ: başlık "Medreselerimiz", giriş "Merkezden köylere ders ve sohbet mekânlarımız. İlçenizi seçin, size en yakın medreseyi bulun."
- **Bana en yakın medreseyi bul** düğmesi: konum izni ister, `/api/en-yakin`'e gönderir, sonucu `sessionStorage`'a yazar ve
  `/medreseler?yakin=1` sayfasına gider; orada liste yakınlığa göre sıralı açılır (`05-medreseler.md`). Konum reddedilirse düğmenin altında
  kısa açıklama: "Konum izni verilmedi; ilçenizi seçerek arayabilirsiniz."
- İlçe çipleri: Tümü + 13 ilçe (alfabetik). Liste: "Tümü"de ilk 3 medrese (`order` alanına göre), ilçe seçiliyse o ilçenin tüm medreseleri.
  Medrese satırı: ad (→ `/medreseler?medrese=<kısa-ad>`), "[Mahalle] Mah. · İlçe", hizmet etiketi + öne çıkan zaman,
  **Haritada aç · Ara · WhatsApp**.
- İlçede medrese yoksa: "<İlçe> için ders programı hazırlanıyor. Bilgi almak için bize yazın." + WhatsApp bağlantısı (genel hat).
- "Tüm Medreseler →" (`/medreseler`).

## 7. Faaliyet akışı · `#akis` (`.sec.flow`)

- Başlık "Faaliyet Akışı", eyebrow "HİZMET GÜNLÜĞÜ", giriş "Malatya'nın dört bir yanında süren hizmetlerimizden son kareler."
  + "Tüm Faaliyetler →" (`/duyurular?kategori=faaliyet`).
- Dört kart: kategorisi **Faaliyet** veya **Haber** olan ve kapak görseli bulunan son 4 duyuru. Üstte ay ve yıl ("EKİM 2026"),
  zaman çizgisi noktası, görsel, başlık, özet; karta tıklayınca duyuru ayrıntısı. Telefonda yatay kaydırılır.

## 8. Ayet, hadis, vecize ve namaz vakitleri · `#vecize` (`.sec.dark.vz`)

- Başlık (ekran okuyucu için görünmez değil, tasarımdaki gibi): "Günün ayeti, hadisi ve vecizesi; namaz vakitleri".
- Sol: üç kart — **KUR'AN-I KERİM'DEN** (Arapça metin Amiri, meal, sure ve ayet), **HADİS-İ ŞERİF** (Arapça, meal, kaynak),
  **RİSALE-İ NUR'DAN** (kısa vecize, kaynak: "Bediüzzaman Said Nursî · Hutbe-i Şâmiye"). Günün sözleri'nden her türün bugüne
  atanmış kaydı; yoksa o türün en son kaydı ("Risale-i Nur'dan" kartı `showInHero` işaretli olmayan vecizeyi kullanır). Arapçada ayet ve
  hadis kartında meal satırı gösterilmez (Arapça metin zaten asıldır), kaynak Arapça yazılır. Telefonda kartlar yatay kaydırılır
  ("Ayet, hadis ve vecize arasında kaydırın").
- Sağ: **Namaz Vakitleri** kartı (`#vakitler`; telefon üst çubuğundaki vakit çipi buraya gelir): tarih ("27 Ekim 2026, Salı"), yer seçimi (Malatya · Merkez + 11 ilçe), altı vakit, sıradaki vakit
  "SIRADAKİ" etiketiyle vurgulu, altında "Akşam namazına 1 sa 12 dk kaldı" (dakikada bir güncellenir; yatsıdan sonra yarının imsakı),
  "Kaynak: Diyanet İşleri Başkanlığı" (yedek kaynak kullanılıyorsa "Kaynak: hesaplanmış vakitler (Diyanet yöntemi)").
  Seçilen yer tarayıcıda hatırlanır ve üst şerit/çip de onu kullanır.
- Vakit verisi alınamazsa kart "Vakitler şu an yüklenemedi." der; sayfa bozulmaz.

## 9. Haberdar olun ve alt bilgi

Ortak "Duyurulardan ilk siz haberdar olun" kutusu, telefonda hızlı eylemler ve ana ekrana ekle kutusu, alt bilgi
(`00-ortak-bilesenler.md`).

## Veri

| Bölüm | Kaynak |
|---|---|
| Ana gösterim | Görünüm ve düzen (`hero`), Site ayarları (`promoVideo`), Kayıt programları (açık olan), Günün sözleri (vecize) |
| Bölüm sırası ve görünürlüğü, bölüm görselleri | Görünüm ve düzen (`homeSections`, `pageImages.risaleImage`, `homeLessonsImage`, `filmImage`, `bandImage`) |
| Risale-i Nur | Eser tanıtımları (`showOnHome`) |
| Kayıtlar | Kayıt programları + varsayılan İletişim noktası; Duyurular (son 4) |
| Haftalık program | Dersler + Takvim notları + Medreseler (ad, ilçe, ilk fotoğraf) |
| Faaliyet alanları | Vakfımız sayfası → `services` (ilk 5) |
| Medreselerimiz | Medreseler (güvenli alanlar) |
| Faaliyet akışı | Duyurular (faaliyet/haber, görselli, son 4) |
| Ayet/hadis/vecize | Günün sözleri |
| Namaz vakitleri | `/api/vakitler` (istemci) |

## Kabul ölçütleri

- [ ] 1440 px'te `design/goruntuler/masaustu/Ana-Sayfa-*.jpg` ile, 390 px'te `telefon/Ana-Sayfa-*.jpg` ile bölüm sırası, düzen,
      renk ve yazı ölçüleri aynı; onaylı referans görsellerle genel görünüm aynı (yalnızca "Referanstan farklar" listesi kadar fark).
- [ ] Kayıt kartında üç sekme çalışır; WhatsApp bağlantısı programa göre doğru hazır mesajı içerir; son başvuru geçince "Kayıtlar kapandı".
- [ ] Ders kartlarında geçmiş oturum görünmez; dönem/tür seçimi kartları değiştirir; "Detaylar" ilgili ders panelini açar.
- [ ] Haritada ilçeye tıklamak listeyi filtreler; boş ilçede doğru boş durum metni çıkar.
- [ ] Sayfa kaynağında (HTML ve `__next_f` verisi dahil) hiçbir medrese koordinatı yoktur.
- [ ] Namaz vakitleri seçili yere göre değişir, seçim yenilemeden sonra hatırlanır; sıradaki vakit ve kalan süre doğrudur.
- [ ] Arapçada (`/ar`) bölümler aynalanır, Arapça yazı tipleri kullanılır; harita, saat ve rakamlar aynalanmaz.
- [ ] Telefonda alt sekme çubuğu, yapışkan üst çubuk ve vakit çipi çalışır; yatay kaydırma çubuğu oluşmaz.
- [ ] Bölüm sırası ve görünürlüğü Görünüm ve düzen'den değişince sayfa kurallara göre çizilir: ilk bölüm `.after-hero` boşluğunu alır,
      `vecize` kapalıyken vakit çipi bağlantısızdır, kimlikler değişmez (uçtan uca test, `12-yonetim-paneli.md`).
