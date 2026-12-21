# 04.04 · Programlar · `/[dil]/programlar` (+ ders paneli `?ders=`)

**Tasarım:** `design/ekranlar/{masaustu,telefon}/Programlar.html`, `Programlar-Ders-Paneli.html`;
`design/goruntuler/masaustu/Programlar.jpg`, `Programlar--liste-gorunumu-*.jpg`, `Programlar-Ders-Paneli*.jpg`; telefon karşılıkları.
**Veri:** Dersler, Takvim notları, Medreseler (ad, ilçe, ilk fotoğraf).

## Bölümler

1. **Sayfa başlığı** (`.phero` + `.bg-prog`, görsel Görünüm ve düzen → `pageImages.programsHero`, seed'de `hero-mavi.webp`): yol "Ana Sayfa › Programlar", eyebrow "DERSLER VE PROGRAMLAR",
   başlık "Programlar", giriş "Malatya'nın merkez, ilçe ve köylerinde düzenlenen haftalık, aylık ve dönemlik derslerimizi inceleyin;
   size en uygun dersi bulun."
2. **Filtre çubuğu** (`.pbar`): dönem **Haftalık · Aylık · Dönemlik** (`.seg`), tür çipleri **Tümü · Umumi · Mahalle / Cemaat ·
   Gençlik / Öğrenci · Kur'an-ı Kerim**, sağda ilçe seçimi (`<select>`: "Tüm ilçeler" + 13 ilçe). Telefonda çipler yatay kaydırılır.
3. **Program alanı** (`.sec.dark`): üstte bilgi satırı (takvim simgesi + "26 Ekim – 1 Kasım 2026 haftası · Malatya geneli" /
   "Kasım 2026 aylık programları" / "2026–2027 eğitim dönemi") ve sağda **Takvim · Liste** görünüm seçimi (`.vsw`, yalnızca haftalıkta
   anlamlı; telefonda gizli).
   - **Takvim görünümü** (haftalık + Takvim; masaüstü): 7 gün sütunu (Pazartesi 26 Ekim … Pazar 1 Kasım). Bugün vurgulu (`.today`).
     Her derste tür etiketi (renkli), saat, başlık, yer; tıklanınca panel. Dersi olmayan gün: "Bu gün için ders yok".
     **Gün notu** olan günde (Takvim notları) başlıkta not kutusu: "CUMHURİYET BAYRAMI · Mahalle dersleri cuma gününe alındı".
     Altta tür lejantı (Umumi ders · Mahalle / cemaat · Gençlik / öğrenci · Kur'an-ı Kerim).
   - **Liste görünümü** (Liste seçiliyse ya da Aylık/Dönemlik): satırlar (`.prow`): tarih rozeti, görsel, tür etiketi, başlık,
     yer ve "Gün · saat", **Ayrıntılar** (panel) ve **Takvime ekle**. Haftalıkta haftanın oturumları, aylıkta bugünden itibaren
     60 gün içindeki aylık dersler, dönemlikte bitmemiş dönemlik programlar (başlangıca göre).
   - **Telefon ajandası** (≤700 px, haftalık): gün çipleri **Tümü · Pzt · Sal · Çar · Per · Cum · Cmt · Paz**. "Tümü"de yalnızca **dersi olan
     günler** listelenir (gün başlığı + dersler "19.30 · Mahalle Dersi · başlık · yer"; o günün notu varsa başlığın altında). Tek gün
     seçilince o günün başlığı, varsa notu ve dersleri; ders yoksa not (varsa) ve "Seçtiğiniz gün için ders bulunmuyor."
   - Boş sonuç: "Bu seçimde program bulunmuyor. Başka bir dönem veya ders türü seçebilirsiniz."
4. **Takvim bandı** (`.band`): "Programı takviminize ekleyin · Takvime abone olun; ders değişiklikleri telefonunuzun takvimine
   kendiliğinden yansısın." **Takvime Abone Ol** (webcal, `tumu.ics`) · **Programlara Başvur** (`/kayit-ve-iletisim#kayit`). Düğmelerin altında küçük **Bağlantıyı kopyala** metin bağlantısı (`https://…/api/takvim/tumu.ics`); ana sayfadaki takvim bandında da aynı bağlantı vardır (ortak `TakvimBandi`).
5. Ortak haberdar olun kutusu ve alt bilgi.

## Ders paneli (`?ders=<kısa-ad>`)

Masaüstünde sağdan 500 px, telefonda alttan. İçerik:

- Üstte görsel (dersin görseli, yoksa medresenin ilk fotoğrafı), kapat düğmesi, telefonda tutamaç.
- Tür etiketi, başlık (h2).
- Satırlar: **Tarih** "27 Ekim · Salı · 20.00" (haftalık derste sıradaki oturum; değişiklik notu varsa yanında, ör. "29 Ekim yerine") ·
  **Yer** "Vakıf Merkezi · Battalgazi" · **Okunan eser** "Sözler · Yirmi Üçüncü Söz" · **Dersi veren** (yalnızca alan doluysa).
- Not: "Ders hakkında bilgi almak için WhatsApp hattımızdan yazabilirsiniz."
- Eylemler: **Takvime ekle** (birincil eylem, koyu; tek oturum .ics) · **Haritada aç** (medresenin konumu varsa) · **WhatsApp'tan sor**
  (medresenin WhatsApp'ı, yoksa genel hat; hazır mesajla) · **Paylaş** (panel adresi).

## Filtreler ve adres

- Filtreler adrese yazılır: `?donem=haftalik|aylik|donemlik`, `?tur=umumi|mahalle|genclik|kuran`, `?ilce=<ilçe>`, `?gorunum=liste`,
  telefonda `?gun=pzt…paz`. Varsayılanlar adrese yazılmaz. Filtre değişimi `router.replace` ile (geçmişe kayıt eklemez);
  panel açılışı `router.push` ile.
- Alt bilgideki "Kur'an-ı Kerim" ve "Gençlik ve Öğrenci" bağlantıları `?tur=` ile gelir.
- İlçe filtresi dersin medresesinin ilçesine göre uygulanır. `placeText` dolu dersler ("Malatya geneli" yazan dönemlik programlar gibi)
  yer olarak bu metni gösterir ama filtrede yine medresesinin ilçesine göre davranır. Medresesi boş bırakılmış ders (alan isteğe bağlıdır;
  seed'de yoktur) yalnızca "Tüm ilçeler"de görünür.

## Oturum hesabı (`lib/ders-takvimi.ts`)

Sayfa tüm aktif dersleri ve önümüzdeki 8 haftanın takvim notlarını taşır; oturumlar sunucuda ve istemcide **aynı saf fonksiyonla** hesaplanır.

1. Hafta: `Europe/Istanbul` saatine göre bu haftanın pazartesisi 00.00 – pazarı 23.59.
2. **Haftalık** ders (`period = haftalik`, `day`, `time`): haftanın ilgili gününe bir oturum üretir.
3. Dersin **istisnaları** uygulanır: `cancelled` → o tarihteki oturum çıkar; `moved` → o tarihteki oturum `newDate` / `newTime` değerine
   taşınır. İstisnanın `note` metni (ör. "29 Ekim yerine") **yalnızca ders panelinin Tarih satırında** görünür; takvim, liste, ajanda ve
   kartlarda gösterilmez (tasarımda o günün takvim notu bu bilgiyi verir).
4. **Aylık** ders (`period = aylik`, `date`, `time`): o tarihte tek oturum.
5. **Dönemlik** program (`period = donemlik`, `startDate`, `endDate?`, `timeText`, `durationText`): takvimde gün sütununa girmez; listede
   başlangıç tarihi rozetiyle, zaman olarak `timeText` ("Hafta sonları"), açıklama olarak `durationText` ("12 hafta") görünür.
6. **Takvim notu** (`date`, `title`, `description`): o günün başlığına not kutusu ekler; dersleri kendisi silmez (silinecek dersler için
   istisna girilir).
7. Geçmiş oturumlar: haftalık takvimde görünür (o haftanın parçasıdır) ama "sıradaki" listelerinde (ana sayfa, Medreseler "Bu hafta",
   yaklaşan etkinlikler) gösterilmez.
8. Sıralama: tarih → saat → başlık (`Intl.Collator('tr')`); dönemlik programlar başlangıç tarihine göre.

Bu fonksiyon için birim testleri zorunludur (hafta sınırları, pazar gecesi, istisna, taşınan oturumun başka haftaya geçmesi, yaz saati yok —
Türkiye UTC+3 sabit).

## Kabul ölçütleri

- [ ] Takvim ve liste görünümleri tasarımla aynı; bugünün sütunu vurgulu; gün notu doğru günde.
- [ ] Dönem, tür, ilçe filtreleri birlikte çalışır ve adrese yazılır; adresle gelince aynı görünüm açılır.
- [ ] `?ders=` ile gelince panel açık gelir; geri tuşu paneli kapatır; panel bilgileri doğru oturumu gösterir.
- [ ] Taşınan ders yeni gününde görünür (seed: Hekimhan dersi 29 Ekim perşembe yerine 30 Ekim cuma 19.30); panelin Tarih satırında
      "29 Ekim yerine" notu var, takvim kartında yok; iptal edilen ders hiç görünmez.
- [ ] Telefon ajandasında "Tümü" dersi olmayan günleri listelemez; tek gün seçilince notu ve boş durum metni görünür.
- [ ] Takvime ekle tek oturumluk geçerli bir .ics indirir; Takvime abone ol `webcal://…/api/takvim/tumu.ics` açar.
- [ ] Telefonda ajanda ve gün çipleri çalışır; takvim görünümü telefonda gösterilmez.
