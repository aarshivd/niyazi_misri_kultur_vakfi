// Denetim bulgusu: panel denetim kutusu (görev 18), sunucu engelleri, seed raporu ve gece denetimi aynı biçimi kullanır
// (docs/12 → "Üç seviye"). Saf tiptir; sunucu ve tarayıcıda çalışır.
export type Seviye = 'engel' | 'uyari' | 'bilgi'

export type Bulgu = {
  seviye: Seviye
  kod: string
  mesaj: string
  oneri?: string
  // Form alanının yolu (ör. `title`, `layout.2.items.1.text`); "Alana git" bunu kullanır.
  alan?: string
  // Bulgunun ait olduğu dil (yerelleştirilmiş alanda; denetim kutusu "English: 1 engel" özetini bununla kurar). Yerelleştirilmemiş alanda yok.
  dil?: string
}

export type Belge = Record<string, unknown>

// Sunucuya bağlı girdileri sağlayan çözümleyici: sunucuda Local API, tarayıcıda `/api/panel/*`. Bir işlev yoksa o kural ATLANIR (yanlış bulgu üretilmez).
// `luminance`: görselin sol/sağ bölgelerinin bağıl parlaklığı (yüklemede hesaplanır; SVG ve eski kayıtlarda yok). Okunurluk tahmini kullanır.
export type MedyaBilgisi = { genislik: number; yukseklik: number; svg: boolean; paket: boolean; luminance?: { start: number; end: number } | null }
export type AdresKumeleri = {
  yayindakiDuyurular?: Set<string>
  yayindakiSayfalar?: Set<string>
  // Yayındaki kayıtların eski kısa adları (eski adres yönlendirmeyle çalışır → uyarı).
  eskiDuyurular?: Set<string>
  eskiSayfalar?: Set<string>
  gorunurBolumler?: Set<string>
}
export type Cozucu = {
  // Medya ölçüsü; kayıt bulunamazsa null.
  medya?: (kimlik: string | number) => Promise<MedyaBilgisi | null>
  // İlişkili kaydın yayında (ve çöp kutusunda değil) olup olmadığı; kayıt bulunamazsa false.
  yayinda?: (koleksiyon: string, kimlik: string | number) => Promise<boolean>
  // İç adres denetimi için yayındaki duyuru/sayfa kısa adları ve görünür ana sayfa bölümleri.
  adresKumeleri?: () => Promise<AdresKumeleri>
}

// Kural motoru bağlamı (docs/12 → "Denetim kutusu…"): sunucu ve tarayıcı aynı biçimi verir.
export type KuralBaglami = {
  // Denetlenen dil (kayıt kuralları bu dilin değerini görür).
  dil: string
  // Şimdiki an (ISO). `now()` motor içinde çağrılmaz: tarayıcı sunucu saatini (SITE_NOW dahil) bilmez.
  simdi: string
  // Kaydın YAYINDAKİ sürümü (`locale: 'all'`); hiç yayınlanmamışsa null → her alan "değişmiş" sayılır.
  yayindaki: Belge | null
  cozucu?: Cozucu
  // Diğer dillerin son taslak verisi (`locale: 'all'`: yerelleştirilmiş alan `{ tr, en, … }`); yalnızca yayın denetiminde ve denetim kutusunda doludur. Yerelleştirilmiş alanı
  // dil dil denetleyen kayıt kuralları (arayüz metni) bunu kullanır.
  digerDiller?: { veri: Belge; diller: readonly string[] }
}

export type KayitKurali = (veri: Belge, baglam: KuralBaglami) => Bulgu[]
// Çözümleyiciye (medya, yayın durumu…) ihtiyaç duyan kayıt kuralları: aynı tablo biçimi, `Promise` döner. Çözümleyici yoksa kural boş döner (yanlış bulgu üretilmez).
export type AsenkronKayitKurali = (veri: Belge, baglam: KuralBaglami) => Promise<Bulgu[]>
