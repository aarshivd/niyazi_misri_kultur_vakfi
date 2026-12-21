// Site durumu kontrollerinin ortak üst verisi (docs/12 → "Kontroller" tablosu): ekrandaki grup, öntanımlı seviye, "neden önemli" ve "nasıl düzeltilir".
// Tek yerde durur; kontrol işlevleri yalnızca "ne bulundu" iletisini ve bağlantıyı üretir.
import type { SiteBulgusu, SiteSeviyesi } from './tipler'
import { yoneticiAdresiMi } from './yardimci'

type Meta = { alan: string; seviye: SiteSeviyesi; neden: string; cozum: string }

export const ALANLAR = {
  kayit: 'Kayıt ve iletişim',
  icerik: 'İçerik',
  gorsel: 'Görseller',
  gorunum: 'Görünüm ve düzen',
  baglanti: 'Bağlantılar',
  dil: 'Diller ve çeviri',
  sistem: 'Sistem ve işler',
} as const

export const META: Record<string, Meta> = {
  'yer-tutucu': { alan: ALANLAR.icerik, seviye: 'warning', neden: 'Ziyaretçi köşeli parantezli metin görür.', cozum: 'Alanı gerçek bilgiyle doldurun.' },
  'alt-metin': { alan: ALANLAR.gorsel, seviye: 'warning', neden: 'Ekran okuyucu görseli tanıtamaz.', cozum: 'Alt metni yazın; süs görseliyse "süs görseli" olarak işaretleyin.' },
  'dusuk-cozunurluk': { alan: ALANLAR.gorsel, seviye: 'warning', neden: 'Görsel bulanık görünür.', cozum: 'Daha büyük bir görsel yükleyin.' },
  okunurluk: { alan: ALANLAR.gorunum, seviye: 'warning', neden: 'Başlık görselin üstünde zor okunur.', cozum: 'Örtü koyuluğunu artırın veya daha koyu bir görsel seçin.' },
  'kayit-tarihi-gecti': { alan: ALANLAR.kayit, seviye: 'warning', neden: 'Site "Kayıtlar kapandı" gösterir.', cozum: 'Programı kapatın veya son tarihi uzatın.' },
  'acik-kayit-yok': { alan: ALANLAR.kayit, seviye: 'info', neden: 'Ana gösterimdeki kayıt hapı gizli.', cozum: 'Kayıt açılacaksa bir programı "açık" yapın.' },
  'kayit-iletisimsiz': { alan: ALANLAR.kayit, seviye: 'error', neden: 'Ana sayfa kayıt düğmeleri genel hatta düşer ya da gizlenir.', cozum: 'Programa yayında ve numaralı bir iletişim noktası seçin.' },
  'sorumlu-eksik': { alan: ALANLAR.kayit, seviye: 'warning', neden: 'O seçimde genel hat gösterilir.', cozum: 'İlgili program ve bölge için bir kayıt sorumlusu ekleyin.' },
  'yayin-onayi': { alan: ALANLAR.kayit, seviye: 'info', neden: 'Ad ve kişisel numara sitede gizli kalır.', cozum: 'Kişiden yayın onayı alındıysa işaretleyin (yalnızca yönetici).' },
  'genel-hat-yok': { alan: ALANLAR.kayit, seviye: 'error', neden: 'Ara ve WhatsApp düğmeleri ile yedek hat gizlenir.', cozum: 'Site ayarları → İletişim bölümünü doldurun.' },
  'ust-serit-suresi': { alan: ALANLAR.icerik, seviye: 'info', neden: 'Üst şerit sitede gizlendi.', cozum: 'Şeridi kapatın veya bitiş tarihini güncelleyin.' },
  'kirik-baglanti': { alan: ALANLAR.baglanti, seviye: 'error', neden: 'Bağlantı 404 sayfasına veya olmayan bir bölüme gider.', cozum: 'Bağlantıyı düzeltin.' },
  'eski-adres': { alan: ALANLAR.baglanti, seviye: 'warning', neden: 'Eski adres yönlendirmeyle çalışır ama güncel değildir.', cozum: 'Bağlantıya yeni adresi yazın.' },
  'medrese-konum': { alan: ALANLAR.icerik, seviye: 'warning', neden: '"Haritada aç" gizlenir; medrese "Bana en yakın" sonuçlarında yer almaz.', cozum: 'Medresenin konumunu girin.' },
  'yaklasan-ders-yok': { alan: ALANLAR.icerik, seviye: 'warning', neden: 'Ana sayfada "Bu seçimde yaklaşan ders yok" görünür.', cozum: 'Derslerin gün, saat ve etkin durumunu kontrol edin.' },
  'vecize-yok': { alan: ALANLAR.icerik, seviye: 'warning', neden: 'Ana gösterimdeki söz kartı gizlenir.', cozum: 'Yayındaki bir vecizeyi "ana gösterimde göster" olarak işaretleyin.' },
  'ana-sayfa-sayilari': { alan: ALANLAR.icerik, seviye: 'warning', neden: 'Ana sayfa bölümünde eksik kart görünür.', cozum: 'Eksik hizmet veya eser ekleyin.' },
  'sabit-duyuru': { alan: ALANLAR.icerik, seviye: 'info', neden: 'Yalnızca en yeni sabitlenmiş duyuru öne çıkar.', cozum: 'Diğerlerinin sabitliğini kaldırın.' },
  'bildirim-gitmedi': { alan: ALANLAR.icerik, seviye: 'warning', neden: 'Duyuru için telefon bildirimi gönderilmedi.', cozum: 'Değişiklik günlüğüne ve bildirim ayarlarına bakın; gerekirse duyuruyu yeniden yayınlayın.' },
  'ceviri-eksik': { alan: ALANLAR.dil, seviye: 'info', neden: 'Çevirisi tamamlanmamış içerik Türkçe notla gösterilir.', cozum: 'Çevirmene iletin.' },
  'dil-kontrolsuz': { alan: ALANLAR.dil, seviye: 'warning', neden: 'Anadil kontrolünden geçmemiş arayüz çevirisi yayında.', cozum: 'Dili kapatın veya çeviriyi kontrol ettirin.' },
  'arayuz-varsayilan-degisti': { alan: ALANLAR.dil, seviye: 'warning', neden: 'Değiştirdiğiniz metin eski öntanımlıya göre yazılmıştı; eski metin görünmeye devam eder.', cozum: 'Metni gözden geçirin veya varsayılana dönün.' },
  'arayuz-anahtar-yok': { alan: ALANLAR.dil, seviye: 'info', neden: 'Bu metin artık sitede kullanılmıyor; etkisi yok.', cozum: 'Kaydı silin.' },
  'bitisik-bolum': { alan: ALANLAR.gorunum, seviye: 'warning', neden: 'Koyu-açık ritim bozulur.', cozum: 'Araya karşıt tonlu bir bölüm koyun.' },
  'sayfa-baglantisiz': { alan: ALANLAR.baglanti, seviye: 'info', neden: 'Ziyaretçi sayfayı bulamaz.', cozum: 'Sayfayı alt bilgiye veya bir düğmeye bağlayın.' },
  'taslak-bekliyor': { alan: ALANLAR.icerik, seviye: 'info', neden: 'Değişiklik sitede yok; taslakta bekliyor.', cozum: 'Yayınlayın veya taslağı bırakın.' },
  'zamanli-yayin': { alan: ALANLAR.sistem, seviye: 'info', neden: 'Zamanlanmış değişiklik zamanı gelince kendiliğinden yapılır.', cozum: 'Zamanı değiştirmek için kaydı açın.' },
  'zamanli-yayin-hatasi': { alan: ALANLAR.sistem, seviye: 'error', neden: 'Beklenen içerik yayında değil.', cozum: 'Kaydı açıp engeli giderin, yeniden yayınlayın veya zamanlayın.' },
  'eksik-gorsel': { alan: ALANLAR.gorsel, seviye: 'warning', neden: 'Tasarımdaki yedek görsel çiziliyor.', cozum: 'Yeni bir görsel seçin.' },
  'cop-kutusu': { alan: ALANLAR.icerik, seviye: 'info', neden: 'Silinen kayıtlar çöp kutusunda bekliyor.', cozum: 'Geri yükleyin veya kalıcı silin (yönetici).' },
  'namaz-vakti': { alan: ALANLAR.sistem, seviye: 'error', neden: 'Vakit kartı "Vakitler şu an yüklenemedi" der.', cozum: 'Namaz vakitleri yedek görevini çalıştırın (Coolify → zamanlanmış görevler).' },
  'namaz-kaynagi': { alan: ALANLAR.sistem, seviye: 'info', neden: 'Kaynak satırı "hesaplanmış vakitler" der.', cozum: 'Diyanet hesabını kontrol edin.' },
  'is-gecikti': { alan: ALANLAR.sistem, seviye: 'error', neden: 'Saate bağlı içerik eskir.', cozum: 'Coolify → zamanlanmış görevleri kontrol edin.' },
  'gece-denetimi': { alan: ALANLAR.sistem, seviye: 'error', neden: 'Son gece denetiminde sorun bulundu.', cozum: 'Bulgu satırındaki bağlantıdan düzeltin.' },
}

export type BulguGirdisi = { mesaj: string; duzelt?: string; yalnizYonetici?: boolean; seviye?: SiteSeviyesi; adres?: string; cozum?: string; neden?: string }

/** Üst veriyle birleştirilmiş bulgu kurar. */
export function bulgu(kimlik: string, g: BulguGirdisi): SiteBulgusu {
  const m = META[kimlik]
  if (!m) throw new Error(`Bilinmeyen site durumu kontrolü: ${kimlik}`)
  return {
    kimlik,
    alan: m.alan,
    seviye: g.seviye ?? m.seviye,
    mesaj: g.mesaj,
    neden: g.neden ?? m.neden,
    cozum: g.cozum ?? m.cozum,
    ...(g.duzelt ? { duzelt: g.duzelt } : {}),
    // Düzeltme yeri yalnızca yöneticinin yazabildiği bir kayıtsa (Görünüm ve düzen, Diller ve yasal metinler, Arayüz metinleri) editöre "Yöneticiye iletin" yazılır.
    ...(g.yalnizYonetici || yoneticiAdresiMi(g.duzelt) ? { yalnizYonetici: true } : {}),
    ...(g.adres ? { adres: g.adres } : {}),
  }
}
