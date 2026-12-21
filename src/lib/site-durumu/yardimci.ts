// Site durumu kontrollerinin ortak yardımcıları (saf): panel adresleri ve ham kayıt okuyucuları.
import { lexicalMetni } from '../denetim/lexical'
import type { Belge } from './tipler'

export const kayitAdresi = (koleksiyon: string, id: string | number, alan?: string): string =>
  `/admin/collections/${koleksiyon}/${id}${alan ? `?alan=${encodeURIComponent(alan)}` : ''}`
export const tekilAdresi = (slug: string, alan?: string): string => `/admin/globals/${slug}${alan ? `?alan=${encodeURIComponent(alan)}` : ''}`
export const listeAdresi = (koleksiyon: string): string => `/admin/collections/${koleksiyon}`

export const nesne = (d: unknown): Belge => (d && typeof d === 'object' && !Array.isArray(d) ? (d as Belge) : {})
export const dizi = (d: unknown): unknown[] => (Array.isArray(d) ? d : [])
export const metin = (d: unknown): string | undefined => (typeof d === 'string' && d.trim() !== '' ? d.trim() : undefined)

/** Yerelleştirilmiş alanın Türkçe değeri (`locale: 'all'` nesnesi veya düz metin). */
export function turkce(d: unknown): string | undefined {
  if (typeof d === 'string') return metin(d)
  return metin(nesne(d).tr)
}

/** İlişki veya yükleme değerinin kimliği (nesne veya doğrudan kimlik). */
export function kimlik(d: unknown): string | undefined {
  if (d === null || d === undefined || d === '') return undefined
  if (typeof d === 'object') {
    const id = (d as { id?: string | number }).id
    return id === undefined ? undefined : String(id)
  }
  return String(d as string | number)
}

/** Kaydın panelde görünen adı (başlık, ad veya kısa ad). */
export function kayitAdi(k: Belge): string {
  return turkce(k.title) ?? turkce(k.name) ?? turkce(k.tabLabel) ?? metin(k.personName) ?? turkce(k.role) ?? metin(k.slug) ?? metin(k.key) ?? `#${String(k.id ?? '?')}`
}

/** Bir değerin altındaki bütün düz metinler (zengin metin düz metne çevrilir); `atla` anahtarları gezilmez. */
export function metinleriTopla(d: unknown, atla: ReadonlySet<string>, yol = '', sonuc: { yol: string; metin: string }[] = []): { yol: string; metin: string }[] {
  if (typeof d === 'string') {
    if (d.trim() !== '') sonuc.push({ yol, metin: d })
  } else if (Array.isArray(d)) {
    d.forEach((oge, i) => metinleriTopla(oge, atla, `${yol}.${i}`, sonuc))
  } else if (d && typeof d === 'object') {
    const o = d as Belge
    // Lexical düğüm ağacı: kökü `root` olan nesne düz metne çevrilir.
    if (o.root && typeof o.root === 'object') {
      const t = lexicalMetni(o)
      if (t.trim() !== '') sonuc.push({ yol, metin: t })
      return sonuc
    }
    for (const [anahtar, deger] of Object.entries(o)) {
      if (!atla.has(anahtar)) metinleriTopla(deger, atla, yol ? `${yol}.${anahtar}` : anahtar, sonuc)
    }
  }
  return sonuc
}

// Tekil kayıtlar (koleksiyon değil) ve yalnızca yöneticinin yazabildiği kayıtlar.
export const TEKIL_KAYITLAR: ReadonlySet<string> = new Set(['site-settings', 'admin-settings', 'appearance', 'about-page', 'risale-page'])
/** Tekil kayıtların panelde görünen adları (bulgu iletilerinde). */
export const TEKIL_ADLARI: Record<string, string> = {
  'site-settings': 'Site ayarları',
  appearance: 'Görünüm ve düzen',
  'admin-settings': 'Diller ve yasal metinler',
  'about-page': 'Vakfımız sayfası',
  'risale-page': 'Risale-i Nur sayfası',
}
export const YONETICI_KAYITLARI: ReadonlySet<string> = new Set(['appearance', 'admin-settings', 'ui-texts'])

/** Kaydın "Düzelt" bağlantısı: tekil kayıt mı koleksiyon mu ayırt edilir. */
export function duzeltAdresi(kayit: string, id: string | number | null | undefined, alan?: string): string {
  return TEKIL_KAYITLAR.has(kayit) ? tekilAdresi(kayit, alan) : id === null || id === undefined ? listeAdresi(kayit) : kayitAdresi(kayit, id, alan)
}

export const yalnizYoneticiMi = (kayit: string): boolean => YONETICI_KAYITLARI.has(kayit)

/** Yönetim adresi yalnızca yöneticinin yazabildiği bir kayda mı gidiyor? (Editöre "Yöneticiye iletin" yazılır.) */
export function yoneticiAdresiMi(adres: string | undefined): boolean {
  if (!adres) return false
  const yol = adres.split('?')[0] ?? adres
  return [...YONETICI_KAYITLARI].some((k) => yol === `/admin/globals/${k}` || yol === `/admin/collections/${k}` || yol.startsWith(`/admin/collections/${k}/`))
}

/** `phone.tr` → `phone`: alan yolunun sonundaki dil parçası panelde alan yolu değildir. */
export function alanYolu(yol: string): string {
  const parcalar = yol.split('.')
  const son = parcalar[parcalar.length - 1]
  return son && ['tr', 'en', 'ar', 'ku', 'zza'].includes(son) && parcalar.length > 1 ? parcalar.slice(0, -1).join('.') : yol
}
