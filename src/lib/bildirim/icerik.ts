// Bildirim metni (docs/08 → "Bildirim"): başlık = duyuru başlığı, gövde = özet, `url` = duyuru adresi; abonenin dilinde. O dilde çeviri `tamam`
// değilse (veya o dilde başlık yoksa) Türkçe gönderilir. Duyuru `locale: 'all'` + `fallbackLocale: false` ile okunmuş olmalıdır.
import { ceviriDurumlari } from '../ceviri-durumu'
import { ONTANIMLI_DIL, type Dil } from '../dil-kodlari'

export type BildirimIcerigi = { title: string; body: string; url: string; lang: Dil }

const EN_FAZLA_BASLIK = 120
const EN_FAZLA_GOVDE = 160

function yerel(deger: unknown, dil: Dil): string {
  if (typeof deger === 'string') return deger.trim()
  if (deger && typeof deger === 'object') {
    const d = (deger as Record<string, unknown>)[dil]
    return typeof d === 'string' ? d.trim() : ''
  }
  return ''
}

function kisalt(metin: string, sinir: number): string {
  const karakterler = Array.from(metin)
  return karakterler.length <= sinir ? metin : `${karakterler.slice(0, sinir - 1).join('').trimEnd()}…`
}

export function bildirimIcerigi(duyuru: Record<string, unknown>, dil: Dil): BildirimIcerigi | null {
  const slug = typeof duyuru.slug === 'string' ? duyuru.slug : yerel(duyuru.slug, ONTANIMLI_DIL)
  const turkceBaslik = yerel(duyuru.title, ONTANIMLI_DIL)
  if (!slug || !turkceBaslik) return null

  const kullan: Dil = dil !== ONTANIMLI_DIL && ceviriDurumlari(duyuru.translationStatus)[dil] === 'tamam' && yerel(duyuru.title, dil) !== '' ? dil : ONTANIMLI_DIL
  const baslik = yerel(duyuru.title, kullan)
  const ozet = yerel(duyuru.excerpt, kullan) || (kullan === ONTANIMLI_DIL ? '' : yerel(duyuru.excerpt, ONTANIMLI_DIL))
  return {
    title: kisalt(baslik, EN_FAZLA_BASLIK),
    body: kisalt(ozet, EN_FAZLA_GOVDE),
    url: `/${dil}/duyurular/${encodeURIComponent(slug)}`,
    lang: kullan,
  }
}
