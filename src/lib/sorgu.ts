// Arama parametrelerini next-intl'in `query` biçimine çevirir (aynı anahtar birden çoksa dizi).
export function sorguNesnesi(parametreler: URLSearchParams): Record<string, string | string[]> {
  const sonuc: Record<string, string | string[]> = {}
  for (const anahtar of new Set(parametreler.keys())) {
    const degerler = parametreler.getAll(anahtar)
    sonuc[anahtar] = degerler.length > 1 ? degerler : (degerler[0] ?? '')
  }
  return sonuc
}
