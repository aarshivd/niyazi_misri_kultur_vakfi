// Arayüz metni anahtarları (`src/messages/tr.json`'daki düz yollar: `home.hero.lead`). Panelde Arayüz metinleri yalnızca bu
// anahtarlar için oluşturulabilir (docs/12 → "Arayüz metinleri").
import tr from '@/messages/tr.json'
import type { MesajAgaci } from './mesajlar'

function duzlestir(agac: MesajAgaci, onek = ''): string[] {
  return Object.entries(agac).flatMap(([ad, deger]) =>
    typeof deger === 'string' ? [`${onek}${ad}`] : duzlestir(deger, `${onek}${ad}.`),
  )
}

export const ARAYUZ_ANAHTARLARI: ReadonlySet<string> = new Set(duzlestir(tr as MesajAgaci))

export function arayuzAnahtariVarMi(anahtar: string): boolean {
  return ARAYUZ_ANAHTARLARI.has(anahtar)
}
