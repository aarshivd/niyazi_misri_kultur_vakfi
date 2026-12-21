// "Hangi değişiklik hangi sayfayı etkiler?" (docs/06 → "Yenileme tablosu"). Yayından sonra yenilenen adresleri bu dosya belirler;
// panelin "Nerede görünür?" kutusu (görev 18) aynı fonksiyonu kullanır, bu yüzden iki liste her zaman aynıdır.
// Saf modül: veri okuması çağıranda; burada yalnızca tablo vardır.
import { DILLER, type Dil } from './dil-kodlari'

export type EtkiHedefi =
  | 'announcements'
  | 'lessons'
  | 'calendar-notes'
  | 'madrasas'
  | 'registration-programs'
  | 'contact-points'
  | 'works'
  | 'daily-quotes'
  | 'board-members'
  | 'pages'
  | 'ui-texts'
  | 'media'
  | 'site-settings'
  | 'admin-settings'
  | 'appearance'
  | 'about-page'
  | 'risale-page'
  | 'users'
  | 'audit-logs'
  | 'site-checks'
  | 'system-status'
  | 'prayer-times'
  | 'push-subscriptions'

export type EtkiVeri = {
  // Kaydın kısa adı ve eski kısa adları (adres değiştiyse eski adres de yenilenir).
  slug?: string | null
  eskiSlugler?: readonly string[]
  // Kayıt programı / iletişim noktası değişince etkilenen duyuruların kısa adları (`/duyurular/<ilgili>`).
  ilgiliDuyurular?: readonly string[]
  // Yayındaki bütün duyuruların kısa adları: her duyuru ayrıntısındaki "Diğer duyurular" (en yeni 3) başka bir duyuru değişince bayatlar.
  tumDuyurular?: readonly string[]
  // Ders ve duyuru listesi bloğu taşıyan Sayfalar kayıtlarının kısa adları.
  dersListeSayfalari?: readonly string[]
  duyuruListeSayfalari?: readonly string[]
  // Sayfalar: sayfa alt bilgide bağlıysa ve başlığı veya kısa adı değiştiyse ya da sitede görünmez olduysa (yayından kalktı, çöpe gitti)
  // alt bilgi her sayfada olduğundan bütün sayfalar yenilenir.
  altBilgidekiSayfaDegisti?: boolean
  // İlgili kayıtlar okunamadıysa hangi sayfaların etkilendiği bilinemez: güvenli tarafta kalınır, bütün sayfalar yenilenir.
  belirsiz?: boolean
}

export type Etki = {
  // Dil öneksiz adresler (`/`, `/duyurular/kisa-ad`). `tum` iken boş olabilir.
  yollar: string[]
  // Bütün sayfalar yenilenir (`revalidatePath('/', 'layout')`; '/[locale]' değil: Next etiketi rota grubunu da içerir, '/(frontend)/[locale]/layout').
  tum: boolean
}

const TUM: Etki = { yollar: [], tum: true }
const YOK: Etki = { yollar: [], tum: false }

function etkisizMi(hedef: EtkiHedefi): boolean {
  return ['users', 'audit-logs', 'site-checks', 'system-status', 'prayer-times', 'push-subscriptions'].includes(hedef)
}

function benzersiz(liste: readonly string[]): string[] {
  return [...new Set(liste)]
}

export function etkilenenAdresler(hedef: EtkiHedefi, veri: EtkiVeri = {}): Etki {
  if (veri.belirsiz && !etkisizMi(hedef)) return TUM
  const slugler = [veri.slug, ...(veri.eskiSlugler ?? [])].filter((s): s is string => !!s)
  const dersSayfalari = (veri.dersListeSayfalari ?? []).map((s) => `/${s}`)
  const duyuruSayfalari = (veri.duyuruListeSayfalari ?? []).map((s) => `/${s}`)

  switch (hedef) {
    case 'announcements':
      return {
        tum: false,
        yollar: benzersiz([
          '/',
          '/duyurular',
          ...slugler.map((s) => `/duyurular/${s}`),
          ...(veri.tumDuyurular ?? []).map((s) => `/duyurular/${s}`),
          ...duyuruSayfalari,
        ]),
      }
    case 'lessons':
    case 'calendar-notes':
      return { tum: false, yollar: benzersiz(['/', '/programlar', '/medreseler', '/duyurular', ...dersSayfalari]) }
    case 'madrasas':
      // `/duyurular`: "Yaklaşan etkinlikler" satırı medrese adını taşır. `/kayit-ve-iletisim`: vakıf merkezinin konum kutusu (ilçe, mahalle, Haritada aç).
      // Ders listesi bloğu taşıyan Sayfalar: ders kartı medrese adını ve ilk fotoğrafını gösterir.
      return { tum: false, yollar: benzersiz(['/', '/medreseler', '/programlar', '/duyurular', '/kayit-ve-iletisim', ...dersSayfalari]) }
    case 'registration-programs':
    case 'contact-points':
      return {
        tum: false,
        yollar: benzersiz(['/', '/kayit-ve-iletisim', ...(veri.ilgiliDuyurular ?? []).map((s) => `/duyurular/${s}`)]),
      }
    case 'works':
      return { tum: false, yollar: ['/', '/risale-i-nur'] }
    case 'daily-quotes':
      return { tum: false, yollar: ['/'] }
    case 'board-members':
      return { tum: false, yollar: ['/vakfimiz'] }
    case 'about-page':
      return { tum: false, yollar: ['/vakfimiz', '/'] }
    case 'risale-page':
      return { tum: false, yollar: ['/risale-i-nur'] }
    case 'pages':
      if (veri.altBilgidekiSayfaDegisti) return TUM
      return { tum: false, yollar: benzersiz(slugler.map((s) => `/${s}`)) }
    case 'site-settings':
    case 'admin-settings':
    case 'appearance':
    case 'ui-texts':
    case 'media':
      return TUM
    case 'users':
    case 'audit-logs':
    case 'site-checks':
    case 'system-status':
    case 'prayer-times':
    case 'push-subscriptions':
      return YOK
  }
}

// Dil öneksiz adresleri beş dilin adreslerine çevirir: `/` → `/tr`, `/duyurular` → `/tr/duyurular`.
export function dilliAdresler(yollar: readonly string[], diller: readonly Dil[] = DILLER): string[] {
  return diller.flatMap((dil) => yollar.map((yol) => (yol === '/' ? `/${dil}` : `/${dil}${yol}`)))
}
