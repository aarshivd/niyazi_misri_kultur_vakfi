// "Yayındaki hâl değişti mi?" kararı (docs/06 → "Ortak kurallar"). Yenileme YALNIZCA yayındaki hâl değişince yapılır:
// yayınlama (zamanlanmış dahil), yayından kaldırma, yayındaki kaydı çöpe atma, çöpten YAYINLANMIŞ olarak geri yükleme, kalıcı silme.
// Taslak ve otomatik kayıt yenilemez (yoksa Görünüm ve düzen'in her otomatik kaydı bütün önbelleği silerdi).
//
// Payload 3.92 `afterChange`'te `previousDoc` olarak son TASLAĞI verir ve taslak dışı kayıtlarda ana satır zaten güncellenmiştir;
// bu yüzden kaydın önceki yayın durumu işlemden ÖNCE okunup saklanır (`hooks/baglam.ts` → `yayindakiOnce`).

export type OncekiYayin = {
  // İşlemden önce kaydın yayında olan bir sürümü var mıydı?
  yayindaydi: boolean
  // İşlemden önce çöp kutusunda mıydı? (Çöpteki kayıt sitede görünmez.)
  copteydi: boolean
}

export type SonrakiDurum = {
  // İşlem sonrası ana kaydın durumu (`doc._status`); taslaksız kayıtlarda undefined.
  durum?: string | null
  copte: boolean
}

export function yayindakiHalDegistiMi(once: OncekiYayin, sonra: SonrakiDurum, taslakKaydi: boolean): boolean {
  if (taslakKaydi) return false
  const oncedenGorunuyordu = once.yayindaydi && !once.copteydi
  const simdiGorunuyor = sonra.durum === 'published' && !sonra.copte
  return oncedenGorunuyordu || simdiGorunuyor
}
