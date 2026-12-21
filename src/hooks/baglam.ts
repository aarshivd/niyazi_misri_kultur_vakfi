// Kancalar arası paylaşılan istek bağlamı (`req.context`). Payload 3.92'de kancalar işlem sırasında birbirinin bilgisini ancak
// bağlam üzerinden görür:
//  - `istek`: `beforeOperation`'da yakalanan istek bilgisi (taslak kaydı mı, otomatik kayıt mı, yalnızca bir dili mi yayınlıyor).
//    Otomatik kayıt `?autosave=true&draft=true`, "Taslak kaydet" `?draft=true`, "Yayından kaldır" `{_status:'draft'}` + draft bayrağı YOK.
//  - `yayindakiOnce`: kaydın işlemden önceki yayındaki sürümü (kayıt anahtarıyla).
import type { RequestContext } from 'payload'
import type { Belge } from '@/lib/yayindaki'

export type IstekBilgisi = {
  draft: boolean
  autosave: boolean
  publishSpecificLocale?: string
  unpublishAllLocales?: boolean
}

export type YayindakiOnce = {
  // Yayındaki sürüm (yayında değilse null).
  belge: Belge | null
  copteydi: boolean
}

type BaglamAlani = { istek?: IstekBilgisi; yayindakiOnce?: Record<string, YayindakiOnce> }

export function istekBilgisiAl(context: RequestContext): IstekBilgisi | undefined {
  return (context as BaglamAlani).istek
}

export function istekBilgisiYaz(context: RequestContext, bilgi: IstekBilgisi): void {
  const c = context as BaglamAlani
  if (!c.istek) c.istek = bilgi
}

export function kayitAnahtari(ad: string, id: string | number | undefined): string {
  return `${ad}:${id ?? 'yeni'}`
}

export function yayindakiOnceAl(context: RequestContext, anahtar: string): YayindakiOnce | undefined {
  return (context as BaglamAlani).yayindakiOnce?.[anahtar]
}

export function yayindakiOnceYaz(context: RequestContext, anahtar: string, deger: YayindakiOnce): void {
  const c = context as BaglamAlani
  c.yayindakiOnce = { ...(c.yayindakiOnce ?? {}), [anahtar]: deger }
}

// Taslak kaydı (otomatik kayıt dahil) yayındaki hâli değiştirmez. `draft` bayrağı `_status: 'published'` gönderen isteklerde (toplu yayın)
// zaten kapatılır (`istek-bilgisi.ts`).
export function taslakKaydiMi(context: RequestContext): boolean {
  return istekBilgisiAl(context)?.draft === true
}

// Panelin "Taslak olarak geri yükle" işlemi: sürümün verisi (yayımlanmış sürümse `_status: 'published'` dahil) `beforeChange`'e gelir ama ana
// satıra yazılmaz, yeni bir TASLAK sürümü olur. Yayın denetimi, kısa ad geçmişi ve yayın tarihi kancaları bu durumda çalışmaz.
export function taslakGeriYuklemeMi(context: RequestContext): boolean {
  return (context as { isRestoringVersion?: boolean }).isRestoringVersion === true && istekBilgisiAl(context)?.draft === true
}
