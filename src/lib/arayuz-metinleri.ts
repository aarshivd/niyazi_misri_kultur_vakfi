import { cache } from 'react'
import type { Dil } from './diller'
import type { MesajAgaci } from './mesajlar'

// Paneldeki Arayüz metinleri (`ui-texts`) değişiklikleri. Dil başına yalnızca değiştirilen anahtarlar döner; `queries.ts` üzerinden
// okunur (dil yedeği kapalı). `taslak` yalnızca sayfa taslak kipindeyken true olur (docs/12).
async function degisiklikleriOku(
  diller: readonly Dil[],
  secenekler: { taslak: boolean },
): Promise<Partial<Record<Dil, MesajAgaci>>> {
  try {
    const { arayuzDegisiklikleri } = await import('./queries')
    return await arayuzDegisiklikleri(diller, secenekler)
  } catch (hata) {
    // Arayüz metni okunamazsa site kod içindeki öntanımlı metinlerle açılır (docs/12 → "Dayanıklı gösterim").
    console.error('[arayuz-metinleri] değişiklikler okunamadı', hata instanceof Error ? hata.message : '')
    return Object.fromEntries(diller.map((dil) => [dil, {}])) as Partial<Record<Dil, MesajAgaci>>
  }
}

// İstek başına bir kez okunur (docs/12). React `cache` argümanları referansla karşılaştırır; bu yüzden
// çağıran taraf `diller`i tek dizi olarak, `taslak`ı ise ilkel değer olarak geçer.
const okuOnbellekli = cache((anahtar: string, taslak: boolean) =>
  degisiklikleriOku(anahtar.split(',') as Dil[], { taslak }),
)

export function getOverrides(
  diller: readonly Dil[],
  secenekler: { taslak: boolean },
): Promise<Partial<Record<Dil, MesajAgaci>>> {
  return okuOnbellekli([...diller].sort().join(','), secenekler.taslak)
}
