// Çevirmen yalnızca yerelleştirilmiş (çevrilebilir) alanları günceller (docs/06 → "Çevirmen kuralı"). Yerelleştirilmemiş alanlara
// alan düzeyinde `update` erişimi çevirmene kapatılır.
//
// Kilit yalnızca VERİ TAŞIYAN YAPRAK alanlara konur. Dizi, grup, blok ve sekme kaplarına konmaz: kapta `update` erişimi
// reddedilirse Payload kabın tamamını (içindeki yerel alanlarla birlikte) siler ve çevirmen `exceptions[0].note` gibi alanları
// hiç düzenleyemezdi. Dizi satırı ekleme/çıkarma ise `hooks/cevirmen-korumasi.ts` içinde satır sayısı karşılaştırmasıyla engellenir.
import type { Field, FieldAccess } from 'payload'
import { cevirmenMi } from '@/access/roller'

const KAP_TURLERI = new Set(['array', 'group', 'blocks', 'tabs', 'row', 'collapsible'])

function kilitle(alan: Field): Field {
  const onceki: FieldAccess | undefined = (alan as { access?: { update?: FieldAccess } }).access?.update
  const update: FieldAccess = async (args) => {
    if (cevirmenMi(args.req)) return false
    return onceki ? onceki(args) : true
  }
  return { ...alan, access: { ...((alan as { access?: object }).access ?? {}), update } } as Field
}

export function cevirmenKilidi(alanlar: Field[], ustYerel = false): Field[] {
  return alanlar.map((alan): Field => {
    const yerel = ustYerel || ('localized' in alan && alan.localized === true)

    if (alan.type === 'tabs') {
      return { ...alan, tabs: alan.tabs.map((sekme) => ({ ...sekme, fields: cevirmenKilidi(sekme.fields, yerel || ('localized' in sekme && sekme.localized === true)) })) } as Field
    }
    if (alan.type === 'row' || alan.type === 'collapsible') {
      return { ...alan, fields: cevirmenKilidi(alan.fields, yerel) } as Field
    }
    if (alan.type === 'array' || alan.type === 'group') {
      return { ...alan, fields: cevirmenKilidi(alan.fields, yerel) } as Field
    }
    if (alan.type === 'blocks') {
      return { ...alan, blocks: alan.blocks.map((blok) => ({ ...blok, fields: cevirmenKilidi(blok.fields, yerel) })) } as Field
    }
    if (alan.type === 'ui' || !('name' in alan) || KAP_TURLERI.has(alan.type)) return alan
    return yerel ? alan : kilitle(alan)
  })
}
