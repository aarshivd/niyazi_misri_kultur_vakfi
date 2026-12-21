# 04.08 · Yasal sayfalar, hata ve çevrim dışı sayfaları

Bu sayfaların tasarımda ayrı ekranı yoktur. **Yeni görünüm üretilmez**; duyuru ayrıntısı sayfasının parçalarıyla kurulur:
desenli sayfa başlığı (`.phero.patx`) + açık zeminde (`.sec.light` + `.mist-bg`) tek sütun uzun metin (`.prose`, en fazla 760 px) +
ortak haberdar olun kutusu + alt bilgi. Referans: `design/ekranlar/masaustu/Duyuru-Ayrintisi.html` (özet kutusu ve diğer duyurular olmadan).

## Yasal sayfalar

| Adres | Başlık | İçerik kaynağı |
|---|---|---|
| `/[dil]/kvkk` | KVKK Aydınlatma Metni | Diller ve yasal metinler (`admin-settings`) → `legal.kvkk` (zengin metin, yerelleştirilmiş; yalnızca yönetici düzenler ve yayınlar) |
| `/[dil]/cerez-politikasi` | Çerez Politikası | `admin-settings` → `legal.cookies` |
| `/[dil]/kunye` | Künye | `admin-settings` → `legal.imprint` |

- Sayfa başlığında yol ("Ana Sayfa › KVKK Aydınlatma Metni"), başlık ve "Son güncelleme: <tarih>" (`legal.updatedAt`).
- Seed'de üç metnin **taslağı** vardır (`seed/diller-ve-yasal.json`); başlarında "[Taslak — yayından önce hukukçu kontrolünden geçmeli]"
  notu bulunur. Taslaklar şu gerçekleri yansıtır ve bu gerçekler değişirse metin de güncellenir:
  - Sitede form yoktur; ziyaretçiden ad, telefon, e-posta toplanmaz.
  - Kayıt görüşmeleri WhatsApp veya telefonla yapılır; bu görüşmelerde paylaşılan bilgiler vakfın iç kurallarına göre saklanır.
  - Bildirim aboneliği: tarayıcının ürettiği abonelik adresi ve seçilen dil saklanır; abonelikten çıkınca silinir.
  - "Bana en yakın" için gönderilen konum yalnızca o anki sıralama için kullanılır, saklanmaz.
  - Çerezler: yalnızca zorunlu dil tercihi çerezi (`NEXT_LOCALE`). Tanıtım filmi YouTube'un çerezsiz adresinden ve yalnızca oynatma
    düğmesine basılınca yüklenir. İstatistik aracı kullanılmaz (kullanılırsa çerezsiz bir araç seçilir ve metin güncellenir).
  - Sunucu Almanya veya Finlandiya'dadır (Hetzner); görseller Cloudflare R2'de saklanır.
  - Veri sorumlusu: Niyazi Mısri Kültür Vakfı · iletişim: Site ayarlarındaki e-posta ve telefon.
- Künye: vakfın unvanı, ilçe/il, iletişim, sitenin hazırlanma yılı; Risale-i Nur tanıtımlarının kaynakları; harita verisi atfı
  ("geoBoundaries, CC BY 4.0"); fotoğrafların vakfa ait olduğu notu.

## 404 · Sayfa bulunamadı

- `src/app/(frontend)/[locale]/not-found.tsx`: desenli sayfa başlığında başlık "Sayfa bulunamadı", giriş "Aradığınız sayfa taşınmış veya
  kaldırılmış olabilir." Düğmeler: **Ana Sayfa** (altın), **Programlar** ve **Medreseler** (çizgili, `.btn-line` karşılığı koyu zeminde `.btn-ghost`).
- `src/app/(frontend)/[locale]/[...rest]/page.tsx` önce tek parçalı adresi yayındaki Sayfalar kayıtlarında arar (görev 14; eski kısa ad `308`),
  bulamazsa `notFound()` çağırır: dil önekli bilinmeyen her adres (`/tr/yok-boyle`) dil
  düzeninde (üst çubuk ve alt bilgiyle) bu 404'ü gösterir. Dil öneki olmayan bilinmeyen adresler `proxy.ts` tarafından dil önekine
  yönlendirilir, sonra aynı 404 olur. Kök `src/app/not-found.tsx` (proxy dışında kalan nadir durumlar) kendi `<html lang="tr">`'siyle
  sade bir sayfa ve `/tr` bağlantısıdır; kök `src/app/layout.tsx` yalnızca `children` döner (next-intl kalıbı).
- HTTP durum kodu 404; `noindex`.

## Hata sayfası

- `error.tsx`: aynı düzen; başlık "Bir sorun oluştu", giriş "Sayfa şu an yüklenemedi. Biraz sonra yeniden deneyin.", düğme
  **Yeniden dene** (`retry()`: Next 16'da sunucudan yeniden getirir; `reset()` yalnızca hata durumunu temizler) ve **Ana Sayfa**. Hata ayrıntısı
  ziyaretçiye gösterilmez, sunucu günlüğüne yazılır. `PageHero` sunucu bileşeni olduğundan hata sayfası aynı sınıflarla kendi başlığını çizer (ekmek yok).

## Çevrim dışı sayfası (servis çalışanı)

- Serwist yedek sayfası `/~offline`: `src/app/(offline)/~offline/page.tsx`, kendi kök düzeniyle (`(offline)/layout.tsx`: `<html lang="tr">`,
  aynı yazı tipleri ve `globals.css`; dil öneki yok, `proxy.ts` dışında). Sayfa beş dilin `common.offlineTitle` / `common.offlineText`
  metinlerini gömülü taşır (panel metin değişiklikleri burada geçerli değildir: sayfa veritabanı olmadan derlenir). İstemcide dil şu sırayla seçilir: adresteki dil öneki
  (servis çalışanı sayfayı istenen adreste sunar: `/en/vakfimiz` açılamadıysa adres `/en/…` kalır), `NEXT_LOCALE` çerezi, tarayıcı dili, Türkçe; Arapçada `lang="ar" dir="rtl"` yapar.
  Sayfa açıkken 5 saniyede bir `/api/saglik`'a bakar ve `online` olayını dinler; bağlantı gelince kendini yeniler.
  İçerik: logo, "İnternet bağlantısı yok", "Bağlantınız geri geldiğinde sayfayı yenileyin. Daha önce açtığınız sayfalar çevrim dışı da
  açılabilir." ve **Yeniden dene** (`location.reload()`).
- Önbellekleme: sayfalar için "ağ önce, yoksa önbellek"; görseller ve yazı tipleri için "önbellek önce" (en fazla 60 görsel, 30 gün).
  `/admin` ve `/api/` hiçbir zaman önbelleğe alınmaz.

## Kabul ölçütleri

- [x] Üç yasal sayfa beş dilde açılır (çevirisi yoksa Türkçe metin + "Bu içerik henüz çevrilmedi" notu).
- [x] Alt bilgideki yasal bağlantılar doğru adreslere gider; "Açık Rıza Metni" bağlantısı yoktur.
- [x] 404 ve hata sayfaları tasarım diliyle uyumludur, yeni renk veya bileşen içermez.
- [x] Uçak kipinde daha önce açılmış sayfa açılır, açılmamış sayfada çevrim dışı sayfası görünür (`tests/e2e/pwa.spec.ts`; görev 16).
