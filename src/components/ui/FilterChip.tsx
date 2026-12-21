'use client'

import type { ButtonHTMLAttributes } from 'react'
import { cn } from '@/lib/cn'

type ChipProps = Omit<ButtonHTMLAttributes<HTMLButtonElement>, 'aria-pressed'> & {
  /** Etkin (seçili) mi? `aria-pressed` ile duyurulur. */
  on?: boolean
  /** `koyu`: koyu zeminde (öntanımlı); `acik`: açık zeminde kategori çubuğu (reference.css `.dbar .chip`: 44 px, telefonda 40 px). */
  zemin?: 'koyu' | 'acik'
}

// `cn` çakışan sınıfları ayıklamaz: boyut ve renk kümeleri birbirini dışlar (aynı özellik iki kez yazılmaz).
const BOYUT = {
  koyu: 'h-10 px-4 text-[14.5px] md:h-12 md:px-[22px] md:text-base',
  // reference.css .dbar .chip: 44 px (telefonda 40 px, 14 px yazı)
  acik: 'h-10 px-4 text-sm md:h-11 md:px-[22px] md:text-base',
} as const

const RENK = {
  koyu: {
    etkin: 'border-gold bg-gold font-semibold text-on-gold',
    pasif: 'border-white/20 bg-white/5 font-medium text-white/90 backdrop-blur-[8px] hover:bg-white/12',
  },
  acik: {
    etkin: 'border-ink bg-ink font-semibold text-white',
    pasif: 'border-[rgba(16,25,23,.16)] bg-white/70 font-medium text-ink hover:bg-white',
  },
} as const

// reference.css .chip / .chip.on — dönem ve tür filtreleri; telefonda 40 px
export function FilterChip({ on = false, zemin = 'koyu', className, children, ...kalan }: ChipProps) {
  return (
    <button
      type="button"
      aria-pressed={on}
      className={cn(
        'flex-none rounded-full border whitespace-nowrap transition-colors duration-200 motion-reduce:transition-none',
        BOYUT[zemin],
        RENK[zemin][on ? 'etkin' : 'pasif'],
        className,
      )}
      {...kalan}
    >
      {children}
    </button>
  )
}

// reference.css .dchip / .dchip.on — ilçe çipi; telefonda 38 px, yatay kaydırılan satırda durur
export function DistrictChip({ on = false, className, children, ...kalan }: ChipProps) {
  return (
    <button
      type="button"
      aria-pressed={on}
      className={cn(
        'h-[38px] flex-none rounded-full border px-[15px] text-sm whitespace-nowrap transition-colors duration-200 motion-reduce:transition-none md:h-[34px] md:px-[13px]',
        on
          ? 'border-gold bg-gold font-semibold text-on-gold'
          : 'border-white/18 bg-white/4 font-medium text-white/90 hover:bg-white/10',
        className,
      )}
      {...kalan}
    >
      {children}
    </button>
  )
}
