// Seçili namaz vakti yeri ve yerlerin vakitleri için tarayıcı deposu (üst şerit, telefon çipi ve ana sayfa kartı aynı depoyu paylaşır).
// Seçim `localStorage`'da hatırlanır (erişilemezse yalnızca bellekte kalır). Sunucu çıktısı ve ilk istemci çizimi her zaman `merkez`'dir
// (hidrasyon uyuşmazlığı olmasın); kayıtlı yer bağlandıktan sonra gelir.
import { ONTANIMLI_YER, vakitYeriMi, type VakitYeri } from '@/lib/ilceler'
import type { PublicVakitGunu } from '@/lib/public-dto'
import { vakitYanitiniCevir } from '@/lib/vakit-yaniti'

export const VAKIT_YERI_ANAHTARI = 'vakit-yeri'

export type YerKaydi = { durum: 'yukleniyor' | 'hazir' | 'hata'; gunler: readonly PublicVakitGunu[] }
export type VakitDeposu = { yer: VakitYeri; yerler: ReadonlyMap<VakitYeri, YerKaydi> }

export const SUNUCU_DEPOSU: VakitDeposu = { yer: ONTANIMLI_YER, yerler: new Map() }

let depo: VakitDeposu = SUNUCU_DEPOSU
let baslatildi = false
const dinleyiciler = new Set<() => void>()
const suren = new Map<VakitYeri, Promise<void>>()

function degistir(yeni: VakitDeposu): void {
  depo = yeni
  for (const dinleyici of dinleyiciler) dinleyici()
}

export function depoAbone(dinleyici: () => void): () => void {
  dinleyiciler.add(dinleyici)
  return () => dinleyiciler.delete(dinleyici)
}

export function depoAnlik(): VakitDeposu {
  return depo
}

function kayitliYer(): VakitYeri {
  try {
    const deger = window.localStorage.getItem(VAKIT_YERI_ANAHTARI)
    return vakitYeriMi(deger) ? deger : ONTANIMLI_YER
  } catch {
    return ONTANIMLI_YER
  }
}

/** Bağlanınca bir kez: kayıtlı yeri alır ve başka sekmedeki seçimi izler. */
export function depoyuBaslat(): void {
  if (baslatildi) return
  baslatildi = true
  const kayitli = kayitliYer()
  if (kayitli !== depo.yer) degistir({ ...depo, yer: kayitli })
  window.addEventListener('storage', (olay) => {
    if (olay.key !== VAKIT_YERI_ANAHTARI) return
    const yer = kayitliYer()
    if (yer !== depo.yer) degistir({ ...depo, yer })
  })
}

export function yerSec(yer: string): void {
  if (!vakitYeriMi(yer) || yer === depo.yer) return
  try {
    window.localStorage.setItem(VAKIT_YERI_ANAHTARI, yer)
  } catch {
    // Özel pencere veya engellenmiş depo: seçim yalnızca bu sayfa için geçerli kalır.
  }
  degistir({ ...depo, yer })
}

function kaydet(yer: VakitYeri, kayit: YerKaydi): void {
  degistir({ ...depo, yerler: new Map(depo.yerler).set(yer, kayit) })
}

/** Yerin bugün ve yarın vakitlerini `/api/vakitler`'den getirir; aynı yer için süren istek varsa yenisi atılmaz. */
export function yerYukle(yer: VakitYeri): void {
  if (suren.has(yer)) return
  kaydet(yer, { durum: 'yukleniyor', gunler: depo.yerler.get(yer)?.gunler ?? [] })
  const is = (async () => {
    try {
      const yanit = await fetch(`/api/vakitler?yer=${encodeURIComponent(yer)}`)
      if (!yanit.ok) throw new Error(`vakitler ${yanit.status}`)
      const gunler = vakitYanitiniCevir(await yanit.json(), yer)
      if (!gunler) throw new Error('vakitler yanıtı geçersiz')
      kaydet(yer, { durum: 'hazir', gunler })
    } catch {
      kaydet(yer, { durum: 'hata', gunler: depo.yerler.get(yer)?.gunler ?? [] })
    }
  })().finally(() => suren.delete(yer))
  suren.set(yer, is)
}

/** Yalnızca testler içindir. */
export function depoyuSifirla(): void {
  depo = SUNUCU_DEPOSU
  suren.clear()
}
