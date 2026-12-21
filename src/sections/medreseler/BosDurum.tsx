'use client'

// Medreseler · boş durum (design/kaynak/pages/medreseler.html `.gd.mempty`): arama sonuçsuz ya da seçili ilçede medrese yok.
// İlçe boşsa "<İlçe> için ders programı hazırlanıyor…" + genel hattan WhatsApp bağlantısı (hazır `whatsapp.district` mesajı); numara yoksa bağlantı çizilmez.
import { useTranslations } from 'next-intl'
import { GlassDark } from '@/components/ui/Glass'
import { Icon } from '@/components/ui/Icon'
import { whatsappBaglantisi } from '@/lib/whatsapp'

type Props = { tur: 'arama' } | { tur: 'ilce'; ilceAdi: string; genelWa: string | null }

export function BosDurum(props: Props) {
  const t = useTranslations()
  const baglanti = props.tur === 'ilce' ? whatsappBaglantisi(props.genelWa, t('whatsapp.district', { district: props.ilceAdi })) : null
  return (
    // .mempty: 28 px iç boşluk, soluk beyaz yazı
    <GlassDark className="p-7 text-white/80">
      <p className="wrap-anywhere">
        {props.tur === 'ilce' ? t('madrasas.emptyDistrict', { district: props.ilceAdi }) : t('madrasas.emptySearch')}
      </p>
      {baglanti && (
        <a
          href={baglanti}
          target="_blank"
          rel="noopener noreferrer"
          className="mt-3.5 inline-flex min-h-11 items-center gap-2 font-semibold text-white underline-offset-4 hover:underline"
        >
          {t('madrasas.emptyDistrictAction')}
          <Icon name="arrow" className="size-[18px]" />
        </a>
      )}
    </GlassDark>
  )
}
