// Malatya ilçe kodları (docs/07 → "İlçe ve yer kodları"). Medrese ilçe seçimi ve kayıt bölgeleri buradan gelir.
export const ILCELER = [
  { value: 'akcadag', label: 'Akçadağ' },
  { value: 'arapgir', label: 'Arapgir' },
  { value: 'arguvan', label: 'Arguvan' },
  { value: 'battalgazi', label: 'Battalgazi' },
  { value: 'darende', label: 'Darende' },
  { value: 'dogansehir', label: 'Doğanşehir' },
  { value: 'doganyol', label: 'Doğanyol' },
  { value: 'hekimhan', label: 'Hekimhan' },
  { value: 'kale', label: 'Kale' },
  { value: 'kuluncak', label: 'Kuluncak' },
  { value: 'puturge', label: 'Pütürge' },
  { value: 'yazihan', label: 'Yazıhan' },
  { value: 'yesilyurt', label: 'Yeşilyurt' },
] as const

export type IlceKodu = (typeof ILCELER)[number]['value']

// Kayıt bölgeleri (`contact-points.regions`).
export const KAYIT_BOLGELERI = [
  { value: 'merkez', label: 'Merkez (Battalgazi · Yeşilyurt)' },
  { value: 'darende', label: 'Darende' },
  { value: 'akcadag', label: 'Akçadağ' },
  { value: 'dogansehir', label: 'Doğanşehir' },
  { value: 'hekimhan', label: 'Hekimhan' },
  { value: 'diger', label: 'Diğer ilçeler' },
] as const

export function ilceAdi(kod: string): string | undefined {
  return ILCELER.find((i) => i.value === kod)?.label
}

// Namaz vakti yerleri (docs/08): Merkez (Battalgazi · Yeşilyurt) + diğer 11 ilçe. Kodlar `prayer-times.place` ile aynıdır;
// görünen adlar arayüz metnindedir (`places.*`).
export const VAKIT_YERLERI = ['merkez', ...ILCELER.filter((i) => i.value !== 'battalgazi' && i.value !== 'yesilyurt').map((i) => i.value)] as const
export type VakitYeri = (typeof VAKIT_YERLERI)[number]
// Yer seçilmemişken ve geçersiz seçimde kullanılan yer; üst şerit "Malatya" etiketi de bunun içindir.
export const ONTANIMLI_YER: VakitYeri = 'merkez'

export function vakitYeriMi(deger: unknown): deger is VakitYeri {
  return typeof deger === 'string' && (VAKIT_YERLERI as readonly string[]).includes(deger)
}
