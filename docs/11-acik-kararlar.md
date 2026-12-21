# 11 · Açık kararlar ve vakıftan beklenen bilgiler

Bunlar yapımı **durdurmaz**. Her madde için parantezdeki varsayımla ilerlenir; bilgi gelince yalnızca panelden içerik girilir
(kod değişmez). Kod tarafında yer tutucu yazılmaz; yer tutucular seed verisindedir.

## Vakıftan beklenen bilgiler (panelden girilecek)

| # | Bilgi | Nerede | Şimdilik |
|---|---|---|---|
| 1 | Vakfın kuruluş yılı ve kilometre taşları | Vakfımız sayfası → tarihçe, kilometre taşları | `[kuruluş yılı]`, `[YIL]` |
| 2 | Yönetim kurulu üyelerinin adları, görevleri (fotoğraf isteğe bağlı) | Yönetim kurulu | `[Ad Soyad]` + görev |
| 3 | Medreselerin mahalleleri, fotoğrafları, harita konumları ve yapılan hizmetler | Medreseler | `[Mahalle]`, örnek fotoğraf, ilçe merkezi koordinatı |
| 4 | Program ve bölgeye göre kayıt sorumluları: ad, telefon, WhatsApp, görüşme saatleri, **yayın onayı** | İletişim noktaları | `[Ad Soyad]`, `[Telefon]`, `[Görüşme saatleri]` |
| 5 | Vakıf merkezinin telefonu, WhatsApp hattı, e-postası, ziyaret saatleri | Site ayarları | `[Telefon]`, `[E-posta]`, `[Saatler]` |
| 6 | WhatsApp kanal bağlantısı ve sosyal medya hesapları | Site ayarları | boş (düğmeler gizli) |
| 7 | Gerçek ders listesi; dersi verenlerin adları gösterilecek mi? | Dersler | tasarımdaki örnek dersler; ders veren boş (satır gizli) |
| 8 | Eğitimler ücretli mi? | Site ayarları → SSS | `[Ücret bilgisi buraya yazılacak.]` |
| 9 | Kur'an-ı Kerim duyurusundaki yaş aralığı ve seviye bilgisi | Duyurular | `[Yaş aralığı ve seviye bilgisi]` |
| 10 | Gerçek fotoğraflar (hanım görünmeyen) | Medya | Onaylı tasarım görsellerinden kırpılmış düşük çözünürlüklü yer tutucular |
| 11 | Tanıtım filmi (YouTube bağlantısı) | Site ayarları → `promoVideo` | boş (oynatma düğmesi gizli) |
| 12 | Logo (vektör), uygulama simgesi ve paylaşım görseli; alan adı | Görünüm ve düzen → Marka; ortam değişkenleri | `amblem.svg` (tasarımdaki amblem, geçici), paketteki `uygulama-simgesi-512.png` ve `paylasim-1200x630.png` |
| 13 | Yönetim paneline girecek kişiler, e-posta adresleri ve rolleri (yönetici · editör · çevirmen ve dilleri) | Cloudflare Access, Payload kullanıcıları | İlk yönetici seed ile; diğerleri teslimde |

## Kararlar (varsayımla ilerlenen)

| # | Soru | Varsayım |
|---|---|---|
| A | "Müftülük iş birliğiyle" ifadesi teyitli mi? | Kalır; Kur'an-ı Kerim programının `stamp` alanından tek tıkla kaldırılabilir. Vakfımız ve ana sayfa kart metinlerinde de geçer (panelden düzenlenir). |
| B | Kürtçe için yalnızca Kurmancî mi, Soranî de mi? | Yalnızca Kurmancî (Latin harfli, `ku`). |
| C | Çevirileri kim yapacak; makine taslağı olsun mu? | **İçerik:** vakfın gönüllü çevirmenleri, panelden. **Arayüz metinleri:** taslak çeviri hazırlanır, anadil konuşuru kontrol eder (`07-cok-dillilik-ve-rtl.md` → "Çeviri politikası"). Arapçada onaylı tasarımdaki metinler hazırdır. |
| D | Arapçada rakamlar Latin mi Arap mı? | Latin (0–9). |
| E | Sunucu yeri | Hetzner (Almanya/Finlandiya); yerli sağlayıcı istenirse mimari aynı kalır. |
| F | Diyanet Namaz Vakti API hesabı vakıf adına alınacak mı? | Evet; alınana kadar Aladhan (Diyanet yöntemi) yedek kaynak. |
| G | Sayfa adresleri tüm dillerde Türkçe mi kalsın? | Evet (`/en/medreseler`). |
| H | Hangi diller ilk gün yayında olacak? | Vakıf karar verir: Diller ve yasal metinler → `languages` (yalnızca yönetici). Seed'de beşi de açık (tasarımdaki gibi); arayüz çevirisi kontrol edilmemiş dil yayın öncesinde kapatılır, içerik çevirisi geldikçe açılır. |
| I | Hangi tema kullanılacak? | Öntanımlı Zümrüt + Gün batımı (onaylı tasarım). Lacivert, Kömür ve Mavi saat panelden seçilebilir hazır seçeneklerdir; tasarım aracındaki denemelerden türetilmiştir ve kullanıcıya önizleme görseliyle (`design/goruntuler/temalar/`) gösterilmiştir. Seçim yöneticinindir; geri dönüş tek tıktır. |
| J | Editör ayrıca onaysız yayınlayabilsin mi? | Evet (kullanıcı kararı): editör önizler ve kendisi yayınlar. Görünüm, arayüz metinleri, diller, yasal metinler, yayın onayı alanları, kalıcı silme ve Acil kaldır yöneticidedir. |

## Teyit bekleyen dış koşullar

- **Diyanet API:** hesap açma yolu ve kullanım koşulları teyit edilmeli (servis sayfası ve kılavuz 31 Ekim'de okundu: uç noktalar ve istek sınırları
  `08-entegrasyonlar.md`'de; sınırlar kılavuzda günde 5, sayfada 10 — kod günde 4 istekle ikisinin altında kalır). Hesap alınınca yapılacaklar:
  `DIYANET_EMAIL`/`DIYANET_PASSWORD` ortama yazılır, 12 yerin `diyanetId` değerleri bulunup `src/lib/vakitler/yerler.ts`'e girilir, "Monthly" isteğinin hangi
  günleri döndürdüğü (bugünden 30 gün mü, takvim ayı mı; gelecek ayı kapsıyor mu) gerçek yanıtla doğrulanır.
- **Hetzner stok durumu:** CX23 "mevcut değil" görünüyordu; alternatif CPX22 veya yerli VPS (`09-yayin-ve-isletim.md`).
- **Hukuk:** KVKK aydınlatma metni, çerez politikası ve künye taslakları yayından önce bir hukukçuya kontrol ettirilmeli.
