// Hangi dillerde yayınlanmamış taslak değişiklik var? (docs/12 → "Yayın onayı penceresi": "Şu dillerdeki taslak değişiklikler de yayınlanacak: English, Kurdî").
// "Yayınla" bütün dillerdeki taslakları birlikte yayınlar; onay penceresi açık dilin dışındaki bekleyen değişiklikleri listeler. Saf modül.
//
// Karşılaştırma yerelleştirilmiş alanların dil değerleri üzerindedir (`gez` "tüm diller" kipi); dizi satır kimlikleri (`id`) yok sayılır. Kayıt hiç yayınlanmamışsa
// (`yayindaki` null) değeri olan her dil "bekleyen" sayılır.
import { esit, kimliksiz } from '../yayindaki'
import { gez, type GezginAlan } from './alan-gezgini'
import type { Belge } from './tipler'

function bos(deger: unknown): boolean {
  return deger === undefined || deger === null || deger === '' || (Array.isArray(deger) && deger.length === 0)
}

// `dil|yol` → değer.
function dilDegerleri(alanlar: readonly GezginAlan[], belge: Belge | null, diller: readonly string[]): Map<string, { dil: string; deger: unknown }> {
  const harita = new Map<string, { dil: string; deger: unknown }>()
  if (!belge) return harita
  gez(alanlar, belge, { tur: 'tum', diller }, (z) => {
    if (z.tur !== 'yaprak' || !z.dil) return
    harita.set(`${z.dil}|${z.yol}`, { dil: z.dil, deger: kimliksiz(z.deger) })
  })
  return harita
}

export function bekleyenDiller(alanlar: readonly GezginAlan[], taslak: Belge | null, yayindaki: Belge | null, diller: readonly string[]): string[] {
  const t = dilDegerleri(alanlar, taslak, diller)
  const y = dilDegerleri(alanlar, yayindaki, diller)
  const degisen = new Set<string>()
  for (const anahtar of new Set([...t.keys(), ...y.keys()])) {
    const yeni = t.get(anahtar)
    const eski = y.get(anahtar)
    const dil = (yeni ?? eski)?.dil
    if (!dil) continue
    const a = yeni?.deger
    const b = eski?.deger
    if (bos(a) && bos(b)) continue
    if (!esit(a, b)) degisen.add(dil)
  }
  return diller.filter((d) => degisen.has(d))
}
