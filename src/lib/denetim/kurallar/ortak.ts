// Kayıt kurallarının ortak yardımcıları (saf; tarayıcıda ve sunucuda çalışır).
import { gunKismi, istanbulGunu } from '../../tarih'
import type { Belge, Bulgu, KuralBaglami } from '../tipler'

export const metin = (deger: unknown): string | undefined => (typeof deger === 'string' && deger.trim() !== '' ? deger.trim() : undefined)

export const nesne = (deger: unknown): Belge => (deger && typeof deger === 'object' && !Array.isArray(deger) ? (deger as Belge) : {})

export const dizi = (deger: unknown): unknown[] => (Array.isArray(deger) ? deger : [])

// Gün alanı (`date`, yalnızca gün) bugünden önce mi? İstanbul günü esas alınır (`tarih.ts`; panelden öğlen, seed'den gece yarısı saklanır).
export function gunGecmisMi(deger: unknown, simdi: string): boolean {
  const s = metin(deger)
  if (!s) return false
  return gunKismi(s) < istanbulGunu(new Date(simdi))
}

// An alanı (`dayAndTime`) şimdiden önce mi?
export function anGecmisMi(deger: unknown, simdi: string): boolean {
  const s = metin(deger)
  if (!s) return false
  const zaman = Date.parse(s)
  return Number.isFinite(zaman) && zaman < Date.parse(simdi)
}

// Kısa ad yayındaki kısa addan farklıysa: eski bağlantılar yeni adrese yönlendirilir (docs/12 → "Adres değişince eski bağlantılar çalışır").
export function adresDegisiyor(veri: Belge, baglam: KuralBaglami): Bulgu[] {
  const yayindakiAd = metin(baglam.yayindaki?.slug)
  const yeniAd = metin(veri.slug)
  if (!yayindakiAd || !yeniAd || yayindakiAd === yeniAd) return []
  return [
    {
      seviye: 'bilgi',
      kod: 'adres-degisiyor',
      mesaj: 'Adres değişiyor; eski bağlantılar yeni adrese yönlendirilecek.',
      alan: 'slug',
    },
  ]
}

// Izgarada duran liste öğe sayısı satırı doldurmuyorsa uyarı (docs/12 → "Uzunluk sınırları").
export function izgaraUyarisi(ad: string, adet: number, sutun: number, alan: string): Bulgu[] {
  if (adet === 0 || adet % sutun === 0) return []
  const sutunAdi = sutun === 3 ? 'üçlü' : sutun === 4 ? 'dörtlü' : `${sutun}'li`
  return [
    {
      seviye: 'uyari',
      kod: 'izgara-bosluk',
      mesaj: `${ad} ${sutunAdi} satırlarda görünür; ${adet} öğeyle son satırda boşluk kalır.`,
      oneri: `Öğe sayısını ${sutun}'ün katı yapın.`,
      alan,
    },
  ]
}
