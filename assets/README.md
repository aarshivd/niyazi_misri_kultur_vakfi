# assets/ · Görseller, harita, simgeler, logo

| Klasör / dosya | Projedeki yeri | Not |
|---|---|---|
| `images/*.webp` (15 dosya) | 14'ü seed ile Medya koleksiyonuna **paket görseli** olarak yüklenir (`seed/medya.json`, `packageDefault`) ve Görünüm ve düzen'in görsel yuvalarına ve içerik kayıtlarına bağlanır; kopyaları `public/varsayilan/`'da durur (yuva görseli bulunamazsa yedek, "Varsayılana dön"). `sis.webp` yalnızca CSS dokusudur → `public/textures/sis.webp` | Onaylı tasarım görsellerinden kırpılmış **yer tutucular** (mekân, kitap, şehir, manzara); düşük çözünürlüklü. Gerçek fotoğraflar panelden yüklenince değişir. İnsan figürlü görsel yoktur. |
| `geo/malatya-ilceler.json` | `src/lib/geo/malatya-ilceler.json` (MalatyaMap bileşenine içe aktarılır; ayrı ağ isteği yok) | 13 ilçenin SVG yolları (`d`) ve etiket noktaları (`c`), `viewBox 0 0 600 525`. Kaynak geoBoundaries ADM2, CC BY 4.0 (atıf zorunlu). |
| `icons/icons.svg` | `public/icons.svg` | 53 simgelik `<symbol>` seti; kullanım `<svg class="ico"><use href="/icons.svg#i-arrow"/></svg>` |
| `icons/tek/*.svg` | gerekirse bileşen içine | Aynı simgeler tek tek |
| `logo/amblem.svg` | Seed ile Medya'ya yüklenir (`klasor: logo`) → Görünüm ve düzen → `logo`; sitede `/simge/logo` (yuva boşsa `public/varsayilan/amblem.svg`) | Tasarımdaki altın amblem; vakfın resmî logosu gelene kadar geçici. Logo panelden değiştirilir |
| `logo/uygulama-simgesi-512.png` | Seed → Görünüm ve düzen → `appIcon` (`/simge/<ad>` simgeleri bundan üretilir); kopyası `public/varsayilan/`; `appIcon` boşken kullanılan `public/simgeler/` paket simgelerinin kaynağı | Amblemden üretilmiş kare simge |
| `logo/paylasim-1200x630.png` | Seed → Görünüm ve düzen → `shareImage` (kendi görseli olmayan sayfaların paylaşım görseli); kopyası `public/varsayilan/` | |
| `logo/amblem-currentcolor.svg` | Yönetim paneli markası (`admin.components.graphics`; renk `currentColor`) | Sitedeki logo panelden gelir (`/simge/logo`) |

Görsel kullanım yerleri ve alt metinleri: `seed/medya.json`. Fotoğraf kuralları: `docs/05-icerik-kurallari.md` → "Fotoğraf kuralları".
