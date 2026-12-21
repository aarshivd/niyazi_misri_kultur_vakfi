// `withPayload`'ın her yanıta eklediği istemci ipucu başlıklarını (`Accept-CH`, `Vary`, `Critical-CH`) yalnızca yönetim paneline taşır (`next.config.ts`).
// Saf işlevdir (Next'e bağlı değil): kural listesini alır, listeyi döner; birim testlidir.
type Baslik = { key: string; value: string }
type Kural = { source: string; headers: Baslik[]; [alan: string]: unknown }

const IPUCU = new Set(['accept-ch', 'critical-ch', 'vary'])
const GENEL = '/:path*'
// Panel yolları: `/admin` ve altı. Next kaynak deseni (path-to-regexp).
export const PANEL_KAYNAGI = '/admin/:path*'

export function panelIpucuBasliklari(kurallar: Kural[]): Kural[] {
  return kurallar.flatMap((kural) => {
    if (kural.source !== GENEL) return [kural]
    const ipucu = kural.headers.filter((b) => IPUCU.has(b.key.toLowerCase()))
    if (ipucu.length === 0) return [kural]
    const digerleri = kural.headers.filter((b) => !IPUCU.has(b.key.toLowerCase()))
    return [...(digerleri.length > 0 ? [{ ...kural, headers: digerleri }] : []), { ...kural, source: PANEL_KAYNAGI, headers: ipucu }]
  })
}
