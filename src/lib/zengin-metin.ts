// Lexical zengin metin → izin listeli düğüm ağacı (docs/06 → "Herkese açık veri dönüştürücüleri"). Sayfaya ham Lexical JSON'u değil, yalnızca
// bu ağaç gider; `RichText` bileşeni ağacı JSX'e çevirir (HTML dizgesi üretilmez). Saf modül: Lexical paketine bağımlı değildir.
// Desteklenen düğümler `src/payload/editor.ts` ile aynıdır: paragraf, başlık (h2–h3), liste, kalın, italik, bağlantı, satır sonu.
import { adresDenetle } from './adresler'

export type ZenginSatiriciDugum =
  | { tur: 'metin'; metin: string; kalin: boolean; italik: boolean }
  | { tur: 'satirSonu' }
  | { tur: 'baglanti'; href: string; dis: boolean; cocuklar: ZenginSatiriciDugum[] }

export type ZenginBlokDugum =
  | { tur: 'paragraf'; cocuklar: ZenginSatiriciDugum[] }
  | { tur: 'baslik'; seviye: 2 | 3; cocuklar: ZenginSatiriciDugum[] }
  | { tur: 'liste'; sirali: boolean; ogeler: ZenginSatiriciDugum[][] }

export type ZenginMetin = ZenginBlokDugum[]

type Dugum = {
  type?: string
  text?: string
  format?: number
  tag?: string
  listType?: string
  children?: Dugum[]
  fields?: { linkType?: string; url?: string; doc?: { relationTo?: string; value?: unknown } }
}

const KALIN = 1
const ITALIK = 2

// İç bağlantı yalnızca kaydın kısa adı biliniyorsa (populate edilmiş) adrese çevrilir; aksi hâlde bağlantı düz metne düşer.
function icBaglanti(f: NonNullable<Dugum['fields']>): string | null {
  const deger = f.doc?.value
  const slug = typeof deger === 'object' && deger !== null ? (deger as { slug?: unknown }).slug : null
  if (typeof slug !== 'string' || slug === '') return null
  if (f.doc?.relationTo === 'pages') return `/${slug}`
  if (f.doc?.relationTo === 'announcements') return `/duyurular/${slug}`
  return null
}

function baglantiAdresi(d: Dugum): { href: string; dis: boolean } | null {
  const f = d.fields
  if (!f) return null
  if (f.linkType === 'internal') {
    const ic = icBaglanti(f)
    return ic && !adresDenetle(ic).some((b) => b.seviye === 'engel') ? { href: ic, dis: false } : null
  }
  if (typeof f.url !== 'string' || f.url === '') return null
  if (adresDenetle(f.url, { disAdres: true }).some((b) => b.seviye === 'engel')) return null
  return { href: f.url, dis: /^https:\/\//i.test(f.url) }
}

const dugumMu = (d: unknown): d is Dugum => typeof d === 'object' && d !== null

function satirici(cocuklar: Dugum[] | undefined): ZenginSatiriciDugum[] {
  const sonuc: ZenginSatiriciDugum[] = []
  for (const d of cocuklar ?? []) {
    if (!dugumMu(d)) continue
    if (d.type === 'text' && typeof d.text === 'string') {
      const bicim = typeof d.format === 'number' ? d.format : 0
      sonuc.push({ tur: 'metin', metin: d.text, kalin: (bicim & KALIN) !== 0, italik: (bicim & ITALIK) !== 0 })
    } else if (d.type === 'linebreak') {
      sonuc.push({ tur: 'satirSonu' })
    } else if (d.type === 'link' || d.type === 'autolink') {
      const ic = satirici(d.children)
      const adres = baglantiAdresi(d)
      if (adres) sonuc.push({ tur: 'baglanti', ...adres, cocuklar: ic })
      else sonuc.push(...ic)
    } else if (d.children) {
      // Bilinmeyen satır içi düğüm atılır, çocukları korunur.
      sonuc.push(...satirici(d.children))
    }
  }
  return sonuc
}

const bosMetin = (c: ZenginSatiriciDugum[]) => c.every((d) => d.tur === 'satirSonu' || (d.tur === 'metin' && d.metin.trim() === ''))

// İç içe liste (listitem içinde list) düzleşir: iç maddeler dış listede ayrı madde olur, metinleri bitişmez.
function listeOgeleri(liste: Dugum): ZenginSatiriciDugum[][] {
  const sonuc: ZenginSatiriciDugum[][] = []
  for (const o of liste.children ?? []) {
    if (!dugumMu(o) || o.type !== 'listitem') continue
    const kendi = satirici((o.children ?? []).filter((c) => !(dugumMu(c) && c.type === 'list')))
    if (!bosMetin(kendi)) sonuc.push(kendi)
    for (const c of o.children ?? []) if (dugumMu(c) && c.type === 'list') sonuc.push(...listeOgeleri(c))
  }
  return sonuc
}

function blok(d: Dugum): ZenginBlokDugum[] {
  if (!dugumMu(d)) return []
  if (d.type === 'paragraph') {
    const c = satirici(d.children)
    return bosMetin(c) ? [] : [{ tur: 'paragraf', cocuklar: c }]
  }
  if (d.type === 'heading') {
    const c = satirici(d.children)
    return bosMetin(c) ? [] : [{ tur: 'baslik', seviye: d.tag === 'h3' ? 3 : 2, cocuklar: c }]
  }
  if (d.type === 'list') {
    const ogeler = listeOgeleri(d)
    return ogeler.length > 0 ? [{ tur: 'liste', sirali: d.listType === 'number', ogeler }] : []
  }
  // Bilinmeyen blok atılır, çocuklarındaki bloklar korunur.
  return (d.children ?? []).flatMap(blok)
}

// Boş, bozuk veya Lexical olmayan girdi için boş dizi döner.
export function zenginMetinDonustur(lexical: unknown): ZenginMetin {
  const koku = (lexical as { root?: Dugum } | null | undefined)?.root
  if (!koku || !Array.isArray(koku.children)) return []
  return koku.children.flatMap(blok)
}
