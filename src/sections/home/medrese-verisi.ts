// Ana sayfa "Medreselerimiz" bölümünün istemciye giden DAR verisi ve saf eşlemeleri.
// KONUM GİZLİLİĞİ: koordinat ve açık adres burada yoktur; yalnızca `hasLocation` (Haritada aç düğmesi var mı) taşınır.
// Telefon/WhatsApp bağlantıları yalnızca yayın onaylı numaradan (PublicMedrese zaten onaysızsa boş verir) ya da genel hattan gelir.
import { ILCELER } from '@/lib/ilceler'
import type { PublicAyarlar, PublicMedrese } from '@/lib/public-dto'
import { telBaglantisi, numaraGirildiMi, telefonNormalize } from '@/lib/telefon'
import { whatsappBaglantisi } from '@/lib/whatsapp'
import type { Yerel } from '@/lib/yerel'

export type MedreseSatiri = {
  slug: string
  name: Yerel
  /** İlçe kodu (`districts.*`); battalgazi ve yesilyurt ayrı ilçelerdir. */
  district: string
  /** Mesaj dosyasında karşılığı yoksa kullanılacak ad (Türkçe). */
  districtName: string
  neighborhood: string
  cardTag: Yerel | null
  cardTime: Yerel | null
  hasLocation: boolean
  /** `tel:+90…`; medresenin onaylı numarası, yoksa genel hat, yoksa null. */
  telHref: string | null
  /** `https://wa.me/…?text=…`; medrese numarası, yoksa genel hat, yoksa null. */
  waHref: string | null
  /** Numara alanı dolu (yer tutucu dahil): eylem çizilir, geçerli numara yoksa bağlantısız. Hiç numara yoksa false: eylem gizli. */
  telVar: boolean
  waVar: boolean
}

/** Ana sayfada "Tümü" görünümünde gösterilen medrese sayısı. */
export const ANA_SAYFA_MEDRESE_ADEDI = 3

/** Haritadaki 13 ilçenin kodları (alfabetik). */
export const HARITA_ILCELERI: readonly string[] = ILCELER.map((i) => i.value)

export function medreseSatirlari(
  medreseler: readonly PublicMedrese[],
  ayarlar: Pick<PublicAyarlar, 'contact'>,
  /** `whatsapp.madrasa` mesajı (medrese adıyla). */
  waMesaji: (ad: string) => string,
): MedreseSatiri[] {
  return medreseler.map((m) => {
    const mesaj = waMesaji(m.name.text)
    return {
      slug: m.slug,
      name: m.name,
      district: m.district,
      districtName: m.districtName,
      neighborhood: m.neighborhood.trim(),
      cardTag: m.cardTag,
      cardTime: m.cardTime,
      hasLocation: m.hasLocation,
      telHref: telBaglantisi(m.phone) ?? telBaglantisi(ayarlar.contact.phone),
      waHref: whatsappBaglantisi(m.whatsapp, mesaj) ?? whatsappBaglantisi(ayarlar.contact.whatsapp, mesaj),
      telVar: numaraGirildiMi(m.phone) || numaraGirildiMi(ayarlar.contact.phone),
      waVar: numaraGirildiMi(m.whatsapp) || numaraGirildiMi(ayarlar.contact.whatsapp),
    }
  })
}

/** Haritada nokta alacak ilçe kodları: en az bir medresesi olan ilçeler (haritada olmayan kod atlanır). */
export function ilceNoktalari(satirlar: readonly Pick<MedreseSatiri, 'district'>[]): string[] {
  const bulunan = new Set(satirlar.map((s) => s.district))
  return HARITA_ILCELERI.filter((kod) => bulunan.has(kod))
}

/** Listede görünecek medreseler: seçim yoksa ilk `adet` (sıra korunur), ilçe seçiliyse o ilçenin tümü. */
export function gorunenMedreseler<T extends Pick<MedreseSatiri, 'district'>>(
  satirlar: readonly T[],
  secili: string | null,
  adet = ANA_SAYFA_MEDRESE_ADEDI,
): T[] {
  return secili === null ? satirlar.slice(0, adet) : satirlar.filter((s) => s.district === secili)
}

/** Medresesi olmayan ilçede genel hattın WhatsApp bağlantısı için normalize numara (`+90…`); yoksa null. */
export function genelWaNumarasi(ayarlar: Pick<PublicAyarlar, 'contact'>): string | null {
  return telefonNormalize(ayarlar.contact.whatsapp)
}

/** Adres satırı: "[Mahalle] Mah. · İlçe"; mahalle boşsa yalnızca ilçe. */
export function adresSatiri(mahalleMetni: string | null, ilce: string): string {
  return mahalleMetni ? `${mahalleMetni} · ${ilce}` : ilce
}
