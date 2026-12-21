// Kullanılan kayıt koruması iletisi (docs/12 → "Kullanılan kayıt korunur"): çöpe atma, kalıcı silme ve yayından kaldırma engeli, "Nerede kullanılıyor?" kutusu ve
// Acil kaldır penceresi aynı metni kullanır. Hata ilk beş kullanan kaydı adlarıyla verir. Saf modül.
export type KullanimSatiri = { tur_etiketi: string; baslik: string; alan?: string }
export type Eylem = 'cope' | 'sil' | 'yayindan-kaldir'

const EN_COK_AD = 5

const ONERI: Record<Eylem, string> = {
  cope: 'Önce o kayıtlarda başka bir kayıt seçin veya kullanımı kaldırın; sonra çöp kutusuna atın.',
  sil: 'Önce o kayıtlarda başka bir kayıt seçin veya kullanımı kaldırın; sonra silin.',
  'yayindan-kaldir': 'Önce o kayıtlarda başka bir kayıt seçin veya kullanımı kaldırın; sonra yayından kaldırın.',
}

// Aynı türden kayıtlar bir arada sayılır: "Ders (4): A, B, C, D; Site ayarı: Site ayarları".
export function kullanimOzeti(kullanimlar: readonly KullanimSatiri[]): string {
  const gruplar = new Map<string, string[]>()
  for (const k of kullanimlar.slice(0, EN_COK_AD)) gruplar.set(k.tur_etiketi, [...(gruplar.get(k.tur_etiketi) ?? []), k.baslik])
  return [...gruplar.entries()].map(([tur, adlar]) => `${tur}: ${adlar.map((a) => `"${a}"`).join(', ')}`).join('; ')
}

/**
 * @param kayitTuru kaydın türü, küçük harfle ("medrese", "görsel", "kayıt programı")
 */
export function kullanimMesaji(kayitTuru: string, eylem: Eylem, kullanimlar: readonly KullanimSatiri[]): string {
  const sayi = kullanimlar.length
  const fazla = sayi > EN_COK_AD ? ` ve ${sayi - EN_COK_AD} yer daha` : ''
  return `Bu ${kayitTuru} ${sayi} yerde kullanılıyor (${kullanimOzeti(kullanimlar)}${fazla}). ${ONERI[eylem]}`
}
