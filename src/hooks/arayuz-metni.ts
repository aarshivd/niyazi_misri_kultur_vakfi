// Arayüz metni kancaları (docs/06 → `ui-texts`).
import type { CollectionBeforeChangeHook } from 'payload'
import { varsayilanMetin } from '@/lib/arayuz-varsayilanlari'
import { dilMi } from '@/lib/dil-kodlari'

type Veri = Record<string, unknown>

// `defaultAtSave`: kaydedildiği andaki öntanımlı metin, DİL DİL (isteğin dilindeki). Kod güncellemesiyle öntanımlı metin değişirse Site durumu "öntanımlı değişti" uyarısı verir
// ve gezgin satırı işaretler: yönetici, özel metnin yeni öntanımlıyla hâlâ uyumlu olup olmadığına bakar. Anahtar yoksa veya bilinmiyorsa yazılmaz.
export const varsayilanKaydiKancasi: CollectionBeforeChangeHook = ({ data, originalDoc, req }) => {
  const veri = data as Veri
  const anahtar = typeof veri.key === 'string' ? veri.key : typeof (originalDoc as Veri | undefined)?.key === 'string' ? ((originalDoc as Veri).key as string) : undefined
  const dil = typeof req.locale === 'string' ? req.locale : undefined
  if (!anahtar || !dilMi(dil)) return data
  const varsayilan = varsayilanMetin(anahtar, dil)
  if (varsayilan !== undefined) veri.defaultAtSave = varsayilan
  return data
}
