# 04.02 · Vakfımız · `/[dil]/vakfimiz`

**Tasarım:** `design/ekranlar/{masaustu,telefon}/Vakfimiz.html`, `design/goruntuler/*/Vakfimiz-*.jpg`.
**Veri:** Vakfımız sayfası (tekil), Yönetim kurulu, Site ayarları.

## Bölümler

1. **Sayfa başlığı** (`.phero` + `.bg-vakif`, görsel Görünüm ve düzen → `pageImages.aboutHero`, seed'de `hero-mavi.webp`): yol "Ana Sayfa › Vakfımız", eyebrow
   "NİYAZİ MISRİ KÜLTÜR VAKFI", başlık "Vakfımız", giriş "Malatya'da Risale-i Nur hizmetini; dersler, Kur'an-ı Kerim eğitimi,
   medreseler ve gençlik programlarıyla yürüten bir vakıfız."
2. **Sayfa içi gezinme** (`.subnav`, yapışkan): Tarihçe · Amacımız · Neler Yapıyoruz · Yönetim Kurulu · sağda **Bize Ulaşın**
   (altın düğme → `/kayit-ve-iletisim#iletisim`). Kaydırdıkça etkin bölüm vurgulanır. Telefonda yatay kaydırılır.
3. **Tarihçe** `#tarihce` (açık): eyebrow "TARİHÇE", başlık "Bir şehrin manevi mirasından doğan hizmet", üç paragraf
   (`history` zengin metin; kuruluş yılı yer tutucusu "[kuruluş yılı]"), yanında **KİLOMETRE TAŞLARI** dikey listesi
   (`milestones`: yıl + metin; son öğe yıl yerine "BUGÜN").
4. **Amacımız** `#amac` (koyu): eyebrow "AMACIMIZ", başlık "İlim, ahlak ve hizmetle geleceğe", giriş "Hizmetlerimizin tamamı dört
   temel amaç etrafında şekillenir.", dört kart (`principles`: simge + başlık + metin): İman ve ilim (`i-book`), Güzel ahlak (`i-lamp`),
   Hizmet (`i-mosque`), Kardeşlik (`i-users`).
5. **Neler yapıyoruz?** `#neler` (açık): eyebrow "HİZMETLERİMİZ", başlık "Neler yapıyoruz?", giriş "Vakfımızın Malatya genelinde
   yürüttüğü hizmetler ve her birinin ayrıntılarına ulaşabileceğiniz sayfalar.", altı kart (`services`: görsel + başlık + açıklama +
   bağlantı metni → bağlantı):

   | Başlık | Bağlantı metni → adres |
   |---|---|
   | Risale-i Nur Dersleri | Ders programı → `/programlar` |
   | Kur'an-ı Kerim Eğitimi | Kayıt ve iletişim → `/kayit-ve-iletisim?program=kuran#kayit` |
   | Medreseler | Medreselerimiz → `/medreseler` |
   | Gençlik ve Öğrenci | Programlara başvur → `/kayit-ve-iletisim?program=universite#kayit` |
   | Kültür ve Sohbet | Etkinlikler → `/duyurular?kategori=etkinlik` |
   | Yaz ve Yarıyıl Programları | Dönemlik programlar → `/programlar?donem=donemlik` |

   Bu listenin ilk beşi ana sayfadaki "Faaliyet Alanlarımız" kartlarını da besler (`showOnHome` işaretliler, kısa açıklamayla).
6. **Yönetim Kurulu** `#yonetim` (koyu): eyebrow "YÖNETİM", başlık "Yönetim Kurulu", giriş "Vakfımızın yönetim kurulu üyeleri ve
   görevleri.", üye kartları (Yönetim kurulu koleksiyonu, `order` alanına göre): fotoğraf varsa yuvarlak fotoğraf, yoksa kullanıcı simgesi;
   ad soyad; görev. Örnek görevler: Yönetim Kurulu Başkanı, Başkan Yardımcısı, Genel Sekreter, Sayman, Üye.
7. **Katılım çağrısı** (cam kutu): "Hizmetlerimize katılmak ister misiniz?" · "Size en yakın dersi bulun ya da bize yazın; sizinle
   tanışmaktan memnuniyet duyarız." · **Programları İncele** (`/programlar`) · **Bize Ulaşın** (`/kayit-ve-iletisim#iletisim`).
8. Ortak haberdar olun kutusu ve alt bilgi.

## Metin kuralları

- Hizmet açıklamalarında tam adres veya "yol tarifi" ifadesi geçmez; medreseler için "hizmetleri, haftalık programları ve Haritada aç
  düğmesiyle" denir.
- Gençlik ve Öğrenci açıklamasında barınma yalnızca "barınma ihtiyacı için iletişim desteği" olarak geçer.
- Kitle cinsiyetle belirtilmez (`05-icerik-kurallari.md`).

## Kabul ölçütleri

- [ ] Bölüm sırası, zemin ritmi (açık-koyu-açık-koyu) ve ölçüler tasarımla aynı (1440 ve 390 px).
- [ ] Tüm metinler panelden (Vakfımız sayfası) beş dilde düzenlenebilir; boş alan bölümü bozmaz.
- [ ] Yönetim kurulu üyesi eklemek/sıralamak panelden yapılır; fotoğrafsız üye simgeyle görünür.
- [ ] Sayfa içi gezinme bağlantıları doğru bölüme kayar, yapışkan çubuk başlığın altında kalır (`scroll-margin-top`).
