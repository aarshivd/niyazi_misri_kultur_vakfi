import { getTranslations } from 'next-intl/server'
import { TakvimBandi } from '@/components/sayfa/TakvimBandi'
import { Button } from '@/components/ui/Button'
import type { IconAdi } from '@/components/ui/icon-adlari'
import { numaraGirildiMi, telBaglantisi } from '@/lib/telefon'
import { whatsappBaglantisi } from '@/lib/whatsapp'
import { dilOznitelikleri } from '@/lib/yerel-gosterim'
import { Bolum, baslikKimligi } from '../Bolum'
import type { BlokProps } from '../baglam'

// Çağrı bandı (reference.css .band): açık bölümün içinde görsel + örtü + simge + başlık, metin ve tek düğme. Düğme WhatsApp (genel hat), telefon
// (genel hat) ya da sitedeki bir sayfaya gider; "Bağlantıyı kopyala" bu bantta yoktur (takvim bandına özgü). Numara alanı boşsa düğme çizilmez;
// yer tutucu numara bağlantısız ama görünür (docs/04/00 → "Bağlantı biçimleri").
export async function CallToActionBlogu({ blok, ctx, sira, ceviriNotu }: BlokProps<'callToAction'>) {
  if (!blok.title) return null
  const tWa = await getTranslations({ locale: ctx.dil, namespace: 'whatsapp' })
  const { phone, whatsapp } = ctx.ayarlar.contact

  let simge: IconAdi = 'arrow'
  let cizilsin = false
  let href: string | null = null
  let dis = false
  if (blok.action === 'whatsapp') {
    simge = 'wa'
    cizilsin = numaraGirildiMi(whatsapp)
    href = whatsappBaglantisi(whatsapp, tWa('general'))
    dis = true
  } else if (blok.action === 'phone') {
    simge = 'phone'
    cizilsin = numaraGirildiMi(phone)
    href = telBaglantisi(phone)
  } else {
    cizilsin = blok.href !== null
    href = blok.href
  }

  const etiket = blok.buttonLabel
  const sinif = 'max-md:h-[52px] max-md:w-full'
  return (
    <Bolum ton="acik" dil={ctx.dil} ceviriNotu={ceviriNotu} baslikId={baslikKimligi(sira)}>
      <TakvimBandi
        baslik={blok.title.text}
        baslikOznitelik={dilOznitelikleri(blok.title, ctx.dil)}
        baslikEtiketi="h2"
        baslikId={baslikKimligi(sira)}
        metin={blok.text?.text}
        {...(blok.text ? { metinOznitelik: dilOznitelikleri(blok.text, ctx.dil) } : {})}
        gorsel={ctx.gorunum.pageImages.bandImage}
        simge={simge}
        kopyala={false}
        ustBosluk={false}
      >
        {cizilsin && etiket && (
          <Button
            {...(href
              ? { href, ...(dis ? { target: '_blank', rel: 'noopener noreferrer' } : {}) }
              : { type: 'button' as const, 'aria-disabled': true, tabIndex: -1 })}
            {...(blok.action === 'link' ? { iconEnd: 'arrow' as const } : { icon: simge })}
            className={sinif}
          >
            <span {...dilOznitelikleri(etiket, ctx.dil)}>{etiket.text}</span>
          </Button>
        )}
      </TakvimBandi>
    </Bolum>
  )
}
