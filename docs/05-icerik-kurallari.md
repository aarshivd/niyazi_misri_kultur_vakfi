# 05 · İçerik kuralları

Bu kurallar arayüz metinleri (`messages/*.json`), seed verisi, panel yardım metinleri, test verileri, kod yorumları **dahil**
sitede görünebilecek her metin için geçerlidir. `pnpm denetle:icerik` bu listeye göre denetler. Yayından sonra
panel de aynı yasakları denetler: anlamı bağlamdan bağımsız kesin ifadeler ve metne yazılmış koordinat veya harita bağlantısı **engeldir**
(yayınlanamaz), bağlamsal kelimeler uyarıdır (yayın onayında listelenir); gece denetimi yayındaki sayfalarda da arar
(`src/lib/denetim/icerik-kurallari.ts`, beş dilde; `12-yonetim-paneli.md` → "İçerik kuralı denetimi").

## 1. Kesin yasaklar

| Yasak | Neden / yerine |
|---|---|
| Hedef kitleyi cinsiyetle belirtmek: "erkeklere yönelik", "erkekler için", "bay", "bayan", "erkek öğrenci", "kız öğrenci", "hanımlar", "kadınlar" vb. | Vakıf kararı: **hiç belirtilmez.** "Gençler", "öğrenciler", "lise öğrencileri", "üniversite öğrencileri" denir. |
| Hanımlara yönelik hizmetlere dair herhangi bir iz (menü, sayfa, "yakında", gizli bölüm, panel alanı) | Ayrı plan; sitede yer almaz. |
| "Herkese açık", "herkes katılabilir", "kapımız herkese açık" gibi genel katılım vaatleri | Kullanılmaz. Davet dili: "Size en yakın dersi bulun", "Bize yazın". |
| Barınma vaadi: "yurt imkânı", "ücretsiz barınma", "konaklama sağlanır", kapasite | Yalnızca: "Barınma ihtiyacı için bizimle iletişime geçin" / "Barınma ihtiyacınızı kayıt görüşmesinde belirtebilirsiniz". |
| Form çağrısı: "formu doldurun", "ön başvuru", "başvuru formu", "e-posta ile kaydolun" | Kayıt yalnızca WhatsApp veya telefonla. |
| E-posta bülteni, SMS, "e-posta adresinizi bırakın" | Duyuru kanalları: WhatsApp kanalı ve telefon bildirimi. |
| "Canlı ders", "canlı yayın", "çevrim içi ders" | Şimdilik yok. |
| Risale-i Nur'dan uzun alıntı, bölüm metni, PDF, "oku" bağlantısı, lügat | Telif 31.12.2030'a kadar; site tanıtım yapar. |
| Bağış çağrısı, IBAN | Kapsam dışı. |
| Medresenin açık adresi (sokak, numara, kapı) veya koordinatı | Yalnızca "Mahalle Mah. · İlçe" + "Haritada aç". |
| "Ücretsiz" ifadesi | Vakıf teyit edene kadar kullanılmaz (SSS'de yer tutucu durur). |
| Siyasi içerik, kişi/kurum eleştirisi | Kullanılmaz. |

## 2. Dil ve üslup

- Sade, sıcak, saygılı Türkçe; "biz" dili ("çalışıyoruz", "bekliyoruz"). Abartı ve reklam dili yok ("en iyi", "eşsiz" yok).
- Kısa cümleler; düğmelerde fiil ("Kayıt Ol", "Haritada aç", "WhatsApp'tan Yaz").
- Başlıklarda tasarımdaki büyük/küçük harf düzeni korunur (eyebrow'lar CSS ile büyük harfe çevrilir; metinde normal yazılır).
- Kesme işareti tasarımdaki gibi düz kesmedir (`'`): Kur'an-ı Kerim, Lem'alar, Sözler'den. Aynı metinde `’` ile karıştırılmaz.
- Sayı ve saat: dersler "19.30", namaz vakitleri "17:40", tarih "27 Ekim 2026, Salı", aralık "26 Ekim – 1 Kasım 2026" (uzun çizgi, boşluklu).

## 3. Adlar ve yazımlar

| Doğru | Not |
|---|---|
| Niyazi Mısri Kültür Vakfı | Vakfın resmî adı (şapkasız) |
| Niyâzî-i Mısrî | Kişinin adı (şapkalı); 1618'de Malatya'da doğdu |
| Bediüzzaman Said Nursî | İlk geçişte tam ad; sonra "Bediüzzaman" |
| Risale-i Nur, Risale-i Nur Külliyatı | "Risale-i Nur'un", "Risale-i Nur'dan" |
| Kur'an-ı Kerim | "Kur'an-ı Kerim'den", "Kur'an'ın" |
| Sözler, Mektubat, Lem'alar, Şuâlar, Asâ-yı Mûsâ, Mesnevî-i Nuriye, İşârâtü'l-İ'câz, Tarihçe-i Hayat, Lâhikalar | Eser adları |
| Haşir Risalesi, Gençlik Rehberi, Âyetü'l-Kübrâ, Hastalar Risalesi, İhtiyarlar Risalesi | Başlangıç önerileri |
| medrese, umumi ders, mahalle dersi | Metin içinde küçük harf; özel ad olunca büyük ("Vakıf Merkezi", "Darende Medresesi") |
| Battalgazi, Yeşilyurt, Akçadağ, Arapgir, Arguvan, Darende, Doğanşehir, Doğanyol, Hekimhan, Kale, Kuluncak, Pütürge, Yazıhan | 13 ilçe |

## 4. Fotoğraf kuralları

- **Hanım görünen fotoğraf kullanılmaz** (arka planda, uzaktan veya kısmen de olsa).
- Reşit olmayanların yüzü veli onayı olmadan tanınır biçimde kullanılmaz; ders halkası fotoğraflarında arkadan, elden, kitaptan çekim tercih edilir.
- Tercih edilen konular: medrese binaları, kitaplar ve ciltler, ders halkası (kitap ve eller), Malatya manzaraları, cami ve minare, gün batımı.
- Her görselin alt metni yazılır (panelde zorunlu): ne gösterdiğini tek cümleyle anlatır ("Masada Risale-i Nur ciltleri").
  Süs amaçlı görsellerde boş alt metin.
- `assets/images` içindeki görseller onaylı tasarım görsellerinden kırpılmış yer tutuculardır; düşük çözünürlüklüdür. Yayından önce
  vakfın kendi fotoğraflarıyla değiştirilmeleri önerilir (`11-acik-kararlar.md`).
- Önerilen en küçük boyut: ana gösterim 1920 px, kart 1200 px genişlik. Daha küçük görsel panelde uyarı, çok küçük olan engel verir
  (`12-yonetim-paneli.md` → "Görsel kuralları"). Panel EXIF konum bilgisini görsel işlenirken siler; yüklemede bu bölümdeki kuralların
  onayını ister (`rulesConfirmed`).

## 5. Ayet, hadis ve vecize

- **Ayet:** Arapça metin (harekeli) + Türkçe meal + "Sure adı, ayet no." (ör. "Tâhâ Sûresi, 114. âyet"). Meal kaynağı panelde belirtilir
  (öneri: Diyanet İşleri Başkanlığı meali).
- **Hadis:** Arapça metin + meal + kaynak (ör. "Buhârî, Fezâilü'l-Kur'ân, 21"). Yalnızca kaynağı belli sahih hadisler.
- **Risale-i Nur'dan vecize:** en fazla iki cümle, tırnak içinde, kaynakla (ör. "Bediüzzaman Said Nursî · Hutbe-i Şâmiye").
- **Niyâzî-i Mısrî beyitleri:** kamu malıdır; ana gösterim ve tanıtım filmi kartındaki beyitler kullanılabilir.
- Arapça metin her dilde aynı kalır; meal her dil için ayrı girilir.

## 6. Yer tutucular

- Köşeli parantezli değerler (`[Telefon]`, `[Ad Soyad]`, `[Mahalle]`, `[kuruluş yılı]`, `[YIL]`, `[Saatler]`, `[Yaş aralığı ve seviye bilgisi]`,
  `[Ücret bilgisi buraya yazılacak.]`) vakıftan gelecek bilgilerdir; **koda yazılmaz**, seed verisinde ve panelde durur.
- Yayına çıkmadan önce `pnpm denetle:yer-tutucu` betiği veritabanında `[` ile başlayan alan bırakmamalıdır (`10-test-ve-kabul.md`).

## 7. Arayüz metinleri

- Tasarımdaki arayüz metinleri birebir kullanılır (görev 03'ten sonra kaynak `src/messages/tr.json`; `i18n/` başlangıç kopyasıdır). Yeni metin
  gerekiyorsa (ör. hata, boş durum) bu belgedeki üslupla `tr.json`'a yazılır ve aynı anda diğer dillere taslak çevirisi eklenir
  (`07-cok-dillilik-ve-rtl.md` → "Çeviri politikası"); bu kurallar taslak çevirilerde de geçerlidir.
