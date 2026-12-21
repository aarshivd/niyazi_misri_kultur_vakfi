// Form durumundan motor verisine (denetim kutusu, tarayıcı): Payload `reduceFieldsToValues(durum, true)` boş bir dizi alanını `[]` yerine `undefined` veya `0`
// (satır sayısı) verebilir; `en az N satır` kuralı bu yüzden boş diziyi göremezdi. Alan yapılandırması dolaşılıp eksik diziler `[]` yapılır. Saf modül.
import type { GezginAlan } from './alan-gezgini'
import type { Belge } from './tipler'

const KAP = new Set(['row', 'collapsible'])

function tamamla(alanlar: readonly GezginAlan[], veri: Belge): void {
  for (const alan of alanlar) {
    if (alan.type === 'ui') continue
    if (KAP.has(alan.type)) {
      tamamla(alan.fields ?? [], veri)
      continue
    }
    if (alan.type === 'tabs') {
      for (const sekme of alan.tabs ?? []) {
        if (sekme.name) {
          const ic = (veri[sekme.name] ??= {}) as Belge
          tamamla(sekme.fields, ic)
        } else {
          tamamla(sekme.fields, veri)
        }
      }
      continue
    }
    if (!alan.name) continue
    const deger = veri[alan.name]
    if (alan.type === 'group') {
      if (deger && typeof deger === 'object' && !Array.isArray(deger)) tamamla(alan.fields ?? [], deger as Belge)
      continue
    }
    if (alan.type === 'array' || alan.type === 'blocks') {
      if (!Array.isArray(deger)) {
        // Boş dizi: yok, 0 (satır sayısı) ya da null gelir.
        if (deger === undefined || deger === null || deger === 0) veri[alan.name] = []
        continue
      }
      for (const satir of deger) {
        if (!satir || typeof satir !== 'object') continue
        const blok = alan.type === 'blocks' ? alan.blocks?.find((b) => b.slug === (satir as Belge).blockType) : undefined
        tamamla(alan.type === 'blocks' ? (blok?.fields ?? []) : (alan.fields ?? []), satir as Belge)
      }
    }
  }
}

export function bosDizileriTamamla<T extends Belge>(alanlar: readonly GezginAlan[], veri: T): T {
  const kopya = structuredClone(veri) as Belge
  tamamla(alanlar, kopya)
  return kopya as T
}
