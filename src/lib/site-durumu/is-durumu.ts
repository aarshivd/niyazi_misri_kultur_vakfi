// Zamanlanmış işlerin "çözüldü mü?" kararı (saf; `veri.ts` kullanır, birim testlidir).
export type KayitBilgisi = { ad: string; durum: string | null; guncellendi: string | null }

/**
 * Hatalı bir zamanlanmış işin istediği sonuç sonradan elle sağlandıysa iş "çözüldü" sayılır ve bulgu üretmez (hatalı iş satırı kuyruktan kendiliğinden silinmediği için bulgu
 * kalıcı olurdu): yayın işi için kayıt zamanlanan andan SONRA yayınlanmışsa, yayından kaldırma işi için kayıt şimdi taslaksa.
 */
export function zamanliIsCozuldu(tur: 'publish' | 'unpublish' | null, bilgi: Pick<KayitBilgisi, 'durum' | 'guncellendi'>, isZamani: string | null): boolean {
  if (tur === 'unpublish') return bilgi.durum === 'draft'
  if (tur === 'publish') {
    if (bilgi.durum !== 'published' || !bilgi.guncellendi || !isZamani) return false
    return Date.parse(bilgi.guncellendi) >= Date.parse(isZamani)
  }
  return false
}
