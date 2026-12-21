// Medreseler sayfasının istemciye giden DAR verisi ve saf türetmeleri (docs/04-sayfalar/05-medreseler.md).
// `PublicMedrese` istemciye olduğu gibi gitmez: yalnızca sayfanın ve panelin çizdiği alanlar izin listesiyle geçer.
// KONUM GİZLİLİĞİ: koordinat ve açık adres burada yoktur; yalnızca `haritaVar` (Haritada aç eylemi çizilsin mi) taşınır.
// Telefon/WhatsApp bağlantıları yalnızca yayın onaylı numaradan gelir (PublicMedrese onaysızsa zaten boş verir); kartın "Ara" eylemi
// (ana sayfadaki satır kalıbı) ayrıca genel hatta düşer, panel düşmez.
import { aramaMetni } from '@/lib/normalize'
import type { PublicAyarlar, PublicMedrese } from '@/lib/public-dto'
import { numaraGirildiMi, telBaglantisi, telefonGoster } from '@/lib/telefon'
import { whatsappBaglantisi } from '@/lib/whatsapp'
import type { Yerel } from '@/lib/yerel'
import { HARITA_ILCELERI } from '@/sections/home/medrese-verisi'
import type { ProgramGorseli } from '@/sections/programlar/program-verisi'

export type MedreseHizmeti = { ad: Yerel; zaman: Yerel | null }

export type MedreseIletisimi = {
  /** Sorumlu adı (yayın onaylı değilse boş). */
  ad: string
  /** Gösterilen numara: geçerliyse `0 (5XX) …`, değilse girilen metin olduğu gibi (yer tutucu veridir); boşsa null. */
  telefon: string | null
  /** `tel:+90…`; geçerli numara yoksa null. */
  telHref: string | null
  /** Numara alanı dolu (yer tutucu dahil): eylem çizilir, `telHref` yoksa bağlantısız. */
  telVar: boolean
  /** `https://wa.me/…?text=…` (yalnızca medresenin kendi numarası); yoksa null. */
  waHref: string | null
  waVar: boolean
  ziyaret: Yerel | null
}

export type MedreseKarti = {
  slug: string
  /** Panel adresinde geçerli adlar: güncel kısa ad + eski kısa adlar (eski bağlantılar çalışır). */
  slugAdlari: string[]
  ad: Yerel
  /** İlçe kodu (`districts.*`). */
  ilce: string
  /** Mesaj dosyasında karşılığı yoksa kullanılacak ad (Türkçe). */
  ilceAdi: string
  mahalle: string
  /** İlk fotoğraf (kart ve panel kapağı); yoksa null. */
  foto: ProgramGorseli | null
  fotolar: ProgramGorseli[]
  kartEtiket: Yerel | null
  kartZaman: Yerel | null
  hizmetler: MedreseHizmeti[]
  hakkinda: Yerel | null
  haritaVar: boolean
  /** Kartın "Ara" eylemi: medresenin numarası, yoksa genel hat (ana sayfadaki satırla aynı). */
  kartTelHref: string | null
  kartTelVar: boolean
  iletisim: MedreseIletisimi
}

export function medreseKarti(
  m: PublicMedrese,
  ayarlar: Pick<PublicAyarlar, 'contact'>,
  /** `whatsapp.madrasa` mesajı (medrese adıyla). */
  waMesaji: (ad: string) => string,
): MedreseKarti {
  const fotolar: ProgramGorseli[] = m.photos.map((g) => ({ url: g.url, alt: g.alt, focalX: g.focalX, focalY: g.focalY, blurDataURL: g.blurDataURL }))
  const ham = m.phone.trim()
  return {
    slug: m.slug,
    slugAdlari: [m.slug, ...m.previousSlugs],
    ad: m.name,
    ilce: m.district,
    ilceAdi: m.districtName,
    mahalle: m.neighborhood.trim(),
    foto: fotolar[0] ?? null,
    fotolar,
    kartEtiket: m.cardTag,
    kartZaman: m.cardTime,
    hizmetler: m.services.map((s) => ({ ad: s.name, zaman: s.time })),
    hakkinda: m.about,
    haritaVar: m.hasLocation,
    kartTelHref: telBaglantisi(m.phone) ?? telBaglantisi(ayarlar.contact.phone),
    kartTelVar: numaraGirildiMi(m.phone) || numaraGirildiMi(ayarlar.contact.phone),
    iletisim: {
      ad: m.contactName.trim(),
      telefon: telefonGoster(m.phone) ?? (ham !== '' ? ham : null),
      telHref: telBaglantisi(m.phone),
      telVar: numaraGirildiMi(m.phone),
      waHref: whatsappBaglantisi(m.whatsapp, waMesaji(m.name.text)),
      waVar: numaraGirildiMi(m.whatsapp),
      ziyaret: m.visitingHours,
    },
  }
}

