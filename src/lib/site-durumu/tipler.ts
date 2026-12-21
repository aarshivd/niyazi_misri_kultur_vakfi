// Site durumu (docs/12 → "Site durumu"): sitenin bütün sorunlarını çözüm bağlantısıyla gösteren ekran ve gece denetimi için ortak tipler.
// Kontroller SAF işlevlerdir: yüklenmiş `SiteVerisi` ve `simdi` alır, bulgu döner (Payload'a dokunmaz; yükleme `veri.ts`'tedir). Böylece her kontrol sahte veriyle birim testlenir.
import type { SistemDurumu } from '../sistem-durumu'

export type SiteSeviyesi = 'error' | 'warning' | 'info'
export type Belge = Record<string, unknown>

export type SiteBulgusu = {
  /** Kontrolün kimliği (`yer-tutucu`, `kirik-baglanti` …; docs/12 tablosu). */
  kimlik: string
  /** Ekrandaki grup başlığı. */
  alan: string
  seviye: SiteSeviyesi
  /** Ne bulundu (kaydın adı ve ayrıntı dahil). */
  mesaj: string
  /** "Neden önemli": sitede ne olur. */
  neden: string
  /** "Nasıl düzeltilir". */
  cozum: string
  /** "Düzelt" bağlantısı (`/admin/...`); yoksa bağlantı gösterilmez. */
  duzelt?: string
  /** Düzeltme yeri yalnızca yöneticinin yazabildiği bir kayıtsa (Görünüm ve düzen, Arayüz metinleri, Diller ve yasal metinler): editöre "Yöneticiye iletin" yazılır. */
  yalnizYonetici?: boolean
  /** Ziyaretçiye açık adres (gece denetimi). */
  adres?: string
}

export type MotorBulgusu = { koleksiyon: string; id: string | number; baslik: string; kod: string; seviye: string; mesaj: string; alan?: string }

export type ZamanliIs = { tur: 'publish' | 'unpublish'; koleksiyon: string | null; global: string | null; kayitKimligi: string | number | null; ad: string; zaman: string | null }
export type IsHatasi = { id: string | number; taskSlug: string; tur: 'publish' | 'unpublish' | null; koleksiyon: string | null; global: string | null; kayitKimligi: string | number | null; ad: string; hata: string | null; zaman: string | null }
export type BekleyenTaslak = { koleksiyon: string | null; global: string | null; id: string | number | null; baslik: string; guncellendi: string }
export type DenetimOzeti = { id: string | number; baslangic: string | null; bitis: string | null; sonuc: 'clean' | 'warning' | 'error'; bulgular: { check: string; level: string; message: string; url: string | null; fix: string | null; adminUrl: string | null }[] }

export type SiteVerisi = {
  simdi: string
  /** Yayındaki diller (Türkçe + Diller ve yasal metinler'de açık olanlar). */
  yayindakiDiller: string[]
  /** Yayındaki (taslak ve çöp dışı) kayıtlar; yerelleştirilmiş alanlar `locale: 'all'` biçimindedir (`{ tr, en, … }`). */
  duyurular: Belge[]
  dersler: Belge[]
  takvimNotlari: Belge[]
  sayfalar: Belge[]
  sozler: Belge[]
  eserler: Belge[]
  medreseler: Belge[]
  programlar: Belge[]
  noktalar: Belge[]
  kurul: Belge[]
  /** Medya (çöp dışı): kimlik, alt (`all`), süs mü, paket mi, ölçü, parlaklık. */
  medya: Belge[]
  /** Yayındaki medrese kimliği → konum var mı (koordinat değeri belleğe bile alınmaz). */
  konumGirilmis: Record<string, boolean>
  siteAyarlari: Belge | null
  gorunum: Belge | null
  yasal: Belge | null
  vakfimiz: Belge | null
  risale: Belge | null
  /** Arayüz metinleri (çöpteki dahil): anahtar, değer (`all`), kaydedildiği andaki öntanımlı (`all`), durum. */
  arayuz: Belge[]
  /** Çalışma anında geçerli anahtarlar (koddaki dil dosyaları). */
  arayuzAnahtarlari: ReadonlySet<string>
  /** Koddaki öntanımlı metin (dil, anahtar → metin); "öntanımlı değişti" karşılaştırması için. */
  varsayilanMetin: (anahtar: string, dil: string) => string | undefined
  /** `src/messages/durum.json`: dil → çeviri durumu. */
  dilKontrolu: Record<string, { durum: string }>
  sistem: SistemDurumu
  sonDenetim: DenetimOzeti | null
  isHatalari: IsHatasi[]
  zamanliIsler: ZamanliIs[]
  copSayilari: { koleksiyon: string; etiket: string; adet: number }[]
  bekleyenTaslaklar: BekleyenTaslak[]
  vakitler: { eksikYerler: string[]; yedekKaynak: boolean; ornekVeri?: boolean }
  motorBulgulari: MotorBulgusu[]
  sonDegisiklikler: Belge[]
}

export type Kontrol = {
  kimlik: string
  calistir: (veri: SiteVerisi, simdi: Date) => SiteBulgusu[]
}
