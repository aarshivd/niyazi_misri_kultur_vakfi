# 04.05 · Medreseler · `/[dil]/medreseler` (+ medrese paneli `?medrese=`)

**Tasarım:** `design/ekranlar/{masaustu,telefon}/Medreseler.html`, `Medreseler-Medrese-Paneli.html`;
`design/goruntuler/masaustu/Medreseler-*.jpg`, `Medreseler-Medrese-Paneli.jpg`, `Medreseler-Medrese-Paneli--panel-tam.jpg`; telefon karşılıkları.
**Veri:** Medreseler (güvenli alanlar), Dersler, Takvim notları, Site ayarları (genel iletişim).

> **Medresenin ayrı sayfası yoktur.** Ayrıntı yalnızca bu sayfadaki panelde gösterilir. `/[dil]/medreseler/<kısa-ad>` gibi bir adres
> oluşturulmaz.

> **Konum kuralı:** Sayfa HTML'inde, sayfaya gömülen veride, istemci bileşenlerinin props'larında ve herkese açık API yanıtlarında
> medresenin enlem-boylamı veya açık adresi **bulunmaz**. Görünen yalnızca "[Mahalle] Mah. · İlçe"dir.

## Bölümler

1. **Sayfa başlığı** (`.phero` + `.bg-med`, görsel Görünüm ve düzen → `pageImages.madrasasHero`, seed'de `hero-malatya.webp`, alt metin "Gün batımında tarihi medrese ve minare"):
   yol "Ana Sayfa › Medreseler", eyebrow "MALATYA GENELİNDE", başlık "Medreselerimiz", giriş "Merkezden köylere ders ve sohbet
   mekânlarımız. İlçenizi seçin; bir medreseye dokunduğunuzda hizmetleri, haftalık programı ve konumu yandan açılan panelde görünür."
2. **Araçlar** (`.mtool`, `.sec.med` içinde): arama kutusu (yer tutucu "Medrese, mahalle veya ilçe arayın", `aria-label="Medrese ara"`)
   ve **Bana en yakın** düğmesi; altında ilçe çipleri (Tümü + 13 ilçe; telefonda yatay kaydırılır).
3. **Liste** (`.mcol`, sol): medrese kartları (`.mcard`): fotoğraf, ilçe etiketi, ad (tıklanabilir → panel), "[Mahalle] Mah. · İlçe",
   etiketler (hizmet etiketi + öne çıkan zaman), düğmeler **Medreseyi İncele** (altın → panel), **Haritada aç**, **Ara**.
   Seçili (paneli açık) medresenin kartı vurgulu (`.sel`).
   - Arama: ad, mahalle ve ilçe adında büyük-küçük harf ve Türkçe karakter duyarsız (`ı/i`, `ş/s`…) arar; ilçe filtresiyle birlikte çalışır.
   - İlçede medrese yoksa (`.mempty`): "<İlçe> için ders programı hazırlanıyor. Bilgi almak için bize yazın." + **WhatsApp'tan bilgi alın**
     (genel hat, hazır mesaj: "Merhaba, <İlçe> ilçesindeki dersler hakkında bilgi almak istiyorum.").
   - Aramada sonuç yoksa: "Aramanızla eşleşen medrese bulunamadı."
4. **Yan sütun** (`.mside`, sağ; telefonda **harita listeden önce** gelir — tasarım: araçlar → çipler → harita → liste; "Bu hafta medreselerde" ve bilgi kutusu listenin altındadır):
   - **Malatya haritası** (`.mapbig`): ilçeye dokununca filtreler (çiplerle eşzamanlı), seçili ilçe vurgulu, medresesi olan ilçede nokta,
     lejant ve "Harita verisi: geoBoundaries (CC BY 4.0)".
   - **Bu hafta medreselerde** (`.mweek`): seçili ilçedeki (veya tümü) bu haftanın kalan ilk 5 oturumu: tarih rozeti (gün + kısa gün adı),
     tür, başlık, "Medrese · saat"; "Tüm program →" (`/programlar`, ilçe seçiliyse `?ilce=`). Boşsa "Bu hafta seçtiğiniz ilçede ders bulunmuyor."
   - **Bilgi kutusu** (`.visit`): "Tam konum haritalar uygulamasında · Sayfada ilçe ve mahalle yer alır; "Haritada aç" düğmesi medresenin
     tam konumunu açar." + **İletişim** (`/kayit-ve-iletisim#iletisim`).
5. Ortak haberdar olun kutusu ve alt bilgi.

## "Bana en yakın"

1. Düğmeye basılınca (ve yalnızca o zaman) tarayıcıdan konum istenir (`enableHighAccuracy: false`, 10 sn zaman aşımı).
2. Konum `POST /api/en-yakin` gövdesinde `{ lat, lng }` olarak gönderilir; sunucu konumu **saklamaz ve kaydetmez**.
3. Yanıt: `[{ slug, km }]` — `km` tam sayıdır (1 km'nin altı `0` → "1 km'den yakın", diğerleri "≈ {km} km"); koordinat dönmez.
4. Liste bu sıraya göre dizilir, kartlarda "≈ 3 km" etiketi görünür, ilçe filtresi "Tümü"ye döner; düğme etkin görünür ve tekrar basınca
   sıralama kalkar. Adres `?yakin=1` olur; sonuç `sessionStorage`'da 10 dakika tutulur. Sayfa `?yakin=1` ile açıldığında taze sonuç varsa
   uygulanır, yoksa konum **kendiliğinden istenmez**; düğme vurgulanır ve ziyaretçinin basması beklenir.
   Ana sayfadaki "Bana en yakın medreseyi bul" düğmesi aynı işlemi kendisi yapar, sonucu saklar ve `/medreseler?yakin=1` adresine gider.
5. İzin reddedilirse veya hata olursa: "Konum izni verilmedi; ilçenizi seçerek arayabilirsiniz." (çiplerin üstünde, `aria-live`).
6. Konumu girilmemiş medreseler sıralamanın sonunda, mesafesiz yer alır.

## Medrese paneli (`?medrese=<kısa-ad>`)

Masaüstünde sağdan 620 px (`.drawer.mdr`), telefonda alttan, en fazla ekran yüksekliğinin %92'si. Sırasıyla:

1. **Fotoğraf** (250 px; telefonda 180), kapat düğmesi, telefonda tutamaç.
2. İlçe etiketi, **ad** (h2), adres satırı "[Mahalle] Mah. · Battalgazi · Tam konum haritalar uygulamasında".
3. **Tanıtım** (`about`; boşsa "Bu medresedeki hizmetler, haftalık program ve iletişim bilgileri aşağıdadır.").
4. Eylemler (masaüstünde 4 sütun, telefonda 2): **Haritada Aç** (koyu birincil eylem; tasarım görüntüsü ve reference.css `.dr-acts .pri`) · **WhatsApp** · **Ara** · **Paylaş**.
   Konum yoksa Haritada Aç, numara yoksa Ara/WhatsApp gizlenir (genel hatta düşmez; panelde medresenin kendi iletişimi esastır).
5. **BU MEDRESEDE** — hizmetler listesi (simge + ad + zaman): `services` alanı doluysa o; boşsa medresenin haftalık derslerinden
   ("Mahalle dersi · Çarşamba 19.30") türetilir ve sona "Sohbet ve ziyaret · <ziyaret saatleri>" eklenir.
6. **HAFTALIK PROGRAM** — 7 satır (Pazartesi…Pazar); dersi olan günde "19.30 · başlık · Okunan eser: …", olmayan günde soluk "Ders yok".
   Bu haftanın istisnaları uygulanır.
7. **AYLIK VE DÖNEMLİK** — medresenin yaklaşan aylık dersleri ve dönemlik programları (tarih rozeti + başlık + "Pazar · 14.00");
   yoksa bölüm hiç görünmez.
8. **FOTOĞRAFLAR** — 3 sütunlu galeri (4:3); dokununca büyük görünüm (aynı panel içinde basit görüntüleyici, `Esc` kapatır).
   Tek fotoğraf varsa bölüm gizlenir (üstteki fotoğraf yeter).
9. **İLETİŞİM** — Sorumlu, Telefon, Ziyaret saatleri (boş olan satır gizli).
10. Alt bağlantı: "Lise, üniversite ve Kur'an-ı Kerim kayıtları için Kayıt ve İletişim →".

Panel açıkken sayfa başlığı değişmez; paylaşılan bağlantı (`/tr/medreseler?medrese=darende`) açıldığında panel açık gelir.
Paylaş metni: "<Medrese adı> · Niyazi Mısri Kültür Vakfı".

## Ana sayfadaki medrese bölümüyle ilişki

Ana sayfa listesi ve haritası bu sayfanın özetidir; ad tıklanınca bu sayfaya panel açık gelir (`/medreseler?medrese=…`).

## Kabul ölçütleri

- [ ] Liste, harita ve "Bu hafta medreselerde" ilçe seçimiyle birlikte değişir; arama Türkçe karakter duyarsız çalışır.
- [ ] Panel 1440 px'te sağdan 620 px, 390 px'te alttan açılır; içerik sırası tasarımla aynı (`--panel-tam` görüntüleri).
- [ ] `?medrese=` adresiyle gelince panel açık; geri tuşu kapatır; `Esc` kapatır; odak geri döner.
- [ ] "Haritada aç" bağlantısı `/api/harita/<kısa-ad>`; sunucu 302 ile haritalar adresine yönlendirir.
- [ ] Çalışan uygulamanın hiçbir yanıtında (HTML, RSC, API, yüklenen JS) seed koordinatları geçmez (`pnpm denetle:konum`,
      `10-test-ve-kabul.md` → "Denetim betikleri").
- [ ] "Bana en yakın" izin verilince sıralar, reddedilince açıklama gösterir; sunucu günlüğünde konum yazılmaz.
