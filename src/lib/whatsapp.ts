import { waNumarasi } from './telefon'

/** `https://wa.me/90XXXXXXXXXX?text=<kodlanmış mesaj>`; numara geçersizse null. Mesaj boşsa `text` eklenmez. */
export function whatsappBaglantisi(numara: string | null | undefined, mesaj?: string | null): string | null {
  const wa = waNumarasi(numara)
  if (!wa) return null
  const metin = mesaj?.trim()
  return metin ? `https://wa.me/${wa}?text=${encodeURIComponent(metin)}` : `https://wa.me/${wa}`
}
