# 01 · Site yapısı

![Sayfa haritası](gorseller/sayfa-haritasi.png)

## Özet

Site, ana sayfanın altında altı sayfadan oluşur: **Vakfımız, Risale-i Nur, Programlar, Medreseler, Duyurular,
Kayıt ve İletişim.** Medrese ve ders ayrıntıları ayrı sayfa değildir; aynı sayfada yandan açılan panelde gösterilir
(telefonda alttan açılır). Duyuruların ayrıntı sayfası vardır. Üst menüdeki her başlık kendi tam sayfasına gider;
ana sayfadaki bölümler bu sayfaların özetidir.

Site beş dilde yayınlanır: Türkçe, İngilizce, Arapça, Kürtçe (Kurmancî) ve Zazaca. Kayıtlar yalnızca WhatsApp veya
telefonla yapılır; sitede form, okuma odası ve canlı ders yoktur. Yayından sonra içerik ve görünüm dahil her şey Payload yönetim panelinden
düzenlenir: önce taslak, canlı önizleme, sonra yayın (`12-yonetim-paneli.md`).

## Adresler

| Adres | Sayfa | Tasarım (`design/ekranlar/…`) |
|---|---|---|
| `/` | Tarayıcı diline (veya hatırlanan dile) göre `/tr`, `/en`… adresine yönlendirir | — |
| `/[dil]` | Ana sayfa | `Ana-Sayfa` |
| `/[dil]/vakfimiz` | Vakfımız | `Vakfimiz` |
| `/[dil]/risale-i-nur` | Risale-i Nur | `Risale-i-Nur` |
| `/[dil]/programlar` · panel `?ders=[ders]` | Programlar; ders ayrıntısı panelde | `Programlar`, `Programlar-Ders-Paneli` |
| `/[dil]/medreseler` · panel `?medrese=[medrese]` | Medreseler; medrese ayrıntısı panelde | `Medreseler`, `Medreseler-Medrese-Paneli` |
| `/[dil]/duyurular` | Duyurular | `Duyurular` |
| `/[dil]/duyurular/[duyuru]` | Duyuru ayrıntısı | `Duyuru-Ayrintisi` |
| `/[dil]/kayit-ve-iletisim` | Kayıt ve İletişim | `Kayit-ve-Iletisim` |
| `/[dil]/kvkk`, `/[dil]/cerez-politikasi`, `/[dil]/kunye` | Yasal sayfalar | — (ortak düzen) |
| `/[dil]/[sayfa]` | Panelden onaylı bloklarla kurulan sayfalar (Sayfalar koleksiyonu); üst menüde yoktur, alt bilgiden ve düğmelerden bağlanır | — (bloklar mevcut bileşenlerdir) |
| `/admin` · `/admin/site-durumu` | Payload yönetim paneli (Cloudflare Access arkasında) · Site durumu ekranı | — |

`[dil]` ∈ `tr, en, ar, ku, zza`. Sayfa adları (kısa adlar) her dilde Türkçedir: `/ar/medreseler` gibi.
Filtreler de adrese yazılır: `/tr/programlar?donem=aylik&tur=genclik&ilce=darende`, `/tr/duyurular?kategori=kayit`,
`/tr/kayit-ve-iletisim?program=lise&bolge=darende#kayit`.

## Ana sayfa bölüm sırası

Ana sayfa onaylı görsellerin aynısıdır; sonradan alınan kararlar işlenmiştir (kayıt WhatsApp ve telefonla, Kayıt ve
İletişim tek sayfa, e-posta bülteni ve canlı ders yok, beş dil, fotoğraflarda hanımlar yer almaz). Aşağıdaki **öntanımlı sıradır**: yönetici
2–8. bölümlerin sırasını ve (Kayıtlar, Haftalık program, Medreselerimiz dışında) görünürlüğünü panelden değiştirebilir
(`12-yonetim-paneli.md` → "Ana sayfa bölümleri"). Yukarıdan aşağıya:

