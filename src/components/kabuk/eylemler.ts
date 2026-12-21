import type { IconAdi } from '@/components/ui/icon-adlari'
import type { PublicAyarlar } from '@/lib/public-dto'
import { telBaglantisi } from '@/lib/telefon'
import { whatsappBaglantisi } from '@/lib/whatsapp'

// Hızlı eylemler (telefon menüsü ve alt bilgi): Ara · WhatsApp · Haritada aç. Boş alanın eylemi hiç çizilmez; numara geçerli değilse
// (ör. henüz doldurulmamış yer tutucu) eylem bağlantısız çizilir (docs/04-sayfalar/00 → "Yer tutucu ve boş içerik").
export type Eylem = {
  anahtar: 'call' | 'whatsapp' | 'map'
  href: string | null
  simge: IconAdi
  etiket: string
  /** Dış adres: yeni sekme, `rel="nofollow noopener"`. */
  yeniSekme: boolean
}

type Etiketler = { call: string; whatsapp: string; map: string; genelMesaj: string }

export function hizliEylemler(ayarlar: Pick<PublicAyarlar, 'contact' | 'headquarters'>, e: Etiketler): Eylem[] {
  const sonuc: Eylem[] = []
  const { phone, whatsapp } = ayarlar.contact
  if (phone.trim() !== '') sonuc.push({ anahtar: 'call', href: telBaglantisi(phone), simge: 'phone', etiket: e.call, yeniSekme: false })
  if (whatsapp.trim() !== '') {
    sonuc.push({ anahtar: 'whatsapp', href: whatsappBaglantisi(whatsapp, e.genelMesaj), simge: 'wa', etiket: e.whatsapp, yeniSekme: true })
  }
  const merkez = ayarlar.headquarters
  // Koordinat sayfaya girmez; yalnızca sunucudaki yönlendirme adresi (docs/02 → "Konum gizliliği").
  if (merkez?.hasLocation) sonuc.push({ anahtar: 'map', href: `/api/harita/${merkez.slug}`, simge: 'map', etiket: e.map, yeniSekme: true })
  return sonuc
}
