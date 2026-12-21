// Hangi dillerin arama motoruna bildirileceği (docs/07 → "Arama motorları"): `hreflang` ve site haritası AYNI kuralı kullanır.
// Saf modül: yayındaki diller ve içeriğin çeviri durumu dışarıdan verilir (veri okuması çağıranda).
import { DILLER, ONTANIMLI_DIL, type Dil } from './dil-kodlari'

// Uygun diller = yayındaki diller ∩ içeriği `tamam` olan diller. Türkçe kaynak dildir ve `x-default` hedefidir: her zaman girer.
// `tamam` null ise sayfanın kendi kaydı yoktur (ana sayfa, listeler): yayındaki her dil uygundur (docs/07: durum kayıt başına tanımlıdır).
export function uygunDiller(yayinda: readonly Dil[], tamam: readonly Dil[] | null): Dil[] {
  return DILLER.filter((dil) => dil === ONTANIMLI_DIL || (yayinda.includes(dil) && (tamam === null || tamam.includes(dil))))
}

// Sitenin mutlak adresi: `/` ana sayfadır (`/tr`, sondaki eğik çizgi yok); `yol` dil öneksiz yazılır (`/duyurular/ornek`).
export function dilAdresi(kok: string, dil: Dil, yol: string): string {
  return `${kok}/${dil}${yol === '/' ? '' : yol}`
}

// `alternates.languages` değeri: uygun her dil + `x-default` → Türkçe adres.
export function dilAlternatifleri(kok: string, yol: string, diller: readonly Dil[]): Record<string, string> {
  return {
    ...Object.fromEntries(diller.map((dil) => [dil, dilAdresi(kok, dil, yol)])),
    'x-default': dilAdresi(kok, ONTANIMLI_DIL, yol),
  }
}
