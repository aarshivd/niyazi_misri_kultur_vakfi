import type { ReactNode } from 'react'
import { cn } from '@/lib/cn'

// reference.css .eyebrow — koyu zeminde altın, açık zeminde gold-ink (.light .eyebrow); telefonda 12.5 px / .2em / 26 px çizgi
export function Eyebrow({
  children,
  tone = 'dark',
  className,
}: {
  children: ReactNode
  /** Zeminin tonu: `dark` koyu zemin, `light` açık zemin. */
  tone?: 'dark' | 'light'
  className?: string
}) {
  return (
    <p
      className={cn(
        'flex items-center gap-2.5 font-sans text-[12.5px] leading-[1.2] font-semibold tracking-[.2em] uppercase wrap-anywhere md:gap-3.5 md:text-eyebrow md:tracking-eyebrow',
        "before:block before:h-px before:w-[26px] before:flex-none before:bg-current before:opacity-85 before:content-[''] md:before:w-10",
        tone === 'dark' ? 'text-gold' : 'text-gold-ink',
        className,
      )}
    >
      {children}
    </p>
  )
}
