# 04.07 · Kayıt ve İletişim · `/[dil]/kayit-ve-iletisim`

**Tasarım:** `design/ekranlar/{masaustu,telefon}/Kayit-ve-Iletisim.html`; `design/goruntuler/masaustu/Kayit-ve-Iletisim-*.jpg`,
`Kayit-ve-Iletisim--lise-darende.jpg` (Lise + Darende seçili); telefon karşılıkları.
**Veri:** Kayıt programları, İletişim noktaları, Site ayarları (genel iletişim, ziyaret saatleri, SSS, sosyal medya).

> Sitede **form yoktur**. Kayıt, ziyaretçinin seçtiği program ve bölgenin sorumlusuna WhatsApp'tan yazması veya onu araması ile başlar.
> Sayfa hiçbir kişisel bilgi istemez, kaydetmez, göndermez.

## Bölümler

1. **Sayfa başlığı** (`.phero` + `.bg-ilet`, görsel Görünüm ve düzen → `pageImages.registrationHero`, seed'de `hero-malatya.webp`): yol "Ana Sayfa › Kayıt ve İletişim", eyebrow "KAYIT VE İLETİŞİM",
   başlık "Kayıt ve İletişim", giriş "Kayıtlar WhatsApp veya telefon görüşmesiyle yapılır. Programınızı ve bölgenizi seçin; size en yakın
   sorumluya doğrudan ulaşın." Düğmeler **Kayıt Ol →** (`#kayit`) ve **Genel İletişim** (`#iletisim`).
2. **Sayfa içi gezinme**: Kayıt · Genel iletişim · Sık sorulanlar · sağda **WhatsApp Hattı** (genel hat).
3. **Kayıt** `#kayit` (açık):
   - Eyebrow "KAYIT", başlık "Üç adımda kayıt", giriş "Çevrim içi form yok: kaydınızı, programınızın ve bölgenizin sorumlusuyla
     konuşarak yaparsınız." Üç adım: 1 Program ve bölgenizi seçin · 2 WhatsApp'tan yazın ya da arayın · 3 Tanışma görüşmesi, kesin kayıt.
   - **Program** seçimi (`.kopts`, radyo grubu): her program için durum rozeti ("Kayıtlar açık", "Başvurular açık", "Veli onayıyla"),
     başlık, "Son başvuru: 15 Kasım 2026 Pazar, saat 23.59". `isOpen` olmayan programın (durumu kapalı veya son başvurusu geçmiş;
     `00-ortak-bilesenler.md` → "Ortak hesaplar") rozeti "Kayıtlar kapalı" olur ama seçilebilir (bilgi almak için iletişim yine gösterilir).
   - **Bölge** seçimi (`.kregs`, çipler): Merkez (Battalgazi · Yeşilyurt) · Darende · Akçadağ · Doğanşehir · Hekimhan · Diğer ilçeler.
   - **Size en yakın sorumlu**: seçili program + bölgeye atanmış iletişim noktaları (genelde bir; birden fazlaysa alt alta). Kart (`.ccard`):
     kullanıcı simgesi, ad ("[Ad Soyad]"; panelde boşsa yalnızca görev adı), görev ("Kur'an-ı Kerim kayıt sorumlusu"), program adı,
     bölge açıklaması ("Battalgazi ve Yeşilyurt"), görüşme saatleri, telefon. **Hazır mesaj** kutusu: iletişim noktasının mesaj şablonu,
     yoksa öntanımlı "Merhaba, {program} için kayıt olmak istiyorum. Bölgem: {bolge}." Düğmeler **WhatsApp'tan Yaz** (mesajla) ve **Ara**.
   - Eşleşen sorumlu yoksa: kart yerine genel WhatsApp hattı ve telefonu gösterilir.
   - Alt not (her zaman): "Bölgenizde sorumlu bulamazsanız genel WhatsApp hattımıza yazın; sizi en yakın medreseye yönlendiririz."
   - **Yan kutu "Görüşmede neler konuşulur?"**: Adınız, yaşınız ve okulunuz · Oturduğunuz ilçe ve mahalle · Size uygun gün ve saatler ·
     (Üniversite seçiliyse) Varsa barınma ihtiyacınız · (Lise seçiliyse) Veli bilgisi: lise programında görüşmeyi veli yapar.
     Altında seçili programın kayıt notu (`registrationNote`).
   - Seçimler adrese yazılır: `?program=kuran|universite|lise&bolge=merkez|darende|akcadag|dogansehir|hekimhan|diger` (`router.replace`).
     Varsayılan: `isOpen` olan ilk program (hiçbiri açık değilse ilk program), bölge Merkez. Geçersiz değer varsayılana düşer. Bir seçim yapılınca
     `program` ve `bolge` birlikte yazılır (paylaşılan bağlantı sabit kalır); geçmişe kayıt eklenmez, `#kayit` korunur.
   - Hazır mesajdaki program adı ve bölge adı sayfa dilindedir; iletişim noktasının mesaj şablonu yalnızca sayfa dilinde yazılmışsa kullanılır
     (Türkçeye düşen şablon başka dildeki ziyaretçiye gitmez). Sorumlunun numarası boşsa (yayın onayı yok) genel hat kullanılır.
   - Son başvuru satırı her programda "tarih, saat SS.DD" biçimindedir (tasarımda yalnızca Kur'an-ı Kerim'de saat var; seed'de üçünün de saati 23.59).
4. **Genel iletişim** `#iletisim` (koyu): eyebrow "GENEL İLETİŞİM", başlık "Vakıf Merkezi", giriş "Programlar dışındaki her soru için vakıf
   merkezimize ulaşabilirsiniz." Dört iletişim kutusu: Telefon → Ara · WhatsApp hattı → Yazın · E-posta → E-posta gönder (`mailto:`) ·
   Konum "Battalgazi · [Mahalle] Mah." → Haritada aç. Yanında küçük Malatya haritası (merkez ilçe vurgulu) + "Vakıf Merkezi · Battalgazi ·
   [Mahalle] Mah. · Tam konum haritalar uygulamasında" + **Haritada Aç**. **Ziyaret saatleri**: Hafta içi / Cumartesi / Pazar. **WhatsApp
   Kanalına Katıl** ve sosyal medya simgeleri (boş olan gizli). Harita kartı ve ziyaret saatleri telefonda da iki eşit sütundur (tasarımın
   `.cgrid.dk` kuralı); tasarımda taşan metinler (düğme yazısı, saat satırları) uygulamada sarılır, kutu yatay dolgusu telefonda 16 px.
5. **Sık sorulanlar** `#sss` (açık): Site ayarları → `faq` listesi (soru + cevap, sıralı), `<details>` ile açılır. Seed'deki beş soru:
   form gerekir mi · eğitimler ücretli mi ("[Ücret bilgisi buraya yazılacak.]") · görüşmede hangi bilgiler istenir · barınma · lise kaydını kim yapar.
   Yalnızca yer tutucu içermeyen soru ve cevaplar `FAQPage` yapısal verisine girer. Yanında kutu (görseli Görünüm ve düzen → `registrationCtaImage`,
   öntanımlı `medrese.webp`): "Size en yakın medreseyi bulun · Malatya'nın merkez, ilçe ve köylerindeki ders mekânlarımız, hizmetleri ve programlarıyla."
   + **Medreselerimiz**.
6. Ortak haberdar olun kutusu ve alt bilgi.

## Kurallar

- Barınma için yalnızca "Barınma ihtiyacınızı kayıt görüşmesinde belirtebilirsiniz" / "Barınma ihtiyacı için bizimle iletişime geçin"
  ifadeleri kullanılır; kapasite, ücret, yurt adı veya vaat yazılmaz.
- Sorumluların adı ve numarası yalnızca panelde girilmişse ve kişi onay verdiyse yayınlanır (`publishConsent` alanı; işaretsizse ad gizlenir,
  yalnızca görev adı ve genel hat görünür).
- Numaralar `tel:` ve `wa.me` biçimlerine `00-ortak-bilesenler.md`'deki kurala göre çevrilir.

## Kabul ölçütleri

- [ ] 18 program × bölge birleşiminin her biri doğru sorumluyu (veya genel hattı) ve doğru hazır mesajı gösterir (birim/uçtan uca test).
- [ ] WhatsApp bağlantısı `https://wa.me/90…?text=…` biçiminde, mesaj seçili dilde ve doğru program/bölge adlarıyla.
- [ ] Sayfada `<form>`, `<input>` (arama hariç başka sayfalarda), e-posta toplama veya onay kutusu yoktur.
- [ ] Lise seçilince veli maddesi, Üniversite seçilince barınma maddesi görünür (`Kayit-ve-Iletisim--lise-darende.jpg`).
- [ ] SSS panelden düzenlenir; `FAQPage` yapısal verisi üretilir.
