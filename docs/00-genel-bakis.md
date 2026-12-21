# 00 · Genel bakış

## Proje

**Niyazi Mısri Kültür Vakfı** (Malatya) için çok dilli tanıtım ve hizmet sitesi. Vakıf, Risale-i Nur hizmetini
Malatya'nın merkez, ilçe ve köylerindeki medreselerde haftalık dersler, Kur'an-ı Kerim eğitimi ve lise-üniversite
gençlik programlarıyla yürütür. Site üç işi yapar:

1. Vakfı ve Risale-i Nur'u ilk kez tanıyacak birine tanıtmak,
2. ders programını ve medreseleri bulunur kılmak,
3. kayıt için ziyaretçiyi doğru sorumluya (WhatsApp veya telefon) ulaştırmak.

Site ve yönetim paneli tek bir Next.js uygulamasıdır: Payload CMS uygulamanın içinde çalışır, veriler PostgreSQL'de,
görseller Cloudflare R2'de durur; tek küçük sunucuda (Hetzner + Coolify) yayınlanır. Ayrıntı: `02-teknik-mimari.md`.

## Kesinleşen kararlar

Bu liste paketin en bağlayıcı kısmıdır. Bir belge, görsel ya da alışkanlık bunlarla çelişirse bu liste geçerlidir.

**Görünüm**
1. Ana sayfa, `design/referans/` içindeki onaylı masaüstü ve telefon görsellerinin aynısıdır; yalnızca aşağıdaki
   kararlar işlenmiştir. Diğer sayfaların ayrıntılı tasarımı `design/ekranlar/` ve `design/goruntuler/` içindedir.
2. Yeni ekran, yeni bölüm, yeni stil tasarlanmaz. Tasarımda karşılığı olmayan küçük parçalar (arama penceresi,
   404, yasal sayfa gövdesi, boş durumlar, panelden kurulan sayfalar) mevcut bileşenlerle kurulur. Yönetim panelinin özel ekranları
   (Site durumu, denetim kutusu) Payload'ın kendi arayüz bileşenleriyle yapılır.
3. Öntanımlı tema: Zümrüt renkleri + gün batımı ana gösterimi (onaylı görseller ve görsel testler bu temayla). Yönetici panelden hazır
   temalardan birini seçebilir (karar 28). Yazı tipleri Playfair Display, Inter; Arapçada Amiri ve Noto Sans Arabic.

**Sayfalar**
4. Ana sayfanın altında altı sayfa vardır: Vakfımız, Risale-i Nur, Programlar, Medreseler, Duyurular, Kayıt ve İletişim.
5. **Medreselerin ayrı sayfası yoktur.** Medreseye tıklanınca ayrıntı aynı sayfada açılan panelde gösterilir:
   masaüstünde sağdan açılan yan panel, telefonda alttan açılan sayfa. Adres `?medrese=<kısa-ad>` olur; bağlantı
   paylaşılabilir, geri tuşu paneli kapatır.
6. **Derslerin ayrı sayfası yoktur.** Ders ayrıntısı Programlar sayfasında aynı panel düzeniyle açılır (`?ders=<kısa-ad>`).
7. Duyuru ayrıntısı ayrı sayfadır: `/[dil]/duyurular/[duyuru]`.
8. Kayıt ve İletişim tek sayfadır.
9. Risale-i Nur sayfası ilk kez tanıyacaklar için bir tanıtım sayfasıdır: nedir, ne içerir, Bediüzzaman, nasıl yazıldı
   ve yayıldı, başlıca eserler, nereden başlamalı, bir derse katılın. Okuma odası, kitap okuma, lügat **yoktur**.

**Kayıt ve iletişim**
10. Kayıtlar yalnızca **WhatsApp veya telefon görüşmesiyle** yapılır. Sitede hiçbir form yoktur; ziyaretçiden kişisel
    bilgi toplanmaz.
11. Kayıt programları: Kur'an-ı Kerim, Üniversite, Lise. Her program ve bölge (Merkez · Battalgazi-Yeşilyurt, Darende,
    Akçadağ, Doğanşehir, Hekimhan, Diğer ilçeler) için sorumlu ve numara farklı olabilir; site seçilen program + bölgenin
    sorumlusunu, hazır WhatsApp mesajıyla gösterir. Lise programında görüşmeyi veli yapar.
12. Barınma yalnızca görüşmede konuşulur. Sitede barınma vaadi yoktur; yalnızca "Barınma ihtiyacı için bizimle
    iletişime geçin" denir.

**Medreseler ve konum**
13. Medreseler sayfada yalnızca **ilçe ve mahalle** ile gösterilir. Tam adres ve koordinat sayfa kaynağında hiçbir yerde
    yer almaz. "Haritada aç" düğmesi sunucudaki `/api/harita/[medrese]` adresine gider; sunucu haritalar uygulamasına yönlendirir.
