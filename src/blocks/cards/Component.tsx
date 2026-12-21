import { getTranslations } from 'next-intl/server'
import { HizmetKarti } from '@/components/icerik/HizmetKarti'
import { SectionHeader } from '@/components/ui/SectionHeader'
import { cn } from '@/lib/cn'
import { dilOznitelikleri } from '@/lib/yerel-gosterim'
import { Bolum, baslikKimligi } from '../Bolum'
import type { BlokProps } from '../baglam'

// Kart sayısına göre sütun (2 → yan yana, 4 → 2×2, 3/5/6 → üçlü satırlar); sınıflar sabit yazılır (Tailwind taraması).
const SUTUNLAR: Record<number, string> = {
  1: 'md:grid-cols-1',
  2: 'md:grid-cols-2',
  3: 'md:grid-cols-2 lg:grid-cols-3',
  4: 'md:grid-cols-2',
  5: 'md:grid-cols-2 lg:grid-cols-3',
  6: 'md:grid-cols-2 lg:grid-cols-3',
}

// Kartlar (Vakfımız "Neler yapıyoruz", reference.css .scard / .sgrid): görsel, başlık, metin ve isteğe bağlı iç bağlantı.
export async function CardsBlogu({ blok, ctx, sira, ceviriNotu }: BlokProps<'cards'>) {
  if (blok.items.length === 0 && !blok.title) return null
  const tEylem = await getTranslations({ locale: ctx.dil, namespace: 'actions' })
  const kimlik = blok.title ? baslikKimligi(sira) : undefined
  return (
    <Bolum ton="acik" dil={ctx.dil} ceviriNotu={ceviriNotu} {...(kimlik ? { baslikId: kimlik } : {})}>
      {blok.title && (
        <SectionHeader
          title={blok.title.text}
          titleOznitelik={dilOznitelikleri(blok.title, ctx.dil)}
          intro={blok.lead?.text}
          introOznitelik={blok.lead ? dilOznitelikleri(blok.lead, ctx.dil) : undefined}
          tone="light"
          titleId={kimlik}
        />
      )}
      {blok.items.length > 0 && (
        <div className={cn('grid grid-cols-[minmax(0,1fr)] gap-3 md:gap-6', SUTUNLAR[Math.min(blok.items.length, 6)])}>
          {blok.items.map((oge, i) => (
            <HizmetKarti
              key={i}
              hizmet={{ title: oge.title, description: oge.text, image: oge.image, href: oge.href }}
              dil={ctx.dil}
              varsayilanEtiket={tEylem('detailedInfo')}
            />
          ))}
        </div>
      )}
    </Bolum>
  )
}
