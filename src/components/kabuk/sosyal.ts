import type { IconAdi } from '@/components/ui/icon-adlari'
import type { PublicAyarlar } from '@/lib/public-dto'

export type SosyalOge = { anahtar: string; simge: IconAdi; href: string; ad: string }

const SIRA: ReadonlyArray<{ alan: keyof PublicAyarlar['social']; simge: IconAdi }> = [
  { alan: 'youtube', simge: 'yt' },
  { alan: 'instagram', simge: 'ig' },
  { alan: 'x', simge: 'x' },
  { alan: 'facebook', simge: 'fb' },
]

// Alt bilgideki sosyal bağlantılar: Site ayarlarında boş olan çizilmez; WhatsApp kanalı (doluysa) sona eklenir. Adlar arayüz metninden.
export function sosyalOgeleri(
  social: PublicAyarlar['social'],
  whatsappKanali: string,
  adlar: Record<keyof PublicAyarlar['social'], string> & { whatsappKanali: string },
): SosyalOge[] {
  const ogeler: SosyalOge[] = SIRA.flatMap((s) => (social[s.alan] ? [{ anahtar: s.alan, simge: s.simge, href: social[s.alan], ad: adlar[s.alan] }] : []))
  if (whatsappKanali !== '') ogeler.push({ anahtar: 'whatsapp', simge: 'wa', href: whatsappKanali, ad: adlar.whatsappKanali })
  return ogeler
}
