# Niyazi Mısri Kültür Vakfı · web sitesi

Malatya'daki Niyazi Mısri Kültür Vakfı için beş dilli (tr, en, ar, ku, zza) tanıtım ve hizmet sitesi ve Payload yönetim paneli. Tek Next.js
uygulaması; Payload CMS içinde, PostgreSQL, medya Cloudflare R2'de. Bu depo kararları, onaylı tasarımı (ekranlar, görüntüler, stil değerleri),
teknik mimariyi, veri modelini, örnek veriyi ve arayüz metinlerini de içerir.

Site yayına girdikten sonra **her şey yönetim panelinden düzenlenir** (logo, tema, görseller, ana sayfa bölüm sırası, alt bilgi, arayüz
metinleri, içerik, yeni sayfalar). Her değişiklik önce taslak olarak kaydedilir ve canlı önizlemede görülür; siteyi bozacak değer
yayınlanamaz; her şey geri alınabilir; Site durumu ekranı sorunları çözüm bağlantısıyla gösterir. Ayrıntı: `docs/12-yonetim-paneli.md`.

## Ne gerekiyor?

| Araç | Not |
|---|---|
| Node.js 24 (≥ 24.22.1) | `nvm install 24` veya nodejs.org |
| pnpm | `corepack enable` (Node ile gelir) |
| Docker Desktop | Yerel PostgreSQL için |
| Git | Sürüm kontrolü |
| İnternet | Paket kurulumu ve kütüphane belgeleri |

## Nasıl başlanır?

```
pnpm install
cp .env.example .env        # değerleri düzenleyin
docker compose up -d        # yerel PostgreSQL
pnpm seed                   # örnek veri ve yönetici hesabı
pnpm dev                    # http://localhost:3000/tr · panel: /admin
```

İlk açılışta geliştirme sunucusu her sayfayı derler ve şemayı eşitler; daha hızlı açılış için `pnpm dev:hizli` (şema eşitlemesi kapalı; şema
değişmediyse kullanın). Üretim davranışı (önbellek, görsel işleme) için `pnpm build && pnpm start`.

## Klasörler

| Klasör / dosya | İçerik |
|---|---|
| `docs/` | Kararlar, site yapısı, mimari, tasarım sistemi, sayfa sayfa gereksinimler, veri modeli, diller, entegrasyonlar, yayın, testler, açık konular, yönetim paneli |
| `design/` | Onaylı tasarım: referans görseller, ekranların HTML kopyaları, ekran görüntüleri, stil değerleri, Tailwind teması, panelden seçilebilen hazır temalar (`temalar.css`) ve önizlemeleri |
| `assets/` | Yer tutucu fotoğraflar, Malatya ilçe haritası verisi, simge seti, logo |
| `seed/` | Panelin ilk açılışta dolu gelmesi için örnek veri (tasarımdaki verilerin aynısı) |
| `i18n/` | Arayüz metinleri (Türkçe tam; Arapça örnek; diğer diller taslak olarak çevrilir ve anadil kontrolü bekler) |
| `.env.example`, `docker-compose.yml`, `docker/`, `.nvmrc`, `.gitignore` | Ortam ayarları (yerel PostgreSQL ana ve test veritabanıyla açılır) |

## Tasarıma bakmak

- Ana sayfanın onaylı görselleri: `design/referans/`.
- Her ekranın tarayıcıda açılabilen kopyası: `design/ekranlar/masaustu/*.html` ve `design/ekranlar/telefon/*.html`
  (çift tıklayıp açın; telefon ekranları için tarayıcıyı daraltın).
- Ekran görüntüleri: `design/goruntuler/`.
- Neyin neden referans görselden farklı olduğu: `design/README.md` → "Referanstan farklar".
- Panelden seçilebilen hazır temaların önizlemeleri: `design/goruntuler/temalar/` (öntanımlı Zümrüt + Gün batımı).

## Vakıftan beklenen bilgiler

Sitede köşeli parantezli yer tutucular (`[Telefon]`, `[Ad Soyad]`, `[Mahalle]`…) var. Bunlar kodu değil, panel içeriğini bekliyor;
liste `docs/11-acik-kararlar.md`'de. Bilgiler geldikçe yönetim panelinden (`/admin`) girilir, kod değişmez.

## Maliyet

Aylık yaklaşık 6–10 € (sunucu ve isteğe bağlı yedek kutusu); alan adı ayrı. Ücretli servis kullanılmaz. Ayrıntı: `docs/09-yayin-ve-isletim.md`.

## Komutlar

`pnpm dev` (geliştirme) · `pnpm build && pnpm start` (üretim) · `pnpm test` · `pnpm test:e2e` · `pnpm test:visual` · `pnpm test:panel` ·
`pnpm test:dayaniklilik` · `pnpm seed` · `pnpm denetle:icerik` · `pnpm denetle:konum`. Diğer komutlar: `package.json` → `scripts`; test ve kabul ayrıntısı `docs/10-test-ve-kabul.md`.

## Yedekten dönüş

Yedekleme ve sunucu kurulumu: `docs/09-yayin-ve-isletim.md`.
