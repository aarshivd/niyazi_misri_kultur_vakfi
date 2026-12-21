// docs/06 → simge seti: panelde seçilebilen simgeler (Vakfımız ilkeleri, Risale-i Nur konuları, bilgi kutuları, tarihçe yer çipleri, kitle çipleri).
// Tek kaynak: hem Payload alanları (`globals/AboutPage.ts`) hem DTO (`public-dto.ts`) buradan alır.
export const SIMGE_SECENEKLERI = ['book', 'lamp', 'mosque', 'users', 'star', 'mushaf', 'sun', 'shield', 'grad', 'user', 'cal', 'pin', 'globe'] as const
export type SimgeAdi = (typeof SIMGE_SECENEKLERI)[number]
