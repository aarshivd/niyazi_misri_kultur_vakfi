// Çok dilli (`locale: 'all'`) belgeden tek bir dilin görünümü: yerelleştirilmiş alanların değeri `{ tr, en, … }` haritası yerine o dilin değeri olur. Değişiklik günlüğü,
// yayındaki sürümü (tüm diller) açık dildeki kayıtla karşılaştırırken kullanır. Saf modül.
import type { GezginAlan } from './alan-gezgini'
import type { Belge } from './tipler'

const KAP = new Set(['row', 'collapsible'])

function dilimle(alanlar: readonly GezginAlan[], kaynak: Belge, hedef: Belge, dil: string, ustYerelDegil: boolean): void {
  for (const alan of alanlar) {
    if (alan.type === 'ui') continue
    if (KAP.has(alan.type)) {
      dilimle(alan.fields ?? [], kaynak, hedef, dil, ustYerelDegil)
      continue
    }
    if (alan.type === 'tabs') {
      for (const sekme of alan.tabs ?? []) {
        if (sekme.name) {
          const ic = kaynak[sekme.name]
          if (ic && typeof ic === 'object' && !Array.isArray(ic)) {
            const cikti: Belge = {}
            dilimle(sekme.fields, ic as Belge, cikti, dil, ustYerelDegil)
            hedef[sekme.name] = cikti
          }
        } else dilimle(sekme.fields, kaynak, hedef, dil, ustYerelDegil)
      }
      continue
    }
    if (!alan.name) continue
    let deger = kaynak[alan.name]
    if (alan.localized === true && deger && typeof deger === 'object' && !Array.isArray(deger)) deger = (deger as Belge)[dil]
    else if (alan.localized === true && Array.isArray(deger)) deger = undefined
    hedef[alan.name] = govdeyiDilimle(alan, deger, dil)
  }
}

function govdeyiDilimle(alan: GezginAlan, deger: unknown, dil: string): unknown {
  if (deger === undefined || deger === null) return deger
  if (alan.type === 'group' && typeof deger === 'object' && !Array.isArray(deger)) {
    const cikti: Belge = {}
    dilimle(alan.fields ?? [], deger as Belge, cikti, dil, false)
    return cikti
  }
  if (alan.type === 'array' && Array.isArray(deger)) {
    return deger.map((satir) => {
      if (!satir || typeof satir !== 'object') return satir
      const cikti: Belge = {}
      if ('id' in (satir as Belge)) cikti.id = (satir as Belge).id
      dilimle(alan.fields ?? [], satir as Belge, cikti, dil, false)
      return cikti
    })
  }
  if (alan.type === 'blocks' && Array.isArray(deger)) {
    return deger.map((satir) => {
      if (!satir || typeof satir !== 'object') return satir
      const blok = alan.blocks?.find((b) => b.slug === (satir as Belge).blockType)
      const cikti: Belge = { blockType: (satir as Belge).blockType }
      if ('id' in (satir as Belge)) cikti.id = (satir as Belge).id
      dilimle(blok?.fields ?? [], satir as Belge, cikti, dil, false)
      return cikti
    })
  }
  return deger
}

export function dilDilimi(alanlar: readonly GezginAlan[], belge: Belge, dil: string): Belge {
  const cikti: Belge = {}
  dilimle(alanlar, belge, cikti, dil, true)
  return cikti
}
