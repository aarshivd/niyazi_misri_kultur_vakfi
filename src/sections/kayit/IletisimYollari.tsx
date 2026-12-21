import { getTranslations } from 'next-intl/server'
import { Icon } from '@/components/ui/Icon'
import type { IconAdi } from '@/components/ui/icon-adlari'
import type { Dil } from '@/lib/diller'
import type { PublicAyarlar } from '@/lib/public-dto'
import { numaraGirildiMi, telBaglantisi, telefonGoster } from '@/lib/telefon'
import { whatsappBaglantisi } from '@/lib/whatsapp'

// Dört iletişim yolu (reference.css .cways, .cway): telefon, WhatsApp, e-posta, konum. Kayıt ve İletişim "Genel iletişim" bölümü ile
// Sayfalar `contactBox` bloğu aynı kutuları kullanır. Boş alan çizilmez; konum yalnızca ilçe ve mahalle + `/api/harita/<kısa-ad>`.
const EPOSTA = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

type Yol = {
  anahtar: string
  simge: IconAdi
  baslik: string
  deger: string
  eylem: string
  href: string | null
  yeniSekme?: boolean
  /** Değer sol-sağ yazılır (numara, e-posta): Arapça sayfada aynalanmaz. */
  ltr?: boolean
  /** Bağlantı yokken de eylem satırı çizilir (yer tutucu numara: tasarımdaki görünüm; gerçek numara girilince bağlantı olur). */
  eylemHerZaman?: boolean
}

function YolKutusu({ yol }: { yol: Yol }) {
  const icerik = (
    <>
      <span className="grid size-[52px] place-items-center rounded-2xl bg-gold text-[#1B160D]">
        <Icon name={yol.simge} className="size-6" />
      </span>
      <b className="mt-1.5 font-serif text-[18px] leading-[1.2] font-semibold md:text-[21px]">{yol.baslik}</b>
      <span className="text-[14px] text-white/74 wrap-anywhere md:text-[15.5px]">
        {yol.ltr ? <bdi dir="ltr">{yol.deger}</bdi> : yol.deger}
      </span>
      {(yol.href || yol.eylemHerZaman) && (
        <span className="mt-auto inline-flex items-center gap-2 pt-1.5 text-[15px] font-semibold text-gold">
          {yol.eylem}
          <Icon name="arrow" className="size-[17px]" />
        </span>
      )}
    </>
  )
  const sinif = 'glass-dark flex min-w-0 flex-col gap-2.5 p-[18px_16px] text-white md:p-[26px_24px_22px]'
  return yol.href ? (
    <a href={yol.href} className={sinif} {...(yol.yeniSekme ? { target: '_blank', rel: 'nofollow noopener' } : {})}>
      {icerik}
    </a>
  ) : (
    <div className={sinif}>{icerik}</div>
  )
}

/** "Battalgazi · Yeni Mah." (ilçe + mahalle); açık adres ve koordinat hiçbir yerde yoktur. */
export function konumMetni(merkez: PublicAyarlar['headquarters'], mahalleEtiketi: (ad: string) => string): string {
  if (!merkez) return ''
  return [merkez.districtName, merkez.neighborhood ? mahalleEtiketi(merkez.neighborhood) : ''].filter((p) => p !== '').join(' · ')
}

/** Gösterilecek en az bir iletişim yolu var mı? (Sayfalar `contactBox` bloğu başlıksız ve yolsuz ise hiç çizilmez.) */
export function iletisimYoluVarMi(ayarlar: PublicAyarlar): boolean {
  const { phone, whatsapp, email } = ayarlar.contact
  const merkez = ayarlar.headquarters
  return numaraGirildiMi(phone) || numaraGirildiMi(whatsapp) || email.trim() !== '' || Boolean(merkez?.districtName || merkez?.neighborhood)
}

export async function IletisimYollari({ dil, ayarlar }: { dil: Dil; ayarlar: PublicAyarlar }) {
  const [t, tWa, tMed] = await Promise.all([
    getTranslations({ locale: dil, namespace: 'registration' }),
    getTranslations({ locale: dil, namespace: 'whatsapp' }),
    getTranslations({ locale: dil, namespace: 'madrasas' }),
  ])
  const { phone, whatsapp, email } = ayarlar.contact
  const merkez = ayarlar.headquarters
  const haritaHref = merkez?.hasLocation ? `/api/harita/${encodeURIComponent(merkez.slug)}` : null
  const konum = konumMetni(merkez, (name) => tMed('neighborhood', { name }))

  const yollar: Yol[] = []
  if (numaraGirildiMi(phone)) {
    yollar.push({
      anahtar: 'phone',
      simge: 'phone',
      baslik: t('wayPhone'),
      deger: telefonGoster(phone) ?? phone.trim(),
      eylem: t('wayPhoneAction'),
      href: telBaglantisi(phone),
      ltr: true,
      eylemHerZaman: true,
    })
  }
  if (numaraGirildiMi(whatsapp)) {
    yollar.push({
      anahtar: 'whatsapp',
      simge: 'wa',
      baslik: t('wayWhatsapp'),
      deger: telefonGoster(whatsapp) ?? whatsapp.trim(),
      eylem: t('wayWhatsappAction'),
      href: whatsappBaglantisi(whatsapp, tWa('general')),
      yeniSekme: true,
      ltr: true,
      eylemHerZaman: true,
    })
  }
  if (email.trim() !== '') {
    yollar.push({
      anahtar: 'email',
      simge: 'mail',
      baslik: t('wayEmail'),
      deger: email.trim(),
      eylem: t('wayEmailAction'),
      href: EPOSTA.test(email.trim()) ? `mailto:${email.trim()}` : null,
      ltr: true,
    })
  }
  if (konum !== '') {
    yollar.push({
      anahtar: 'location',
      simge: 'map',
      baslik: t('wayLocation'),
      deger: konum,
      eylem: t('wayLocationAction'),
      href: haritaHref,
      yeniSekme: true,
    })
  }
  if (yollar.length === 0) return null

  return (
    <div className="grid grid-cols-2 gap-3 md:gap-5 xl:grid-cols-4">
      {yollar.map((y) => (
        <YolKutusu key={y.anahtar} yol={y} />
      ))}
    </div>
  )
}
