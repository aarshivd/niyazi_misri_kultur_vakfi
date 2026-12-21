import { AdimListesi } from '@/components/sayfa/AdimListesi'
import { SectionHeader } from '@/components/ui/SectionHeader'
import { dilOznitelikleri } from '@/lib/yerel-gosterim'
import { Bolum, baslikKimligi } from '../Bolum'
import type { BlokProps } from '../baglam'

// Adımlar (Kayıt ve İletişim "Üç adımda kayıt", reference.css .ksteps): numaralı kartlar.
export function StepsBlogu({ blok, ctx, sira, ceviriNotu }: BlokProps<'steps'>) {
  if (blok.items.length === 0) return null
  const kimlik = blok.title ? baslikKimligi(sira) : undefined
  return (
    <Bolum ton="acik" dil={ctx.dil} ceviriNotu={ceviriNotu} {...(kimlik ? { baslikId: kimlik } : {})}>
      {blok.title && (
        <SectionHeader title={blok.title.text} titleOznitelik={dilOznitelikleri(blok.title, ctx.dil)} tone="light" titleId={kimlik} />
      )}
      <AdimListesi
        adimlar={blok.items.map((oge) => ({
          baslik: oge.title.text,
          metin: oge.text?.text,
          baslikOznitelik: dilOznitelikleri(oge.title, ctx.dil),
          ...(oge.text ? { metinOznitelik: dilOznitelikleri(oge.text, ctx.dil) } : {}),
        }))}
      />
    </Bolum>
  )
}
