import type { ReactNode } from 'react'
import { cn } from '@/lib/cn'

// reference.css .tag — telefonda satıra sığmazsa alt satıra iner (white-space:normal)
export function Tag({ children, className }: { children: ReactNode; className?: string }) {
  return (
    <span
      className={cn(
        'inline-flex min-h-7 items-center rounded-full bg-white/8 px-3 py-1 text-[13px] font-semibold text-white wrap-anywhere md:h-7 md:py-0 md:whitespace-nowrap',
        className,
      )}
    >
      {children}
    </span>
  )
}
