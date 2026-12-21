// Telefon numarası yardımcıları (docs/04-sayfalar/00 → "Bağlantı biçimleri"). Panelde numara `+90XXXXXXXXXX` saklanır;
// girdi `0 (5XX) …`, `+90 5XX …`, `90 5XX …` veya 10 haneli ulusal biçimde de gelebilir. `[Telefon]` gibi yer tutucu → null.

/** Ulusal 10 haneyi döndürür (`5XXXXXXXXX`); numara değilse null. */
function ulusalHaneler(girdi: string | null | undefined): string | null {
  if (!girdi) return null
  const metin = girdi.trim()
  // Rakam, boşluk ve yaygın ayraçlardan başka karakter varsa (ör. "[Telefon]") numara değildir.
  if (!/^\+?[\d\s().-]+$/.test(metin)) return null
  let rakamlar = metin.replace(/\D/g, '')
  if (metin.startsWith('+') || rakamlar.startsWith('90')) {
    if (!rakamlar.startsWith('90')) return null
    rakamlar = rakamlar.slice(2)
  }
  if (rakamlar.startsWith('0')) rakamlar = rakamlar.slice(1)
  return /^[1-9]\d{9}$/.test(rakamlar) ? rakamlar : null
}

/** `+90XXXXXXXXXX` (panelde saklanan biçim); geçersizse null. */
export function telefonNormalize(girdi: string | null | undefined): string | null {
  const h = ulusalHaneler(girdi)
  return h ? `+90${h}` : null
}

/** Görüntü biçimi `0 (5XX) XXX XX XX`; geçersizse null. */
export function telefonGoster(girdi: string | null | undefined): string | null {
  const h = ulusalHaneler(girdi)
  return h ? `0 (${h.slice(0, 3)}) ${h.slice(3, 6)} ${h.slice(6, 8)} ${h.slice(8, 10)}` : null
}

/** `tel:+90XXXXXXXXXX`; geçersizse null (öğe bağlantısız çizilir). */
export function telBaglantisi(girdi: string | null | undefined): string | null {
  const n = telefonNormalize(girdi)
  return n ? `tel:${n}` : null
}

/** wa.me numarası: artı ve baştaki sıfır olmadan (`90XXXXXXXXXX`); geçersizse null. */
export function waNumarasi(girdi: string | null | undefined): string | null {
  const n = telefonNormalize(girdi)
  return n ? n.slice(1) : null
}

/** Numara alanı doldurulmuş mu? (`[Telefon]` gibi yer tutucu da dolu sayılır: eylem bağlantısız ama görünür; tamamen boşsa gizlenir.) */
export function numaraGirildiMi(girdi: string | null | undefined): boolean {
  return Boolean(girdi && girdi.trim() !== '')
}