14. Medrese panelinde: fotoğraflar, tanıtım, bu medresede yapılan hizmetler, haftalık program (7 gün), aylık ve dönemlik
    dersler, sorumlu ve iletişim, Haritada aç.

**Diller**
15. Beş dil: Türkçe (ana dil), English, العربية (sağdan sola), Kurdî (Kurmancî, Latin harfli), Zazakî. Adresler
    `/tr`, `/en`, `/ar`, `/ku`, `/zza`; sayfa adları her dilde Türkçe kalır. Çevirisi eksik içerik Türkçe gösterilir.
    Arayüz metinleri taslak olarak çevrilir ve anadil kontrolünden sonra yayına girer; hangi dilin yayında olacağına vakıf
    panelde "Diller ve yasal metinler"den karar verir (yalnızca yönetici; `07-cok-dillilik-ve-rtl.md` → "Çeviri politikası").

**Duyurular**
16. Duyuru kanalları: site, telefon bildirimi (Web Push) ve WhatsApp kanalı (elle paylaşım). **E-posta bülteni ve SMS yoktur.**
17. Canlı ders yoktur.

**İçerik kuralları** (ayrıntı `05-icerik-kurallari.md`)
18. Sitenin hedef kitlesi cinsiyetle **hiçbir yerde belirtilmez** ("erkeklere yönelik" ve benzeri ifadeler yok).
19. Hanım görünen fotoğraf kullanılmaz (paketteki yer tutucu görsellerde insan figürü yoktur).
20. "Herkese açık" gibi genel katılım vaatleri yazılmaz.
21. Risale-i Nur metinleri yayımlanmaz; yalnızca eser tanıtımı ve kaynak gösterilmiş kısa alıntı (telif 31.12.2030'a kadar sürer).
22. "Müftülük iş birliğiyle" ifadesi Kur'an-ı Kerim programında kalır (teyidi bekleniyor; panelden kapatılabilir olmalı).
23. Hanımlara yönelik hizmetler için ayrı bir plan vardır; **sitede bununla ilgili hiçbir iz olmaz.**

**Maliyet ve kapsam**
24. Ücretli servis kullanılmaz; aylık gider yaklaşık 6–10 € (sunucu ve isteğe bağlı yedek). Bağış, mobil uygulama,
    galeri sayfası, çevrim içi form ilk sürümde yoktur.

**Yönetim paneli ve güvenli düzenleme** (ayrıntı `12-yonetim-paneli.md`)
25. Site yayına girdikten sonra **her şey panelden düzenlenir**: logo, uygulama simgesi, paylaşım görseli, tema, görseller, ana sayfa bölüm
    sırası, alt bilgi bağlantıları, arayüz metinleri, bütün içerik, yeni sayfalar, diller ve yasal metinler. Kod gerektirenler yalnızca yeni
    bölüm türü, renk kodu, yazı tipi, ölçü ve üst menüdür.
26. Her değişiklik önce **taslaktır**: otomatik kayıt, canlı önizleme (telefon, tablet, masaüstü; beş dil), sonra "Yayınla". Yayın ve yayından
    kaldırma zamanlanabilir. Sürümler karşılaştırılıp geri yüklenir; silinen kayıt çöp kutusuna gider; varsayılana dönülebilir.
27. **Roller:** Editör içeriği düzenler, önizler ve kendisi yayınlar. Görünüm ve düzen, arayüz metinleri, diller, yasal metinler, yayın onayı
    alanları, kullanıcılar, kalıcı silme ve kurala aykırı görseli anında kaldırma ("Acil kaldır") yalnızca yöneticidedir. Çevirmen yalnızca kendi dilinde taslak yazar.
28. Görünüm panelden yalnızca **onaylı tasarımın sınırları içinde** değişir: logo, görseller (konumu ve örtü koyuluğu dahil), metinler, bölümlerin
    sırası ve görünürlüğü, hazır temalar — **Zümrüt** (öntanımlı), **Lacivert**, **Kömür** — ve ana gösterim tonu — **Gün batımı** (öntanımlı),
    **Mavi saat**. Temalar yalnızca koyu zemin tonlarını ve söz kartının camını değiştirir. Serbest renk seçimi, yazı tipi ve ölçü değişikliği yoktur.
29. Ana sayfada ana gösterim sabittir; ardındaki yedi bölüm sıralanabilir. Kayıtlar ve duyurular, Haftalık program ve Medreselerimiz kapatılamaz;
    Risale-i Nur tanıtımı, Faaliyet alanları, Faaliyet akışı ve Ayet-hadis-vecize kapatılabilir. Ana gösterimden sonraki ilk görünür bölüm koyu zeminli olmalıdır.
30. **Yeni sayfalar** panelden, onaylı bloklarla kurulur (sayfa başlığı, metin, görsel ve metin, kartlar, adımlar, SSS, çağrı bandı, söz, iletişim
    kutusu, ders ve duyuru listesi). Yeni sayfa üst menüye eklenmez; alt bilgiden ve düğmelerden bağlanır.
31. **Bozulmaya karşı önlem:** her metin, liste ve görsel için önerilen ve en fazla sınırlar tek kaynaktadır. Siteyi bozacak değer yayınlanamaz;
    kötü görünebilecek değer uyarı ve çözüm önerisiyle gelir; kullanılan kayıt silinemez; adres değişince eski bağlantılar yönlendirilir.
    Bileşenler sınırların en fazla değeriyle zorlama testinden geçer.
32. **Site durumu** ekranı sitenin bütün durumunu çözüm bağlantısıyla gösterir. Her gece sunucuda veri ve bağlantı denetimi çalışır; sorun
    ücretsiz çalışma süresi izleyicisiyle e-postaya düşer. Kimin neyi değiştirdiği değişiklik günlüğünde bir yıl tutulur.

## Sözlük

| Terim | Anlamı |
|---|---|
| Medrese | Vakfın ders ve sohbet mekânı (merkezde, ilçede veya köyde). Bazıları "ders halkası" adını taşır. |
| Umumi ders | Genel Risale-i Nur dersi; haftalık veya aylık yapılır. |
| Mahalle / cemaat dersi | Mahalledeki medresede yapılan haftalık ders. |
| Gençlik / öğrenci | Lise ve üniversite öğrencilerine yönelik ders, kitap okuma ve programlar. |
| Kur'an-ı Kerim eğitimi | Yüzüne okuma ve tecvid; dönemlik gruplar, müftülük iş birliğiyle. |
| Dönem | Haftalık (her hafta tekrarlanan), aylık (belirli bir güne bağlı), dönemlik (birkaç haftalık programlar). |
| İletişim noktası | Bir program + bölge için kayıt sorumlusu (ad, telefon, WhatsApp, görüşme saatleri, hazır mesaj). |
| Panel | Medrese veya ders ayrıntısının açıldığı yan/alt panel (ayrı sayfa değil). Yönetim paneli için "yönetim paneli" denir. |
| Taslak · yayın | Panelde kaydedilen değişiklik önce taslaktır; sitede görünmesi için "Yayınla" gerekir. Taslak, canlı önizlemede görülür. |
| Engel · uyarı · bilgi | Panel denetimlerinin üç seviyesi: engel yayını durdurur, uyarı onay ister, bilgi yalnızca gösterilir. |
| Site durumu | Yönetim panelindeki, sitenin bütün sorunlarını çözüm bağlantısıyla listeleyen ekran. |

## Belgeler

| Belge | Ne anlatır |
|---|---|
| `01-site-yapisi.md` | Sayfa haritası, ana sayfa bölüm sırası, sayfa-koleksiyon eşleşmesi, roller, akışlar |
| `02-teknik-mimari.md` | Teknolojiler ve sürümler, klasör yapısı, adresler, önbellek, güvenlik |
| `03-tasarim-sistemi.md` | Belirteçler, bileşenler, kırılımlar, hareket, erişilebilirlik |
| `04-sayfalar/*.md` | Sayfa sayfa yapı, veri, davranış ve kabul ölçütleri |
| `05-icerik-kurallari.md` | Dil, ifade, fotoğraf, alıntı ve yer tutucu kuralları |
| `06-veri-modeli.md` | Payload koleksiyonları, alanlar, erişim ve kancalar |
| `07-cok-dillilik-ve-rtl.md` | Beş dil, next-intl, Payload yerelleştirme, sağdan sola |
| `08-entegrasyonlar.md` | Namaz vakitleri, Haritada aç, WhatsApp, bildirim, takvim, arama |
| `09-yayin-ve-isletim.md` | Sunucu, Coolify, Cloudflare, yedekleme, ortam değişkenleri |
| `10-test-ve-kabul.md` | Test stratejisi, görsel karşılaştırma, "bitti" tanımı |
| `11-acik-kararlar.md` | Vakıftan beklenen bilgiler ve varsayımlar |
| `12-yonetim-paneli.md` | Panelden düzenleme: roller, taslak ve canlı önizleme, korumalar ve sınırlar, geri alma, Site durumu, Görünüm ve düzen, arayüz metinleri, yeni sayfalar |
| `gorseller/` | Mimari, sayfa haritası ve yapım aşamaları çizimleri |
