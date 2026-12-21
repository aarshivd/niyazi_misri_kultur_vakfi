// Duyuru okuma süresi (docs/04-sayfalar/06-duyurular.md): metnin kelime sayısı / 200, yukarı yuvarlanır, en az 1 dakika.
import type { ZenginMetin, ZenginSatiriciDugum } from './zengin-metin'

const DAKIKADA_KELIME = 200

function satiriciMetni(dugumler: readonly ZenginSatiriciDugum[]): string {
  return dugumler
    .map((d) => (d.tur === 'satirSonu' ? ' ' : d.tur === 'baglanti' ? satiriciMetni(d.cocuklar) : d.metin))
    .join('')
}

/** Dönüştürülmüş zengin metindeki kelime sayısı (boşlukla ayrılan parçalar). */
export function kelimeSayisi(metin: ZenginMetin | null | undefined): number {
  if (!metin) return 0
  const parcalar = metin.map((b) =>
    b.tur === 'liste' ? b.ogeler.map((o) => satiriciMetni(o)).join(' ') : satiriciMetni(b.cocuklar),
  )
  return parcalar
    .join(' ')
    .split(/\s+/)
    .filter((k) => k !== '').length
}

/** Dakika cinsinden okuma süresi; metin boş olsa da en az 1. */
export function okumaSuresi(metin: ZenginMetin | null | undefined): number {
  return Math.max(1, Math.ceil(kelimeSayisi(metin) / DAKIKADA_KELIME))
}
