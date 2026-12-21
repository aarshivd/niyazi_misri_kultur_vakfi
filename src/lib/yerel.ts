// Yerelleştirilmiş (çok dilli) değerlerin çözümlenmesi (docs/07 → "Yedek dil"). Sorgular belgeleri `locale: 'all'` ile okur; yerel alanlar
// `{ tr: …, en: … }` haritasıdır. Çözümleme sonucu hangi dilin metninin gösterildiğini de taşır: Türkçeye düşen metin sayfada
// `lang="tr"` ile işaretlenir (Arapça sayfada ayrıca `dir="ltr"`).
import { DILLER, type Dil } from './dil-kodlari'

export type Yerel<T = string> = { text: T; lang: Dil }

type Kayit = Record<string, unknown>

export function dilHaritasiMi(deger: unknown): deger is Kayit {
  if (typeof deger !== 'object' || deger === null || Array.isArray(deger)) return false
  const anahtarlar = Object.keys(deger)
  return anahtarlar.length > 0 && anahtarlar.every((a) => (DILLER as readonly string[]).includes(a))
}

function bosMu(deger: unknown): boolean {
  return deger === undefined || deger === null || (typeof deger === 'string' && deger.trim() === '')
}

// İstenen dilin değeri varsa onu, yoksa Türkçeyi (yedek) döndürür; hiçbiri yoksa null.
export function yerelCoz<T = string>(deger: unknown, dil: Dil): Yerel<T> | null {
  if (!dilHaritasiMi(deger)) return null
  if (!bosMu(deger[dil])) return { text: deger[dil] as T, lang: dil }
  if (!bosMu(deger.tr)) return { text: deger.tr as T, lang: 'tr' }
  return null
}

// Yalnızca istenen dilin değeri (yedek yok): kullanıcının o dilde bilinçli yazdığı metinler için (örn. alt bilgi bağlantı yazısı).
export function yerelKati<T = string>(deger: unknown, dil: Dil): T | null {
  if (!dilHaritasiMi(deger) || bosMu(deger[dil])) return null
  return deger[dil] as T
}
