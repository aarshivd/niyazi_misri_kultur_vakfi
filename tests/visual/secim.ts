// Komut satırı ve ekran seçimi: saf işlevler (birim testli). scripts/test-gorsel.mjs bu dosyayı Node'un yerel TypeScript desteğiyle yükler.
import { EKRANLAR } from './ekranlar.ts'
import type { Ekran, Genislik } from './ekranlar.ts'

export type Secenekler = {
  /** Ekran adı önekleri (boşsa varsayılan küme). */
  oneler: string[]
  genislik?: Genislik
  kabuk: boolean
  dev: boolean
}

export function argumanlariAyristir(argv: string[]): Secenekler {
  const s: Secenekler = { oneler: [], kabuk: false, dev: false }
  for (const a of argv) {
    if (a === '--masaustu') s.genislik = 'masaustu'
    else if (a === '--telefon') s.genislik = 'telefon'
    else if (a === '--kabuk') s.kabuk = true
    else if (a === '--dev') s.dev = true
    else if (a.startsWith('--') && !a.includes('--', 2)) throw new Error(`Bilinmeyen seçenek: ${a}`)
    else s.oneler.push(a)
  }
  return s
}

export type Secim = { ekran: Ekran; genislik: Genislik }

/**
 * Seçilecek (ekran × genişlik) çiftleri.
 * - Ad verilmişse önek eşleşmesi (`Programlar` → `Programlar-Ders-Paneli--panel-tam` dahil); hiçbiri eşleşmezse hata.
 * - Ad verilmemişse: `--kabuk` ile kabuk ekranları, yoksa `hazir` olan tüm ekranlar.
 * - `--kabuk` yalnızca HTML kipli ekranları seçer (JPG kipinde DOM yok).
 * - `hazir: false` ekranlar da seçilir (tasarım görüntüsü üretilir, ekran atlanır); `--kabuk` bu bayrağa bakmaz.
 */
export function ekranSec(s: Secenekler, ekranlar: Ekran[] = EKRANLAR): Secim[] {
  let secilen: Ekran[]
  if (s.oneler.length > 0) {
    secilen = ekranlar.filter((e) => s.oneler.some((o) => e.ad.startsWith(o)))
    const eslesmeyen = s.oneler.filter((o) => !ekranlar.some((e) => e.ad.startsWith(o)))
    if (eslesmeyen.length > 0) {
      throw new Error(
        `Eşleşen ekran yok: ${eslesmeyen.join(', ')}. Ekranlar: ${ekranlar.map((e) => e.ad).join(', ')}`,
      )
    }
  } else if (s.kabuk) {
    secilen = ekranlar.filter((e) => e.kabukVarsayilan)
  } else {
    secilen = ekranlar.filter((e) => e.hazir)
  }
  // Kabuk karşılaştırması DOM ister: yalnızca görüntüsü olan (JPG) ekranlar dışarıda kalır.
  if (s.kabuk) secilen = secilen.filter((e) => e.kip === 'html')
  const cikti: Secim[] = []
  for (const ekran of secilen) {
    for (const g of ['masaustu', 'telefon'] as const) {
      if (s.genislik && s.genislik !== g) continue
      if (ekran.genislikler[g]) cikti.push({ ekran, genislik: g })
    }
  }
  return cikti
}

/** Seçimde çalışan uygulama gerektiren bir çift var mı? (`hazir: false` ve `--kabuk` yoksa gerekmez.) */
export function uygulamaGerekliMi(secim: Secim[], kabuk: boolean): boolean {
  return secim.some((c) => c.ekran.hazir || kabuk)
}

/** Dosya ve klasör adları için güvenli ad. */
export function guvenliAd(ad: string): string {
  return ad.replace(/[^A-Za-z0-9._-]/g, '_')
}
