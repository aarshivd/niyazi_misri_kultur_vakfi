// Önizleme adresleri (docs/12 → "Canlı önizleme"). Saf modül: sunucuda (`admin.livePreview.url`, `admin.preview`, `/api/onizleme`) ve testte aynı
// işlevler kullanılır; veritabanı okumaz (canlı önizleme adresi her otomatik kayıtta yeniden hesaplanır).
import { z } from '@/lib/zod'
import { DILLER, ONTANIMLI_DIL, dilMi, type Dil } from './dil-kodlari'

type Veri = Record<string, unknown>

const metin = (deger: unknown): string | undefined => (typeof deger === 'string' && deger.trim() !== '' ? deger.trim() : undefined)

// Yerelleştirilmiş alan form durumunda tek dilin değeridir; yine de dil haritası gelirse Türkçesi alınır.
function yerelMetin(deger: unknown): string | undefined {
  if (deger && typeof deger === 'object' && !Array.isArray(deger)) return metin((deger as Veri)[ONTANIMLI_DIL])
  return metin(deger)
}

const kodla = encodeURIComponent

// Arayüz metni anahtarının ilk parçasına göre sayfa (docs/12 tablosu): diğer her şey (üst çubuk, menü, alt bilgi, düğmeler…) ana sayfa.
const ARAYUZ_SAYFALARI: Record<string, string> = {
  home: '/',
  about: '/vakfimiz',
  risale: '/risale-i-nur',
  programs: '/programlar',
  lessonTypes: '/programlar',
  periods: '/programlar',
  days: '/programlar',
  madrasas: '/medreseler',
  map: '/medreseler',
  districts: '/medreseler',
  announcements: '/duyurular',
  categories: '/duyurular',
  registration: '/kayit-ve-iletisim',
  regions: '/kayit-ve-iletisim',
  whatsapp: '/kayit-ve-iletisim',
}

// Kayıt türünün önizleme yolu, DİL ÖNEKSİZ (`/duyurular/kisa-ad`).
export function onizlemeYolu(hedef: string | undefined, veri: Veri = {}): string {
  const slug = metin(veri.slug)
  switch (hedef) {
    case 'announcements':
      return slug ? `/duyurular/${slug}` : '/duyurular'
    case 'lessons':
      return slug ? `/programlar?ders=${kodla(slug)}` : '/programlar'
    case 'calendar-notes':
      return '/programlar'
    case 'madrasas':
      return slug ? `/medreseler?medrese=${kodla(slug)}` : '/medreseler'
    case 'registration-programs': {
      const anahtar = metin(veri.key)
      return anahtar ? `/kayit-ve-iletisim?program=${kodla(anahtar)}#kayit` : '/kayit-ve-iletisim#kayit'
    }
    case 'contact-points': {
      // Form durumunda ilişki alanları kimliktir; program anahtarı yalnızca nesne gelirse bilinir (adres veritabanı okumaz).
      const ilkProgram = Array.isArray(veri.programs) ? (veri.programs[0] as unknown) : undefined
      const program = ilkProgram && typeof ilkProgram === 'object' ? metin((ilkProgram as Veri).key) : undefined
      const bolge = Array.isArray(veri.regions) ? metin(veri.regions[0]) : undefined
      const sorgu = [program ? `program=${kodla(program)}` : '', bolge ? `bolge=${kodla(bolge)}` : ''].filter(Boolean).join('&')
      return `/kayit-ve-iletisim${sorgu ? `?${sorgu}` : ''}#kayit`
    }
    case 'works':
      return veri.kind === 'baslangic' ? '/risale-i-nur#baslangic' : '/risale-i-nur#eserler'
    case 'daily-quotes':
      return veri.showInHero === true ? '/' : '/#vecize'
    case 'board-members':
      return '/vakfimiz#yonetim'
    case 'about-page':
      return '/vakfimiz'
    case 'risale-page':
      return '/risale-i-nur'
    case 'pages':
      return slug ? `/${slug}` : '/'
    case 'ui-texts': {
      const anahtar = yerelMetin(veri.key)
      const ilk = anahtar?.split('.')[0]
      return (ilk && ARAYUZ_SAYFALARI[ilk]) || '/'
    }
    case 'admin-settings':
      return '/kvkk'
    case 'site-settings':
    case 'appearance':
    default:
      return '/'
  }
}

// `/tr`, `/en/duyurular/x#a` biçiminde dil önekli yol.
export function dilliOnizlemeYolu(hedef: string | undefined, veri: Veri, dil: string | undefined): string {
  const kod: Dil = dilMi(dil) ? dil : ONTANIMLI_DIL
  const yol = onizlemeYolu(hedef, veri)
  return yol === '/' ? `/${kod}` : yol.startsWith('/#') || yol.startsWith('/?') ? `/${kod}${yol.slice(1)}` : `/${kod}${yol}`
}

// Önizleme uç noktasının adresi: GÖRELİDİR (`SITE_URL` ile tarayıcının kullandığı köken uyuşmazsa — localhost / 127.0.0.1 — canlı önizleme kırılırdı;
// panel ve site aynı alandadır). Panelin `admin.livePreview.url` ve `admin.preview` ayarlarında kullanılır.
export function onizlemeAdresi(girdi: { hedef: string | undefined; data?: Veri | null; dil?: string | null }): string {
  return `/api/onizleme?yol=${kodla(dilliOnizlemeYolu(girdi.hedef, girdi.data ?? {}, girdi.dil ?? undefined))}`
}

// `/api/onizleme` ve `/api/onizleme/kapat` yol doğrulaması: yalnızca kendi alanımızdaki, beş dilden biriyle başlayan yol (açık yönlendirme yok).
const EN_UZUN_YOL = 2048
const SAHTE_KOKEN = 'http://onizleme.invalid'

export function onizlemeYoluGecerliMi(yol: string): boolean {
  if (yol.length === 0 || yol.length > EN_UZUN_YOL) return false
  if (!yol.startsWith('/') || yol.startsWith('//')) return false
  // Ters eğik çizgi ve denetim karakterleri bazı tarayıcılarda `//` gibi yorumlanır.
  if (/[\\\u0000-\u001f\u007f]/.test(yol)) return false
  let url: URL
  try {
    url = new URL(yol, SAHTE_KOKEN)
  } catch {
    return false
  }
  if (url.origin !== SAHTE_KOKEN) return false
  const ilk = url.pathname.split('/')[1]
  return (DILLER as readonly string[]).includes(ilk ?? '')
}

export const onizlemeYoluSemasi = z.string().refine(onizlemeYoluGecerliMi, 'Geçersiz önizleme yolu')
