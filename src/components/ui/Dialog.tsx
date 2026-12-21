'use client'

import type { HTMLAttributes, ReactNode } from 'react'
import { cn } from '@/lib/cn'
import { useDialog } from './useDialog'

type Props = {
  acik: boolean
  onKapat: () => void
  odakGeriVer?: () => boolean
  /** Konum, ölçü ve zemin çağıranda (menü alttan, panel yandan); sıfırlama `globals.css` → `dialog`. */
  className?: string
  children: ReactNode
} & Omit<HTMLAttributes<HTMLDialogElement>, 'className' | 'children' | 'role'>

// Ortak iskelet: açıkken `role="dialog"` + `aria-modal`; başlık `aria-labelledby` (veya `aria-label`) ile çağıranda bağlanır.
// Kapalıyken `display:none` olduğundan hiçbir kutu üretmez (görsel karşılaştırma ve erişilebilirlik ağacı için).
export function Dialog({ acik, onKapat, odakGeriVer, className, children, ...kalan }: Props) {
  const { dialogProps } = useDialog({ acik, onKapat, odakGeriVer })
  return (
    <dialog {...kalan} {...dialogProps} className={cn('dialog-katman', className)}>
      {children}
    </dialog>
  )
}
