import { now } from '@/lib/now'

// "Bana en yakın" istemci akışı (docs/04 → "Bana en yakın", docs/08 §3). Konum yalnızca kullanıcı dokunuşuyla istenir ve yalnızca
// `POST /api/en-yakin` gövdesinde gider; sunucu saklamaz. İstemcide de koordinat hiçbir yere yazılmaz: `sessionStorage`'a yalnızca
// sunucunun döndürdüğü `[{ slug, km }]` sonucu girer.

export type EnYakinSonuc = { slug: string; km: number }
/** izin: konum izni reddedildi / yok / zaman aşımı · hata: ağ, 4xx/5xx, bozuk yanıt */
export type EnYakinHatasi = 'izin' | 'hata'

export const SAKLAMA_SURESI_MS = 10 * 60 * 1000

/** Ana sayfada reddedilen izin bilgisi medreseler sayfasına geçene kadar yalnızca kısa süre geçerlidir. */
const HATA_OMRU_MS = 2 * 60 * 1000
const KONUM_ZAMAN_ASIMI_MS = 10_000
const SONUC_ANAHTARI = 'niyazi:en-yakin'
const HATA_ANAHTARI = 'niyazi:en-yakin-hata'

export class EnYakinHata extends Error {
  readonly kod: EnYakinHatasi
  constructor(kod: EnYakinHatasi) {
    super(`en-yakin: ${kod}`)
    this.name = 'EnYakinHata'
    this.kod = kod
  }
}

// Doğrulama elle yazılmıştır: bu dosya istemci paketine girer ve Zod tek başına ~90 KB gzip ekliyordu (Lighthouse LCP). Kurallar eski şemalarla aynıdır:
// sonuç `{ slug (boş değil), km (tam sayı ≥ 0) }` kayıtlarının listesidir ve BAŞKA alan taşıyamaz (strict: koordinat sızmaz); kayıtlar `zaman` sonlu sayıdır.
const nesneMi = (d: unknown): d is Record<string, unknown> => typeof d === 'object' && d !== null && !Array.isArray(d)
const sonluMu = (d: unknown): d is number => typeof d === 'number' && Number.isFinite(d)

function sonucListesiMi(d: unknown): d is EnYakinSonuc[] {
  return (
    Array.isArray(d) &&
    d.every(
      (o) =>
        nesneMi(o) &&
        Object.keys(o).every((k) => k === 'slug' || k === 'km') &&
        typeof o.slug === 'string' &&
        o.slug.length > 0 &&
        typeof o.km === 'number' &&
        Number.isInteger(o.km) &&
        o.km >= 0,
    )
  )
}

function saklananMi(d: unknown): d is { sonuc: EnYakinSonuc[]; zaman: number } {
  return nesneMi(d) && sonucListesiMi(d.sonuc) && sonluMu(d.zaman)
}

function hataKaydiMi(d: unknown): d is { kod: EnYakinHatasi; zaman: number } {
  return nesneMi(d) && (d.kod === 'izin' || d.kod === 'hata') && sonluMu(d.zaman)
}

// Tarayıcı depolaması kapalı/engelli olabilir (özel pencere, çerez engeli); hiçbir yol buna bağımlı değildir.
function depo(): Storage | null {
  try {
    return globalThis.sessionStorage ?? null
  } catch {
    return null
  }
}

function sil(anahtar: string): void {
  try {
    depo()?.removeItem(anahtar)
  } catch {
    // depolama yoksa yapılacak bir şey yok
  }
}

// Kayıt yoksa null; varsa ayrıştırılmış değer (bozuksa BOZUK: şemadan geçmez, çağıran temizler).
const BOZUK = Symbol('bozuk')
function ham(anahtar: string): unknown {
  let metin: string | null | undefined
  try {
    metin = depo()?.getItem(anahtar)
  } catch {
    return null
  }
  if (!metin) return null
  try {
    return JSON.parse(metin)
  } catch {
    return BOZUK
  }
}

// Tarayıcıdan tek seferlik, düşük doğruluklu konum. Her başarısızlık (red, yok, zaman aşımı) "izin" sayılır.
function konumIste(): Promise<{ lat: number; lng: number }> {
  return new Promise((coz, reddet) => {
    const cografya = typeof navigator === 'undefined' ? undefined : navigator.geolocation
    if (!cografya) {
      reddet(new EnYakinHata('izin'))
      return
    }
    cografya.getCurrentPosition(
      (konum) => {
        const { latitude, longitude } = konum.coords
        if (!Number.isFinite(latitude) || !Number.isFinite(longitude)) reddet(new EnYakinHata('izin'))
        else coz({ lat: latitude, lng: longitude })
      },
      () => reddet(new EnYakinHata('izin')),
      { enableHighAccuracy: false, timeout: KONUM_ZAMAN_ASIMI_MS },
    )
  })
}

export async function enYakinGetir(): Promise<EnYakinSonuc[]> {
  const konum = await konumIste()
  let yanit: Response
  try {
    yanit = await fetch('/api/en-yakin', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ lat: konum.lat, lng: konum.lng }),
      cache: 'no-store',
    })
  } catch {
    throw new EnYakinHata('hata')
  }
  if (!yanit.ok) throw new EnYakinHata('hata')
  let govde: unknown
  try {
    govde = await yanit.json()
  } catch {
    throw new EnYakinHata('hata')
  }
  if (!sonucListesiMi(govde)) throw new EnYakinHata('hata')
  return govde
}

/** Yalnızca `[{ slug, km }]` yazılır; koordinat bu katmana hiç gelmez. */
export function sonucuSakla(sonuc: EnYakinSonuc[], simdi: number = now().getTime()): void {
  try {
    const temiz = sonuc.map(({ slug, km }) => ({ slug, km }))
    depo()?.setItem(SONUC_ANAHTARI, JSON.stringify({ sonuc: temiz, zaman: simdi }))
  } catch {
    // depolama yok/dolu: sıralama bu sayfa görüntülemesiyle sınırlı kalır
  }
}

export function sonucuOku(simdi: number = now().getTime()): EnYakinSonuc[] | null {
  const kayit = ham(SONUC_ANAHTARI)
  if (kayit === null) return null
  const yas = saklananMi(kayit) ? simdi - kayit.zaman : Number.NaN
  if (!saklananMi(kayit) || !(yas >= 0 && yas <= SAKLAMA_SURESI_MS)) {
    sil(SONUC_ANAHTARI)
    return null
  }
  return kayit.sonuc
}

export function sonucuTemizle(): void {
  sil(SONUC_ANAHTARI)
}

/** Ana sayfadan reddedilen izin/hata bilgisini medreseler sayfasına taşır (kısa ömürlü, tek seferlik). */
export function hataSakla(kod: EnYakinHatasi, simdi: number = now().getTime()): void {
  try {
    depo()?.setItem(HATA_ANAHTARI, JSON.stringify({ kod, zaman: simdi }))
  } catch {
    // depolama yok: sayfa hatayı bilmez, kullanıcı düğmeye yeniden basabilir
  }
}

/** Okur ve siler (tek seferlik). */
export function hatayiOku(simdi: number = now().getTime()): EnYakinHatasi | null {
  const kayit = ham(HATA_ANAHTARI)
  if (kayit === null) return null
  sil(HATA_ANAHTARI)
  if (!hataKaydiMi(kayit)) return null
  const yas = simdi - kayit.zaman
  return yas >= 0 && yas <= HATA_OMRU_MS ? kayit.kod : null
}
