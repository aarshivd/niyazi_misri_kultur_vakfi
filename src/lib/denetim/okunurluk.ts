// Okunurluk tahmini (docs/12 → "Ana gösterim"): beyaz başlığın, görselin metin tarafı + koyu örtünün üstünde okunup okunmayacağı. Saf hesap; tarayıcıda
// (kaydırıcının canlı ipucu) ve sunucuda (yayın engeli, Site durumu `okunurluk` kontrolü) aynı fonksiyonlar çalışır. Tahmindir; son karar önizlemededir.
import { SAYI_SINIRLARI } from '../icerik-sinirlari'

export type OrtuTemasi = 'zumrut' | 'lacivert' | 'komur'
export type OkunurlukSeviyesi = 'tamam' | 'uyari' | 'engel'

/** Beyaz metinle kontrast bunun altındaysa uyarı, `KONTRAST_ENGEL`in altındaysa engeldir. */
export const KONTRAST_UYARI = 4.5
export const KONTRAST_ENGEL = 3
/** Sayfa başlıklarında örtünün etkin saydamlığı sabittir (yan örtü ve üst geçiş); yalnızca uyarı verilir. */
export const SAYFA_BASLIGI_SAYDAMLIK = 0.7
/** Örtü koyuluğu 60'ta tasarımın aynısıdır (`--hero-overlay-k` = koyuluk / 60). */
const TASARIM_KOYULUGU = 60
/** Metin bölgesindeki etkin saydamlık: `min(1, 0,64 × k)` (soldan koyulaşan katmanın metin altındaki ortalaması). */
const METIN_BOLGESI_CARPANI = 0.64

// `design/temalar.css`'teki `--overlay-rgb` değerleri (tema başına). Tema değişince örtünün rengi de değişir; birim testi dosyayla eşitliği denetler.
export const ORTU_RENGI: Record<OrtuTemasi, readonly [number, number, number]> = {
  zumrut: [6, 11, 9],
  lacivert: [4, 9, 14],
  komur: [7, 8, 8],
}

function dogrusal(kanal: number): number {
  const c = kanal / 255
  return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4
}

/** Örtü renginin bağıl parlaklığı (`Lo`). */
export function ortuParlakligi(tema: OrtuTemasi): number {
  const [r, g, b] = ORTU_RENGI[tema] ?? ORTU_RENGI.zumrut
  return 0.2126 * dogrusal(r) + 0.7152 * dogrusal(g) + 0.0722 * dogrusal(b)
}

/** Görselin metin tarafındaki parlaklık: sol ve sağ bölgeden büyüğü (Arapça düzen aynalandığı için metin sağda da olabilir). */
export function metinBolgesiParlakligi(luminance: { start?: number | null; end?: number | null } | null | undefined): number | null {
  const baslangic = typeof luminance?.start === 'number' ? luminance.start : null
  const bitis = typeof luminance?.end === 'number' ? luminance.end : null
  if (baslangic === null && bitis === null) return null
  return Math.max(baslangic ?? 0, bitis ?? 0)
}

/** Ana gösterimde örtünün metin bölgesindeki etkin saydamlığı. */
export function etkinSaydamlik(ortuKoyulugu: number): number {
  return Math.min(1, METIN_BOLGESI_CARPANI * (ortuKoyulugu / TASARIM_KOYULUGU))
}

/** Beyaz metinle kontrast oranı: zemin `Lb = L(1 − a) + Lo·a`, oran `1,05 / (Lb + 0,05)`. */
export function kontrastOrani(parlaklik: number, saydamlik: number, ortuParlakligiDegeri: number): number {
  const zemin = parlaklik * (1 - saydamlik) + ortuParlakligiDegeri * saydamlik
  return 1.05 / (zemin + 0.05)
}

export function okunurlukSeviyesi(oran: number): OkunurlukSeviyesi {
  if (oran < KONTRAST_ENGEL) return 'engel'
  if (oran < KONTRAST_UYARI) return 'uyari'
  return 'tamam'
}

export type OkunurlukSonucu = {
  parlaklik: number
  saydamlik: number
  kontrast: number
  seviye: OkunurlukSeviyesi
  /** 4,5:1'e ulaşan en küçük örtü değeri; aralıkta böyle bir değer yoksa null ("daha koyu bir görsel seçin"). Mevcut değer zaten yeterliyse de dolu gelir. */
  onerilenOrtu: number | null
}

/** Verilen parlaklıkla 4,5:1'e ulaşan en küçük örtü değeri (40–80, 5'er); 80 de yetmezse null. */
export function onerilenOrtu(parlaklik: number, tema: OrtuTemasi): number | null {
  const sinir = SAYI_SINIRLARI['appearance.hero.overlay']
  const lo = ortuParlakligi(tema)
  for (let deger = sinir.enAz; deger <= sinir.enFazla; deger += sinir.adim) {
    if (kontrastOrani(parlaklik, etkinSaydamlik(deger), lo) >= KONTRAST_UYARI) return deger
  }
  return null
}

export function anaGosterimOkunurlugu(
  luminance: { start?: number | null; end?: number | null } | null | undefined,
  ortuKoyulugu: number,
  tema: OrtuTemasi,
): OkunurlukSonucu | null {
  const parlaklik = metinBolgesiParlakligi(luminance)
  if (parlaklik === null) return null
  const saydamlik = etkinSaydamlik(ortuKoyulugu)
  const kontrast = kontrastOrani(parlaklik, saydamlik, ortuParlakligi(tema))
  return { parlaklik, saydamlik, kontrast, seviye: okunurlukSeviyesi(kontrast), onerilenOrtu: onerilenOrtu(parlaklik, tema) }
}

/** Sayfa başlığı görseli: sabit `a = 0,70`; sonuç yalnızca uyarı olarak kullanılır (engel üretmez, öneri yok). */
export function sayfaBasligiOkunurlugu(
  luminance: { start?: number | null; end?: number | null } | null | undefined,
  tema: OrtuTemasi,
): OkunurlukSonucu | null {
  const parlaklik = metinBolgesiParlakligi(luminance)
  if (parlaklik === null) return null
  const kontrast = kontrastOrani(parlaklik, SAYFA_BASLIGI_SAYDAMLIK, ortuParlakligi(tema))
  return { parlaklik, saydamlik: SAYFA_BASLIGI_SAYDAMLIK, kontrast, seviye: okunurlukSeviyesi(kontrast), onerilenOrtu: null }
}

/** Ham medya kaydındaki `luminance` grubunu doğrular; sayı değilse veya hiç yoksa null (eski kayıt, SVG). */
export function parlaklikOku(ham: unknown): { start: number; end: number } | null {
  if (!ham || typeof ham !== 'object') return null
  const { start, end } = ham as { start?: unknown; end?: unknown }
  if (typeof start !== 'number' || typeof end !== 'number' || Number.isNaN(start) || Number.isNaN(end)) return null
  return { start, end }
}
