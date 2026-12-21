import type { ReactNode } from 'react'
import { cn } from '@/lib/cn'

// reference.css .status (yeşil, "Kayıtlar açık") ve .status.warm ("Veli onayıyla")
const TON = {
  ok: 'bg-ok-bg text-ok before:bg-[#2E8B57]',
  warm: 'bg-[#F3E6CF] text-[#6A4B14] before:bg-[#B98532]',
} as const

export function StatusBadge({
  tone = 'ok',
  children,
  className,
}: {
  tone?: keyof typeof TON
  children: ReactNode
  className?: string
}) {
  return (
    <span
      className={cn(
        "inline-flex h-8 items-center gap-2 self-start rounded-full px-3.5 text-sm font-semibold whitespace-nowrap before:size-2 before:rounded-full before:content-['']",
        TON[tone],
        className,
      )}
    >
      {children}
    </span>
  )
}
