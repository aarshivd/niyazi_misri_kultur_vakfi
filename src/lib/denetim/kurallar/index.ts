// Kayıt kuralları kaydı: koleksiyon veya tekil kayıt kısa adı → kural. Sunucu (yayın kancası) ve tarayıcı (denetim kutusu) aynı tablodan okur; taslaklı her
// koleksiyon ve tekil kayıt için bir satır VARDIR (tests/integration/denetim-kayitlari.int.test.ts zorlar). Yeni içerik koleksiyonu = yeni satır.
import type { AsenkronKayitKurali, KayitKurali } from '../tipler'
import {
  arayuzMetniKurallari,
  dersKurallari,
  duyuruKurallari,
  eserKurallari,
  gununSozuKurallari,
  iletisimNoktasiKurallari,
  kayitProgramiKurallari,
  medreseKurallari,
  risaleKurallari,
  siteAyarlariKurallari,
  takvimNotuKurallari,
  vakfimizKurallari,
  yasalMetinKurallari,
  yonetimKuruluKurallari,
} from './icerik'
import { gorunumKurallari, gorunumOkunurlukKurallari } from './gorunum'
import { adresDegisiyor } from './ortak'
import { sayfaBlokKurallari } from './pages'

// Sayfalar: ilk blok başlık olmalı ve tek olmalı, aynı tonda art arda blok uyarısı; kısa ad değişince yönlendirme bilgisi.
const sayfaKurallari: KayitKurali = (veri, baglam) => [...adresDegisiyor(veri, baglam), ...sayfaBlokKurallari(veri.layout)]

export const kayitKurallari: Record<string, KayitKurali> = {
  // Koleksiyonlar
  announcements: duyuruKurallari,
  lessons: dersKurallari,
  'calendar-notes': takvimNotuKurallari,
  madrasas: medreseKurallari,
  'registration-programs': kayitProgramiKurallari,
  'contact-points': iletisimNoktasiKurallari,
  works: eserKurallari,
  'daily-quotes': gununSozuKurallari,
  'board-members': yonetimKuruluKurallari,
  pages: sayfaKurallari,
  'ui-texts': arayuzMetniKurallari,
  // Tekil kayıtlar
  'site-settings': siteAyarlariKurallari,
  'admin-settings': yasalMetinKurallari,
  appearance: gorunumKurallari,
  'about-page': vakfimizKurallari,
  'risale-page': risaleKurallari,
}

// Çözümleyiciye (medya parlaklığı…) ihtiyaç duyan kurallar: motor eşzamanlı kuraldan sonra bekler. Çözümleyici yoksa boş döner.
export const asenkronKayitKurallari: Record<string, AsenkronKayitKurali> = {
  appearance: gorunumOkunurlukKurallari,
}
