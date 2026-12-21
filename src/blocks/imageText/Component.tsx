import { RichText } from '@/components/icerik/RichText'
import { Photo } from '@/components/ui/Photo'
import { cn } from '@/lib/cn'
import { dilOznitelikleri } from '@/lib/yerel-gosterim'
import { Bolum, baslikKimligi } from '../Bolum'
import type { BlokProps } from '../baglam'

// Görsel ve metin (Vakfımız tarihçe düzeni, reference.css .two): ≥1101 px iki sütun, telefonda metin üstte görsel altta.
// `imageSide = start` görseli satır başına alır (DOM sırası metin önce kalır; yalnızca geniş ekranda sıra değişir, RTL'de kendiliğinden aynalanır).
export function ImageTextBlogu({ blok, ctx, sira, ceviriNotu }: BlokProps<'imageText'>) {
  const metinVar = blok.content !== null && blok.content.text.length > 0
  if (!blok.title && !metinVar && !blok.image) return null
  const kimlik = blok.title ? baslikKimligi(sira) : undefined
  return (
    <Bolum ton="acik" dil={ctx.dil} ceviriNotu={ceviriNotu} {...(kimlik ? { baslikId: kimlik } : {})}>
      <div
        className={cn(
          'grid grid-cols-[minmax(0,1fr)] items-start gap-9 md:gap-[72px]',
          blok.image && 'lg:grid-cols-[minmax(0,1.1fr)_minmax(0,.9fr)]',
        )}
      >
        <div className="min-w-0">
          {blok.title && (
            <h2
              id={kimlik}
              {...dilOznitelikleri(blok.title, ctx.dil)}
              className="font-serif text-[34px] leading-[1.1] font-semibold tracking-[-.006em] text-balance wrap-anywhere md:text-h2"
            >
              {blok.title.text}
            </h2>
          )}
          {metinVar && (
            <div className={blok.title ? 'mt-6' : undefined}>
              <RichText metin={blok.content} dil={ctx.dil} baslikKaydir={blok.title ? 1 : 0} className="[&>:first-child]:mt-0" />
            </div>
          )}
        </div>
        {blok.image && (
          <Photo
            src={blok.image.url}
            alt={blok.image.alt}
            focalX={blok.image.focalX} blur={blok.image.blurDataURL}
            focalY={blok.image.focalY}
            sizes="(min-width: 1241px) 560px, (min-width: 701px) 90vw, 100vw"
            className={cn(
              'h-[220px] rounded-[18px] shadow-[0_30px_60px_rgba(38,58,76,.18)] md:h-[420px] md:rounded-3xl',
              blok.imageSide === 'start' && 'lg:order-first',
            )}
          />
        )}
      </div>
    </Bolum>
  )
}
