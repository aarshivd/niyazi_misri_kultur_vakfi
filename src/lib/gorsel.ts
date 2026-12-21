// Yüklenen görseller için sharp işlemleri (yalnızca sunucu): EXIF/GPS silme ve okunurluk tahmini için parlaklık hesabı
// (docs/06 → `media`; docs/12 → "Görsel kuralları").
import sharp from 'sharp'
import { ONIZLEME_EN_FAZLA, ONIZLEME_ONEKI } from './gorsel-onizleme'

export const RASTER_TURLERI = ['image/jpeg', 'image/png', 'image/webp'] as const

function dogrusal(kanal: number): number {
  const c = kanal / 255
  return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4
}

// Görselin sol ve sağ %55'lik bölgelerinin ortalama BAĞIL parlaklığı (0–1). 64 piksel genişliğe küçültülmüş kopyadan hesaplanır.
// Metin kaydırma yönüne göre sol ya da sağda durduğundan (Arapça düzen aynalanır) ikisi de saklanır; okunurluk tahmini büyüğünü kullanır.
export async function parlaklik(veri: Buffer): Promise<{ start: number; end: number }> {
  const { data, info } = await sharp(veri).rotate().resize({ width: 64 }).removeAlpha().raw().toBuffer({ resolveWithObject: true })
  const { width, height, channels } = info
  const bolge = (ilk: number, son: number): number => {
    let toplam = 0
    let adet = 0
    for (let y = 0; y < height; y++) {
      for (let x = ilk; x < son; x++) {
        const i = (y * width + x) * channels
        const r = dogrusal(data[i] ?? 0)
        const g = dogrusal(data[i + 1] ?? 0)
        const b = dogrusal(data[i + 2] ?? 0)
        toplam += 0.2126 * r + 0.7152 * g + 0.0722 * b
        adet++
      }
    }
    return adet === 0 ? 0 : toplam / adet
  }
  const yuzde55 = Math.max(1, Math.round(width * 0.55))
  return { start: bolge(0, yuzde55), end: bolge(width - yuzde55, width) }
}

// Bulanık ön izleme (LQIP): görsel yüklenene kadar kutuda koyu zemin yerine görselin bulanık hâli görünür. En uzun kenarı 16 px'lik WebP,
// `data:` adresi olarak (~150–400 bayt) medya kaydına yazılır ve sayfaya gömülür; ek istek yoktur. CSP `img-src data:` buna izin verir.
export async function bulanikOnizleme(veri: Buffer): Promise<string | null> {
  try {
    const kucuk = await sharp(veri).rotate().resize({ width: 16, height: 16, fit: 'inside' }).removeAlpha().webp({ quality: 50 }).toBuffer()
    const adres = ONIZLEME_ONEKI + kucuk.toString('base64')
    return adres.length <= ONIZLEME_EN_FAZLA ? adres : null
  } catch {
    return null
  }
}

// EXIF ve GPS bilgisini siler (özgün dosya dahil): görsel yeniden kodlanır, yönlendirme uygulanır, bütün üst veri atılır.
// Biçim ve dosya adı korunur. SVG ve bilinmeyen türler dokunulmadan döner (null).
export async function ustVeriyiTemizle(veri: Buffer, mimeTuru: string): Promise<Buffer | null> {
  const goruntu = sharp(veri).rotate()
  switch (mimeTuru) {
    case 'image/jpeg':
      return goruntu.jpeg({ quality: 92 }).toBuffer()
    case 'image/png':
      return goruntu.png().toBuffer()
    case 'image/webp':
      return goruntu.webp({ quality: 92 }).toBuffer()
    default:
      return null
  }
}