1. **Ana gösterim:** "İlim, Ahlak ve Hizmet" başlığı, günün vecizesi ve dört hizmet kısayolu.
2. **Risale-i Nur tanıtımı:** kısa tanıtım ve eser kapakları; Risale-i Nur sayfasına geçiş.
3. **Kayıtlar ve duyurular:** açık kayıt dönemi kartı (Kur'an-ı Kerim, Üniversite, Lise), WhatsApp ve telefonla kayıt düğmeleri, son duyurular.
4. **Haftalık program:** sıradaki üç ders; haftalık, aylık ve dönemlik seçimi.
5. **Faaliyet alanlarımız:** hizmet kartları ve tanıtım filmi.
6. **Medreselerimiz:** ilçe seçimi, ilçe ve mahalleyle liste, Malatya haritası.
7. **Faaliyet akışı:** son faaliyet ve haberler (Duyurular'ın "Faaliyet" ve "Haber" kategorilerinden, fotoğraflı olanlar).
8. **Kur'an-ı Kerim'den ayet, bir hadis ve Risale-i Nur'dan vecize;** yanında ilçe seçmeli namaz vakitleri.
9. **Haberdar olun:** WhatsApp kanalı ve telefon bildirimi; ardından alt bilgi ve dil seçimi.

Ayrıntı: `04-sayfalar/01-ana-sayfa.md`.

## Sayfa sayfa içerik

| Sayfa | Bölümler (tasarımdaki sırayla) | Besleyen koleksiyon |
|---|---|---|
| Vakfımız | Tarihçe ve kilometre taşları · Amacımız (4 ilke) · Neler yapıyoruz (6 hizmet) · Yönetim kurulu · Bize ulaşın | Yönetim kurulu, Vakfımız sayfası, Site ayarları |
| Risale-i Nur | Nedir? · Ne içerir? · Bediüzzaman · Nasıl yazıldı ve yayıldı? (zaman çizelgesi) · Başlıca eserler · Nereden başlamalı? · Bir derse katılın | Risale-i Nur sayfası, Eser tanıtımları |
| Programlar | Haftalık/aylık/dönemlik · tür ve ilçe filtresi · takvim veya liste · takvime abone ol · ders ayrıntısı yandan açılan panelde | Dersler, Takvim notları, Medreseler |
| Medreseler | Arama ve "Bana en yakın" · ilçe seçimi · liste (fotoğraf, ilçe ve mahalle, Haritada aç) · Malatya haritası · Bu hafta medreselerde · medreseye dokununca yandan açılan ayrıntı paneli: fotoğraflar, hizmetler, haftalık ve aylık program, Haritada aç, iletişim (telefonda alttan açılır) | Medreseler, Dersler |
| Duyurular | Kategoriler · sabitlenmiş duyuru · duyuru kartları · haberdar olun · yaklaşan etkinlikler · arşiv | Duyurular, Dersler |
| Duyuru ayrıntısı | Başlık ve kapak · metin · özet bilgi kutusu · paylaş · diğer duyurular | Duyurular |
| Kayıt ve İletişim | Üç adımda kayıt · program seçimi · bölge seçimi · bölgenin sorumlusu (WhatsApp ve telefon, hazır mesaj) · vakıf merkezi iletişim bilgileri ve ziyaret saatleri · SSS | Kayıt programları, İletişim noktaları, Site ayarları |

Sayfalarda tam adres yer almaz: medreseler ilçe ve mahalle düzeyinde gösterilir, "Haritada aç" düğmesi tam konumu
telefonun haritalar uygulamasında açar.

Risale-i Nur sayfasındaki tarih ve eser bilgilerinin kaynağı: TDV İslâm Ansiklopedisi "Said Nursî" ve "Risâle" maddeleri,
Kültür ve Turizm Bakanlığı. Lem'alar ve Şuâlar'ın bölüm sayıları kaynaklarda farklı geçtiği için sayfada sayı verilmez.

## İçerik modeli (özet)

Panelde on iki içerik koleksiyonu ve beş tekil kayıt vardır (yanında sistem kayıtları); metin alanlarının hepsi beş dilde tutulur. Editörlerin
her hafta dokunduğu yalnızca Duyurular, Dersler ve Takvim notlarıdır. Alanların tamamı: `06-veri-modeli.md`; panelin davranışı:
`12-yonetim-paneli.md`.

| Koleksiyon / tekil | Nerede görünür | Kim düzenler |
|---|---|---|
| Duyurular | Ana sayfa (son duyurular ve faaliyet akışı), Duyurular, duyuru ayrıntısı | Editör |
| Dersler | Ana sayfa, Programlar, ders ve medrese panelleri, Duyurular (yaklaşan etkinlikler) | Editör |
| Takvim notları | Programlar (gün notu: "Cumhuriyet Bayramı · dersler cumaya alındı") | Editör |
| Medreseler | Ana sayfa, Medreseler, medrese paneli, harita | Editör (yayın onayı: Yönetici) |
| Kayıt programları | Ana sayfa, Kayıt ve İletişim | Editör |
| İletişim noktaları | Kayıt ve İletişim, ana sayfa kayıt kartı | Editör (yayın onayı: Yönetici) |
| Eser tanıtımları | Ana sayfa (kapaklar), Risale-i Nur | Editör |
| Günün sözleri | Ana sayfa (vecize, ayet, hadis) | Editör |
| Yönetim kurulu | Vakfımız | Editör |
| Sayfalar | Panelden kurulan sayfalar (`/[dil]/[sayfa]`) | Editör |
| Medya | Her yerde | Editör |
| Arayüz metinleri | Menü, düğme, bölüm başlığı ve giriş metinlerinin değiştirilmiş hâlleri | Yönetici |
| Site ayarları (tekil) | Üst şerit, iletişim, sosyal medya, SSS, Kayıt ve İletişim | Editör |
| Diller ve yasal metinler (tekil) | Yayındaki diller (dil seçici), KVKK, Çerez Politikası, Künye | Yönetici |
| Görünüm ve düzen (tekil) | Logo, simge, paylaşım görseli, tema, görseller, ana sayfa bölümleri, alt bilgi bağlantıları | Yönetici |
| Vakfımız sayfası (tekil) | Vakfımız | Editör |
| Risale-i Nur sayfası (tekil) | Risale-i Nur | Editör |

Namaz vakitleri panelden girilmez: ilçelerin günlük vakitleri resmî kaynaktan otomatik alınıp saklanır (`08-entegrasyonlar.md`).

## Duyuru ve kayıt akışı

Bir duyuru tek kayıtla üç yere ulaşır: siteye, bildirime izin veren telefonlara ve WhatsApp kanalına.

**Duyuru**
1. Editör panelde duyuruyu yazar; kategori ve kapak görselini seçer, varsa çevirileri ekler.
2. Yayınlanınca Duyurular sayfasında ve ana sayfada görünür; sabitlenirse en üstte kalır.
3. "Bildirim gönder" işaretliyse bildirime izin veren telefonlara, seçtikleri dilde kısa bir bildirim gider (bir kez).
4. Editör, panelin hazırladığı kısa metni ve bağlantıyı WhatsApp kanalında paylaşır ("WhatsApp metnini kopyala").

**Kayıt**
1. Ziyaretçi Kayıt ve İletişim sayfasında programını ve bölgesini seçer.
2. Site o program ve bölgenin sorumlusunu gösterir; ziyaretçi hazır mesajla WhatsApp'tan yazar ya da arar.
3. Sorumlu tanışma görüşmesini ayarlar ve kaydı tamamlar; lise programında görüşmeyi veli yapar.
4. Barınma ihtiyacı yalnızca görüşmede konuşulur; sitede kişisel bilgi toplanmaz.

## Roller ve yetkiler

Üç rol yeterlidir; sitede başvuru toplanmadığı için panelde ziyaretçi verisi tutulmaz. Ayrıntılı yetki tablosu: `12-yonetim-paneli.md` → "Roller".

| Rol | Kim | Yapabildikleri |
|---|---|---|
| Yönetici | Erdem ve bir vakıf yetkilisi | Her şey; ayrıca yalnızca o: Görünüm ve düzen, arayüz metinleri, diller, yasal metinler, yayın onayı alanları, kullanıcılar, kalıcı silme, Acil kaldır |
| Editör | Vakıf görevlileri | Bütün içeriği (duyurular, dersler, medreseler, kayıt programları, iletişim noktaları, sayfalar, Site ayarları'nın içerik kısımları…) düzenler, önizler ve **kendisi yayınlar**; silineni çöp kutusundan geri getirir |
| Çevirmen | Gönüllü çevirmenler | Yalnızca kendi dilindeki metinleri taslak olarak düzenler; yayınlama editöre kalır |

## Telefona özel özellikler

Telefonda site bir uygulama gibi kullanılır; ayrı bir mobil uygulama gerekmez.

- **Alt sekme çubuğu:** Ana Sayfa, Program, Kayıt (ortada, vurgulu), Medreseler, Menü.
- **Üst çubuk:** kayarken sabit kalır ve sıradaki namaz vaktini gösterir.
- **Tek dokunuşla:** WhatsApp'tan yaz, Ara, Haritada aç (tam konum telefonun haritalar uygulamasında), Takvime ekle.
- **Alttan açılan ayrıntı ve kaydırmalı satırlar:** ilçeler, kategoriler ve günler parmakla kaydırılır; program gün gün ajanda olarak görünür.
- **Dil seçimi menüde:** Arapça seçilince ekran sağdan sola döner.
- **Ana ekrana ekle:** site telefona uygulama gibi eklenir; bildirim izni yalnızca "Bildirimleri Aç"a dokununca istenir.

## Yasal sayfalar, KVKK ve metin izni

Üç yasal sayfa her sayfanın alt bilgisinden açılır: **KVKK Aydınlatma Metni, Çerez Politikası ve Künye.** Sitede form
olmadığı için açık rıza metni ve onay kutusu gerekmez.

- **Kişisel veri:** Sitede ziyaretçiden bilgi toplanmaz. Kayıt görüşmelerinde (WhatsApp, telefon) alınan bilgiler için
  aydınlatma metni yine de yayınlanır; saklama süresi vakfın iç kurallarıyla belirlenir. Bildirim abonelikleri ve
  "Bana en yakın" için gönderilen konum (saklanmaz) metinde belirtilir.
- **İletişim noktaları:** Sorumluların adı ve numarası, kişinin onayıyla yayınlanır.
- **Çerezler:** Yalnızca zorunlu çerezler (dil tercihi); ziyaretçi istatistiği gerekirse çerez kullanmayan bir araç seçilir.
  Tanıtım filmi YouTube'un çerezsiz adresinden (youtube-nocookie.com), yalnızca oynatma düğmesine basılınca yüklenir.
- **Risale-i Nur metinleri:** Sitede tam metin yayınlanmaz; eser tanıtımları ve kısa, kaynak gösterilmiş alıntılar kullanılır.
  Eserler, Bediüzzaman 1960'ta vefat ettiği için 31 Aralık 2030'a kadar telif koruma altındadır
  (5846 sayılı FSEK m.26–27: koruma, ölüm yılını izleyen yılın başından itibaren 70 yıl).

Bu maddeler hukuki görüş değildir; metinler yayına girmeden önce bir hukukçuya kontrol ettirilmelidir.

## Şimdilik kapsam dışı

Aşağıdakiler bilinçli olarak ilk sürüme alınmadı; ihtiyaç doğarsa yapı bozulmadan eklenebilir. **Hiçbirinin izi
(boş menü, "yakında" yazısı, gizli sayfa) sitede bulunmaz.**

- Hanımlara yönelik bölüm (ayrı bir planda tutulur; sitede hiçbir iz yok)
- Çevrim içi kayıt ve iletişim formu (kayıtlar WhatsApp ve telefonla)
- Okuma odası ve lügat (Risale-i Nur sayfası bir tanıtım sayfasıdır)
- Canlı dersler
- E-posta bülteni ve SMS (duyurular WhatsApp kanalı ve telefon bildirimiyle)
- Bağış
- Mobil uygulama (yalnızca web; telefonda ana ekrana eklenebilir)
- Ayrı galeri ve medrese sayfası (fotoğraflar duyurularda ve medrese panelinde)

## Doldurulacak bilgiler

Tasarımdaki köşeli parantezli yer tutucular vakıftan gelecek bilgilerle değişir; liste ve varsayımlar: `11-acik-kararlar.md`.