/** Haritada nokta alacak ilçe kodları: en az bir medresesi olan ilçeler (haritada olmayan kod atlanır). */
export function medreseliIlceler(kartlar: readonly Pick<MedreseKarti, 'ilce'>[]): string[] {
  const bulunan = new Set(kartlar.map((k) => k.ilce))
  return HARITA_ILCELERI.filter((kod) => bulunan.has(kod))
}

// --- Adres durumu (?ilce ?q ?yakin) ----------------------------------------------------------------------------------------------

export type MedreselerFiltresi = {
  /** Seçili ilçe kodu; null = Tümü. */
  ilce: string | null
  /** Ham arama metni (yazıldığı gibi). */
  q: string
  /** "Bana en yakın" sıralaması istendi mi (sonuç ayrıca `useEnYakin`'den gelir). */
  yakin: boolean
}

export const VARSAYILAN_FILTRE: MedreselerFiltresi = { ilce: null, q: '', yakin: false }

/** Aramanın adreste ve süzgeçte tutulan en çok uzunluğu (kötü niyetli uzun adrese karşı). */
export const ARAMA_EN_FAZLA = 80

type SorguOkuyucu = { get(ad: string): string | null }

/** Adres parametrelerinden filtre; geçersiz ilçe kodu "Tümü"ye düşer. */
export function filtreyiOku(sorgu: SorguOkuyucu): MedreselerFiltresi {
  const ilce = sorgu.get('ilce')
  return {
    ilce: ilce !== null && HARITA_ILCELERI.includes(ilce) ? ilce : null,
    q: (sorgu.get('q') ?? '').slice(0, ARAMA_EN_FAZLA),
    yakin: sorgu.get('yakin') === '1',
  }
}

/** Filtreyi adres parametrelerine çevirir; varsayılanlar ve boş arama yazılmaz. */
export function filtreParametreleri(filtre: MedreselerFiltresi): URLSearchParams {
  const sorgu = new URLSearchParams()
  if (filtre.ilce !== null) sorgu.set('ilce', filtre.ilce)
  if (filtre.q.trim() !== '') sorgu.set('q', filtre.q.slice(0, ARAMA_EN_FAZLA))
  if (filtre.yakin) sorgu.set('yakin', '1')
  return sorgu
}

// --- Süzme, arama, yakın sıralama --------------------------------------------------------------------------------------------------

/**
 * İlçe ve arama süzgeci. Arama ad + mahalle + ilçe adında Türkçe duyarsızdır (`aramaMetni`: büyük-küçük harf, ı/i, ş/s…); sözcüklerin
 * HEPSİ geçmelidir. `yerelIlceAdi` verilirse ilçenin sayfa dilindeki adı da aranır.
 */
export function medreseleriSuz<T extends Pick<MedreseKarti, 'ad' | 'mahalle' | 'ilce' | 'ilceAdi'>>(
  kartlar: readonly T[],
  suzgec: Pick<MedreselerFiltresi, 'ilce' | 'q'>,
  yerelIlceAdi?: (kod: string) => string | null,
): T[] {
  const sozcukler = aramaMetni(suzgec.q.slice(0, ARAMA_EN_FAZLA)).split(' ').filter(Boolean)
  return kartlar.filter((k) => {
    if (suzgec.ilce !== null && k.ilce !== suzgec.ilce) return false
    if (sozcukler.length === 0) return true
    const havuz = aramaMetni([k.ad.text, k.mahalle, k.ilceAdi, yerelIlceAdi?.(k.ilce) ?? ''].join(' '))
    return sozcukler.every((s) => havuz.includes(s))
  })
}

/**
 * Yakın sıralama: mesafesi bilinenler km'ye göre (eşitte özgün sıra), bilinmeyenler (konumsuz ya da sonuçta olmayan) sonda,
 * özgün sırayla. `km` null ise sıra değişmez.
 */
export function yakinSirala<T extends Pick<MedreseKarti, 'slug'>>(kartlar: readonly T[], km: ReadonlyMap<string, number> | null): T[] {
  if (!km) return [...kartlar]
  // Sunucu gerçek mesafeye göre sıralı yanıt verir; km yuvarlandığı için eşitlikte (ör. ikisi de 0) Map'in ekleme sırası belirler.
  const sunucuSirasi = new Map([...km.keys()].map((slug, i) => [slug, i] as const))
  return kartlar
    .map((k, sira) => ({ k, sira, mesafe: km.get(k.slug), sunucu: sunucuSirasi.get(k.slug) ?? 0 }))
    .sort((a, b) => {
      if (a.mesafe === undefined && b.mesafe === undefined) return a.sira - b.sira
      if (a.mesafe === undefined) return 1
      if (b.mesafe === undefined) return -1
      return a.mesafe - b.mesafe || a.sunucu - b.sunucu || a.sira - b.sira
    })
    .map((s) => s.k)
}
