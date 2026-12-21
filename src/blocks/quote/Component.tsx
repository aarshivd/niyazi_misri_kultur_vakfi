import { Kaynak, Meal, SOZ_KARTI, Suslu } from '@/components/icerik/SozParcalari'
import { Icon } from '@/components/ui/Icon'
import { cn } from '@/lib/cn'
import { Bolum } from '../Bolum'
import type { BlokProps } from '../baglam'

// Söz kartı (reference.css .vz / .gd): koyu bölümde tek cam kart — ayet kartının düzeni (ortalı, yıldız süsü, ayraç, kaynak). Etiket yoktur:
// "Kur'an-ı Kerim'den", "Risale-i Nur'dan" gibi bir kaynak adını kod yazmaz, kaynağı editör yazar (Risale-i Nur metni yayımlanmaz, docs/05).
export function QuoteBlogu({ blok, ctx, ceviriNotu }: BlokProps<'quote'>) {
  if (!blok.text) return null
  return (
    <Bolum
      ton="koyu"
      dil={ctx.dil}
      ceviriNotu={ceviriNotu}
      // reference.css .vz: iki altın ışıma + night
      className="[background-image:radial-gradient(50%_70%_at_10%_15%,color-mix(in_srgb,var(--color-gold)_9%,transparent),transparent_62%),radial-gradient(40%_60%_at_92%_92%,color-mix(in_srgb,var(--color-gold)_6%,transparent),transparent_60%)]"
    >
      <figure className={cn(SOZ_KARTI, 'mx-auto max-w-[860px] items-center px-5 pt-6 pb-5 text-center md:px-12 md:pt-[34px] md:pb-[30px]')}>
        <Suslu ayet />
        <Meal metin={blok.text} dil={ctx.dil} sinif="text-[23px] leading-[1.3] md:text-[30px]" />
        {blok.source && (
          <>
            <div aria-hidden="true" className="relative mt-3.5 flex items-center gap-3 text-gold/70">
              <i className="h-px w-[52px] bg-current" />
              <Icon name="star" className="size-3.5" />
              <i className="h-px w-[52px] bg-current" />
            </div>
            <Kaynak kaynak={blok.source} dil={ctx.dil} ayirac="·" sinif="mt-4" />
          </>
        )}
      </figure>
    </Bolum>
  )
}
