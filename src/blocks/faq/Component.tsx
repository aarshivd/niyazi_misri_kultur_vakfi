import { SssKutusu } from '@/components/sayfa/SssKutusu'
import { Bolum, baslikKimligi } from '../Bolum'
import type { BlokProps } from '../baglam'

// Sık sorulanlar (reference.css .faq): cam kutuda `<details>` listesi ve `FAQPage` yapısal verisi. Başlık kutunun içindedir.
export function FaqBlogu({ blok, ctx, sira, ceviriNotu }: BlokProps<'faq'>) {
  if (blok.items.length === 0) return null
  const kimlik = blok.title ? baslikKimligi(sira) : undefined
  return (
    <Bolum ton="acik" dil={ctx.dil} ceviriNotu={ceviriNotu} {...(kimlik ? { baslikId: kimlik } : {})}>
      <div className="max-w-[860px]">
        <SssKutusu dil={ctx.dil} sorular={blok.items} baslik={blok.title?.text} {...(kimlik ? { baslikId: kimlik } : {})} />
      </div>
    </Bolum>
  )
}
