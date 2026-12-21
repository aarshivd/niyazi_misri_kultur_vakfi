// Değişiklik günlüğü kuralları (docs/12 → "Geri alma"; docs/06 → `audit-logs`). Saf modül: hangi eylemin günlüğe yazılacağı ve hangi alanların değiştiği burada belirlenir,
// yazım `hooks/gunluk.ts`'tedir. Günlükte DEĞER değil yalnızca alan ADLARI durur (kişisel veri kopyalanmaz).
import { dilDilimi } from './denetim/dil-dilimi'
import type { GezginAlan } from './denetim/alan-gezgini'
import type { Belge } from './denetim/tipler'
import { esit, kimliksiz } from './yayindaki'

export const GUNLUK_EYLEMLERI = ['create', 'update', 'publish', 'unpublish', 'schedule', 'restoreVersion', 'trash', 'restore', 'delete', 'emergencyRemove'] as const
export type GunlukEylemi = (typeof GUNLUK_EYLEMLERI)[number]

export const EYLEM_ETIKETLERI: Record<GunlukEylemi, string> = {
  create: 'Oluşturuldu',
  update: 'Kaydedildi',
  publish: 'Yayınlandı',
  unpublish: 'Yayından kaldırıldı',
  schedule: 'Zamanlandı',
  restoreVersion: 'Sürüm geri yüklendi',
  trash: 'Çöp kutusuna atıldı',
  restore: 'Çöp kutusundan geri yüklendi',
  delete: 'Kalıcı silindi',
  emergencyRemove: 'Acil kaldırıldı',
}

export type EylemGirdisi = {
  olusturma: boolean
  // Otomatik kayıt: günlüğe yazılmaz.
  otomatikKayit: boolean
  // Taslak kaydı (otomatik kayıt dışında "Taslak kaydet"): `draft` bayrağı.
  taslakKaydi: boolean
  surumGeriYukleme: boolean
  yeniCopte: boolean
  oncekiCopte: boolean
  // İşlem sonrası ana kaydın durumu (`doc._status`); taslaksız kayıtta undefined.
  yeniDurum: string | null | undefined
  // İşlemden önce yayındaki bir sürüm var mıydı?
  yayindaydi: boolean
  // İşlem sonrası gelen veri `_status`.
  istenenDurum: string | null | undefined
}

// Sıra (docs/12): otomatik kayıt atlanır → sürüm geri yükleme → çöp kutusu farkı → yayın/kaldırma → oluşturma → güncelleme.
export function gunlukEylemi(g: EylemGirdisi): GunlukEylemi | null {
  if (g.otomatikKayit) return null
  if (g.surumGeriYukleme) return 'restoreVersion'
  if (g.yeniCopte && !g.oncekiCopte) return 'trash'
  if (!g.yeniCopte && g.oncekiCopte) return 'restore'
  if (g.olusturma) return 'create'
  if (g.taslakKaydi) return 'update'
  if (g.istenenDurum === 'published') return 'publish'
  if (g.istenenDurum === 'draft' && g.yayindaydi) return 'unpublish'
  return 'update'
}

// Karşılaştırmaya girmeyen alanlar: sistem alanları ve kancaların kendi yazdıkları.
const YOK_SAYILAN = new Set(['id', 'createdAt', 'updatedAt', '_status', 'reviewStatus', 'searchText', 'deletedAt', 'notificationSentAt', 'previousSlugs', 'luminance', 'sizes', 'url', 'thumbnailURL'])

function alanAdlari(alanlar: readonly GezginAlan[]): string[] {
  const adlar: string[] = []
  for (const a of alanlar) {
    if (a.type === 'ui') continue
    if (a.type === 'row' || a.type === 'collapsible') adlar.push(...alanAdlari(a.fields ?? []))
    else if (a.type === 'tabs') for (const s of a.tabs ?? []) adlar.push(...(s.name ? [s.name] : alanAdlari(s.fields)))
    else if (a.name && !YOK_SAYILAN.has(a.name)) adlar.push(a.name)
  }
  return adlar
}

/**
 * Yayındaki önceki sürümden farklı alanların ADLARI (üst düzey). `yeni` açık dilin tek dilli belgesi, `yayindaki` karşılaştırma tabanıdır: tüm diller (`locale: 'all'`)
 * ya da tek dilli bir belge olabilir; açık dile dilimlenip karşılaştırılır. Taban null ise (ilk kayıt) değeri olan her alan değişmiş sayılır.
 */
export function degisenAlanAdlari(alanlar: readonly GezginAlan[], yeni: Belge, yayindaki: Belge | null, dil: string): string[] {
  const eski = yayindaki ? dilDilimi(alanlar, yayindaki, dil) : null
  // `false` (işaretsiz kutu) ve boş değerler "değer yok" sayılır: varsayılan kutu değeri değişiklik değildir.
  const bos = (d: unknown) => d === undefined || d === null || d === '' || d === false || (Array.isArray(d) && d.length === 0)
  return alanAdlari(alanlar).filter((ad) => {
    const a = kimliksiz(yeni[ad])
    const b = eski ? kimliksiz(eski[ad]) : undefined
    if (bos(a) && bos(b)) return false
    return !esit(a, b)
  })
}
