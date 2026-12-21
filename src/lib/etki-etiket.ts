// "Nerede görünür?" kutusu ve yayın onayı penceresi için sayfa adları (docs/12 → "Nerede görünür?"). Saf modül; `etki.ts`'in döndürebildiği her adres bir etiket alır
// (tests/unit/etki-etiket.test.ts bunu zorlar). Kısa ad ve duyuru listesi gibi çok sayıdaki adresler tek satırda toplanır.
import type { Etki } from './etki'

const SABIT_ETIKETLER: Record<string, string> = {
  '/': 'Ana sayfa',
  '/vakfimiz': 'Vakfımız',
  '/risale-i-nur': 'Risale-i Nur',
  '/programlar': 'Programlar',
  '/medreseler': 'Medreseler',
  '/duyurular': 'Duyurular',
  '/kayit-ve-iletisim': 'Kayıt ve İletişim',
  '/kvkk': 'KVKK',
  '/cerez-politikasi': 'Çerez Politikası',
  '/kunye': 'Künye',
}

export type EtkiSatiri = { yol: string | null; etiket: string }

export function etiketle(yol: string): string {
  const sabit = SABIT_ETIKETLER[yol]
  if (sabit) return sabit
  if (yol.startsWith('/duyurular/')) return `Duyuru sayfası: ${yol.slice('/duyurular/'.length)}`
  return `Sayfa: ${yol}`
}

/**
 * Etkilenen adresleri panel satırlarına çevirir. `bununSayfasi`: açık kaydın kendi kısa adı ve eski adları (duyuru ayrıntı sayfası "Bu duyurunun sayfası" olur).
 * Birden çok başka duyurunun ayrıntı sayfası ("Diğer duyurular" bölümü) tek satıra ("Diğer duyuru sayfaları (N)") toplanır; `tum` ise yalnızca "Bütün sayfalar".
 */
export function etkiSatirlari(etki: Etki, bununSayfasi: readonly string[] = []): EtkiSatiri[] {
  if (etki.tum) return [{ yol: null, etiket: 'Bütün sayfalar' }]
  const satirlar: EtkiSatiri[] = []
  let digerDuyurular = 0
  for (const yol of etki.yollar) {
    if (yol.startsWith('/duyurular/')) {
      const ad = yol.slice('/duyurular/'.length)
      if (bununSayfasi.includes(ad)) satirlar.push({ yol, etiket: 'Bu kaydın sayfası' })
      else digerDuyurular++
      continue
    }
    satirlar.push({ yol, etiket: etiketle(yol) })
  }
  if (digerDuyurular > 0) satirlar.push({ yol: null, etiket: `Diğer duyuru sayfaları (${digerDuyurular})` })
  return satirlar
}
