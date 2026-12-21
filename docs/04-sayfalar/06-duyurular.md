# 04.06 · Duyurular · `/[dil]/duyurular` ve `/[dil]/duyurular/[slug]`

**Tasarım:** `design/ekranlar/{masaustu,telefon}/Duyurular.html`, `Duyuru-Ayrintisi.html`; `design/goruntuler/*/Duyurular-*.jpg`,
`Duyuru-Ayrintisi-*.jpg`.
**Veri:** Duyurular, Dersler (yaklaşan etkinlikler), Site ayarları (WhatsApp kanalı).

## Duyurular sayfası

1. **Sayfa başlığı** (`.phero.patx`, desenli koyu zemin): yol "Ana Sayfa › Duyurular", eyebrow "DUYURULAR VE HABERLER", başlık
   "Duyurular", giriş "Kayıt dönemleri, ders değişiklikleri, etkinlikler ve vakfımızdan haberler."
2. **Kategori çipleri** (`.dbar`): Tümü · Duyuru · Kayıt · Etkinlik · Haber · Faaliyet (`?kategori=`; telefonda yatay kaydırılır).
3. **Ana sütun:**
   - **Sabitlenmiş duyuru** (`.pinned`): `pinned` işaretli en yeni duyuru; "SABİTLENDİ" + kategori + tarih ("24 Ekim 2026"),
     başlık, özet, "Devamını oku →". Yalnızca "Tümü"de veya kendi kategorisi seçiliyken görünür; ızgarada tekrar etmez.
   - **Izgara** (`.ngrid`): kartlar (`.ncard`): görsel, kategori etiketi + kısa tarih ("26 Ekim"), başlık, özet. Kapak görseli olmayan
     duyuru metin kartıdır (`.ncard.tx`, desenli zemin, "Duyuruyu oku →"). Sıra: yayın tarihi, yeniden eskiye.
   - İlk 6 kart görünür; **Daha fazla göster** her basışta 6 kart daha açar (sayfayla gelen veriden; en fazla son 60 duyuru gömülür).
   - Boş: "Bu kategoride henüz duyuru yok."
4. **Yan sütun** (`.dside`; telefonda ana sütunun altında):
   - **Duyurulardan haberdar olun**: "Yeni duyurular WhatsApp kanalımızda ve telefon bildirimi olarak size ulaşsın." **WhatsApp Kanalına
     Katıl** · **Bildirimleri Aç** (ortak bildirim davranışı).
   - **Yaklaşan etkinlikler**: Dersler'den `featuredEvent` işaretli ve tarihi gelmemiş ilk 3 oturum: tarih rozeti, başlık, "Medrese · saat";
     tıklanınca `/programlar?ders=<kısa-ad>`. Yoksa kutu gizlenir.
   - **Arşiv**: gömülü duyuruların bulunduğu son 6 ay ("Ekim 2026", "Eylül 2026"…); tıklanınca `?ay=2026-10` ile o ayın duyuruları
     (kategori filtresiyle birlikte çalışır; seçili ay vurgulu, tekrar basınca kalkar).
5. Ortak haberdar olun kutusu ve alt bilgi.

## Duyuru ayrıntısı · `/[dil]/duyurular/[slug]`

1. **Başlık** (`.phero.patx`): yol "Ana Sayfa › Duyurular › <Kategori>", başlık (h1), meta: kategori etiketi · "24 Ekim 2026" ·
   "2 dakikalık okuma" (metnin kelime sayısından, dakikada 200 kelime, en az 1).
2. **Makale** (`.art`): kapak görseli (varsa) ve zengin metin (`.prose`: ara başlıklar, maddeler, kalın vurgular). Altında **Paylaş:**
   WhatsApp (`https://wa.me/?text=<başlık + bağlantı>`), X (`https://x.com/intent/post?url=…&text=…`), Facebook
   (`https://www.facebook.com/sharer/sharer.php?u=…`), bağlantıyı kopyala. Paylaşım düğmeleri sayfaya dış betik yüklemez.
3. **Özet bilgi kutusu** (`.keyinfo`, masaüstünde sağda yapışkan; telefonda metnin altında): `summary` alanları — Son başvuru, Dönem,
   Yer, Bilgi (telefon) — doluysa görünür. Düğmeler: **WhatsApp'tan Yaz** (ilgili kayıt programının varsayılan iletişim noktası, yoksa genel
   hat) ve **Kayıt ve İletişim →** (kayıt kategorisinde `?program=` ile). Hiç özet alanı yoksa kutu yalnızca düğmelerle görünür.
4. **Diğer duyurular**: eyebrow "DİĞER DUYURULAR" + "Tüm duyurular →"; aynı dildeki en yeni 3 duyuru (bu duyuru hariç).
5. Ortak haberdar olun kutusu ve alt bilgi.

- Yayımlanmamış (taslak), çöpteki veya silinmiş duyurunun adresi 404 verir. Kısa adı değişen duyurunun eski adresi `308` ile yeni adrese gider
  (`previousSlugs`; `12-yonetim-paneli.md` → "Adres değişince eski bağlantılar çalışır").
- `<head>`: başlık, özet, kapak görseli (Open Graph), `NewsArticle` yapısal verisi (`datePublished`, `image`, `publisher`).

## Duyuru yayın akışı (panel)

- Editör kaydı **Yayınla** ile yayınlar; yayın anında `publishedAt` yoksa bugüne ayarlanır.
- `sendNotification` işaretliyse ve duyuru ilk kez yayınlanıyorsa, kanca bildirim kuyruğuna iş ekler (`08-entegrasyonlar.md`);
  gönderim bir kez yapılır (`notificationSentAt` zaman damgası).
- Panelde duyuru ekranında "WhatsApp metnini kopyala" düğmesi: "<başlık>\n<özet>\n<bağlantı>" metnini panoya kopyalar (kanal paylaşımı elle).

## Kabul ölçütleri

- [ ] Kategori ve arşiv filtreleri birlikte çalışır, adrese yazılır; sabitlenmiş duyuru kurala göre görünür/gizlenir.
- [ ] Görselsiz duyuru metin kartı olarak görünür; "Daha fazla göster" 6'şar açar ve bitince kaybolur.
- [ ] Ayrıntı sayfası tasarımla aynı; özet bilgi kutusu yalnızca dolu alanları gösterir; paylaşım bağlantıları doğru.
- [ ] Taslak duyuru herkese açık sayfalarda, aramada ve site haritasında görünmez.
- [ ] Yaklaşan etkinlikler ve Diğer duyurular doğru kaynaktan gelir; tarih geçince yaklaşan etkinliklerden düşer.
