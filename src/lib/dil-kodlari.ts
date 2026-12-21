// Dil kodları ve yönü; Next'e bağımlı olmayan saf sabitler (docs/07 → ilk tablo). Türkçe kaynak dildir; Arapça sağdan sola.
export const DILLER = ['tr', 'en', 'ar', 'ku', 'zza'] as const
export type Dil = (typeof DILLER)[number]
export const ONTANIMLI_DIL: Dil = 'tr'

// Dillerin kendi yazılışıyla adları (panel iletileri ve denetim bulguları).
export const DIL_ADLARI: Record<string, string> = { tr: 'Türkçe', en: 'English', ar: 'العربية', ku: 'Kurdî', zza: 'Zazakî' }

export function dilMi(deger: string | undefined | null): deger is Dil {
  return !!deger && (DILLER as readonly string[]).includes(deger)
}

export function yon(dil: Dil): 'ltr' | 'rtl' {
  return dil === 'ar' ? 'rtl' : 'ltr'
}
