import type { ReactNode } from 'react'
import { Icon } from '@/components/ui/Icon'
import type { IconAdi } from '@/components/ui/icon-adlari'
import { cn } from '@/lib/cn'
import type { Dil } from '@/lib/dil-kodlari'
import type { Yerel } from '@/lib/yerel'
import { kaynakBol } from '@/sections/home/vakit-karti'

// Söz kartı parçaları (reference.css .gd, .vorn, .ahv): ana sayfa "Ayet · Hadis · Vecize" kartları ile Sayfalar `quote` bloğu ortak kullanır.

// Yerel metin başka dilden (Türkçe yedek) geldiyse işaretlenir; Arapça sayfada ayrıca soldan sağa yazılır.
function dilOzellikleri(metinDili: Dil, sayfaDili: Dil) {
  if (metinDili === sayfaDili) return {}
  return { lang: metinDili, ...(sayfaDili === 'ar' ? { dir: 'ltr' as const } : {}) }
}

// reference.css .gd (.ahv figure): cam kart; telefonda yatay kaydırmada kartın %88'i (`yatay`).
export const SOZ_KARTI = 'glass-dark relative flex flex-col overflow-hidden'
export const SOZ_KARTI_YATAY = 'max-md:flex-[0_0_88%] max-md:snap-start'

// reference.css .vorn: 8 köşeli yıldız süsü (ayet kartında sol üst, vecize kartında sağ alt).
export function Suslu({ ayet }: { ayet?: boolean }) {
  return (
    <svg
      viewBox="0 0 64 64"
      aria-hidden="true"
      className={cn(
        'pointer-events-none absolute size-[280px] text-gold opacity-[.07]',
        ayet ? '-start-[70px] -top-[90px]' : '-end-[60px] -bottom-20',
      )}
    >
      <g fill="none" stroke="currentColor" strokeWidth=".7">
        <path d="M32 3 40.49 11.49H52.51V23.51L61 32 52.51 40.49V52.51H40.49L32 61 23.51 52.51H11.49V40.49L3 32 11.49 23.51V11.49H23.51Z" />
        {ayet && <path d="M32 11 38 26 53 32 38 38 32 53 26 38 11 32 26 26Z" />}
        <circle cx="32" cy="32" r="6" />
      </g>
    </svg>
  )
}

export function Etiket({ simge, children }: { simge: IconAdi; children: ReactNode }) {
  return (
    <p className="relative inline-flex items-center gap-2.5 font-sans text-[12.5px] leading-[1.2] font-bold tracking-[.2em] text-gold">
      <Icon name={simge} className="size-4 [stroke-width:1.4]" />
      {children}
    </p>
  )
}

export function Kaynak({ kaynak, dil, ayirac, sinif }: { kaynak: Yerel<string> | null; dil: Dil; ayirac: ',' | '·'; sinif?: string }) {
  if (!kaynak || kaynak.text.trim() === '') return null
  const { baslik, kalan } = kaynakBol(kaynak.text, ayirac)
  return (
    <figcaption {...dilOzellikleri(kaynak.lang, dil)} className={cn('relative text-[14.5px] text-white/72 wrap-anywhere', sinif)}>
      <b className="font-semibold text-gold">{baslik}</b>
      {kalan}
    </figcaption>
  )
}

// Meal / vecize metni: italik serif (Arapçada italik yok).
export function Meal({ metin, dil, sinif }: { metin: Yerel<string>; dil: Dil; sinif: string }) {
  return (
    <blockquote className="relative">
      <p {...dilOzellikleri(metin.lang, dil)} className={cn('font-serif font-medium text-white italic text-pretty wrap-anywhere rtl:not-italic', sinif)}>
        {metin.text}
      </p>
    </blockquote>
  )
}
