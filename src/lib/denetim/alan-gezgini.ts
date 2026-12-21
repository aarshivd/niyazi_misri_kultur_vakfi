// Payload alan yapılandırması ile veriyi birlikte dolaşan saf gezgin (yayın denetimi, zorlama verisi ve testler kullanır).
// İki kip:
//  - `duz`: değerler tek dilin düz değerleridir (isteğin dilindeki gelen veri veya yerelleştirilmemiş alanlar).
//  - `tum`: `locale: 'all'` ile okunmuş veridir; YALNIZCA yerelleştirilmiş yapraklar dolaşılır ve istenen her dil için ziyaret edilir
//    (yerelleştirilmemiş alanlar `duz` kipte zaten denetlenir).
// Dizi/blok satırları ve adlı gruplar iki kipte de dolaşılır; yol `layout.2.items.1.text` biçimindedir ("Alana git").

export type GezginAlan = {
  name?: string
  type: string
  localized?: boolean
  maxLength?: number
  minRows?: number
  maxRows?: number
  label?: unknown
  relationTo?: unknown
  hasMany?: boolean
  fields?: GezginAlan[]
  blocks?: { slug: string; fields: GezginAlan[] }[]
  tabs?: { name?: string; fields: GezginAlan[]; localized?: boolean }[]
  // `custom` sunucu yapılandırmasında vardır ama panelin istemci yapılandırmasında SİLİNİR; tarayıcıda da okunacak işaretler `admin.custom`'dadır.
  custom?: Record<string, unknown>
  admin?: { custom?: Record<string, unknown>; hidden?: boolean }
}

export type Kip = { tur: 'duz'; dil?: string } | { tur: 'tum'; diller: readonly string[] }

export type Ziyaret =
  | { tur: 'yaprak'; alan: GezginAlan; yol: string; dil?: string; deger: unknown }
  | { tur: 'dizi'; alan: GezginAlan; yol: string; dil?: string; deger: unknown[] }

type Kayit = Record<string, unknown>

const KAP = new Set(['row', 'collapsible'])

export function gez(alanlar: readonly GezginAlan[], veri: unknown, kip: Kip, ziyaret: (z: Ziyaret) => void, onYol: string[] = []): void {
  if (!veri || typeof veri !== 'object') return
  const kayit = veri as Kayit
  for (const alan of alanlar) {
    if (alan.type === 'ui') continue
    if (KAP.has(alan.type)) {
      gez(alan.fields ?? [], kayit, kip, ziyaret, onYol)
      continue
    }
    if (alan.type === 'tabs') {
      for (const sekme of alan.tabs ?? []) {
        if (sekme.name) {
          gez([{ name: sekme.name, type: 'group', fields: sekme.fields, localized: sekme.localized }], kayit, kip, ziyaret, onYol)
        } else {
          gez(sekme.fields, kayit, kip, ziyaret, onYol)
        }
      }
      continue
    }
    if (!alan.name) continue
    const yol = [...onYol, alan.name]
    const ham = kayit[alan.name]
    const yerel = alan.localized === true

    if (kip.tur === 'tum') {
      if (yerel) {
        if (!ham || typeof ham !== 'object') continue
        for (const dil of kip.diller) {
          const deger = (ham as Kayit)[dil]
          if (deger === undefined || deger === null) continue
          // Yerelleştirilmiş yaprak veya kap: o dilin değeri düz kipte ziyaret edilir.
          gez([{ ...alan, localized: false }], { [alan.name]: deger }, { tur: 'duz', dil }, ziyaret, onYol)
        }
      } else if (alan.type === 'array' || alan.type === 'blocks' || alan.type === 'group') {
        icerigeIn(alan, ham, kip, ziyaret, yol)
      }
      continue
    }
    // duz kip
    if (alan.type === 'array' || alan.type === 'blocks' || alan.type === 'group') {
      if (Array.isArray(ham) && (alan.type === 'array' || alan.type === 'blocks')) {
        ziyaret({ tur: 'dizi', alan, yol: yol.join('.'), ...(kip.dil ? { dil: kip.dil } : {}), deger: ham })
      }
      icerigeIn(alan, ham, kip, ziyaret, yol)
      continue
    }
    ziyaret({ tur: 'yaprak', alan, yol: yol.join('.'), ...(kip.dil ? { dil: kip.dil } : {}), deger: ham })
  }
}

function icerigeIn(alan: GezginAlan, ham: unknown, kip: Kip, ziyaret: (z: Ziyaret) => void, yol: string[]): void {
  if (alan.type === 'group') {
    gez(alan.fields ?? [], ham, kip, ziyaret, yol)
    return
  }
  if (!Array.isArray(ham)) return
  ham.forEach((satir, i) => {
    if (!satir || typeof satir !== 'object') return
    if (alan.type === 'array') {
      gez(alan.fields ?? [], satir, kip, ziyaret, [...yol, String(i)])
    } else {
      const blok = alan.blocks?.find((b) => b.slug === (satir as Kayit).blockType)
      if (blok) gez(blok.fields, satir, kip, ziyaret, [...yol, String(i)])
    }
  })
}

// Alanın panelde görünen adı (etiket yoksa alan adı).
export function alanEtiketi(alan: GezginAlan): string {
  if (typeof alan.label === 'string' && alan.label) return alan.label
  return alan.name ?? 'Alan'
}
