import type { ElementType, HTMLAttributes, ReactNode } from 'react'
import { cn } from '@/lib/cn'

type YuzeyProps = Omit<HTMLAttributes<HTMLElement>, 'children'> & {
  as?: ElementType
  children?: ReactNode
}

// theme.css @utility glass / glass-dark (reference.css .gl / .gd)
export function Glass({ as: Etiket = 'div', className, ...kalan }: YuzeyProps) {
  return <Etiket className={cn('glass', className)} {...kalan} />
}

export function GlassDark({ as: Etiket = 'div', className, ...kalan }: YuzeyProps) {
  return <Etiket className={cn('glass-dark', className)} {...kalan} />
}
