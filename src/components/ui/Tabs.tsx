'use client'

import { useId, type ReactNode } from 'react'
import { cn } from '@/lib/cn'
import { okTusuIleGez, useSecim } from './secim'
import type { SecimSecenegi } from './Segmented'

type Props<T extends string> = {
  sekmeler: readonly SecimSecenegi<T>[]
  value?: T
  defaultValue?: T
  onChange?: (yeni: T) => void
  /** Sekme listesinin erişilebilir adı (zorunlu). */
  ariaLabel: string
  /** Etkin sekmenin içeriği; `role="tabpanel"` kabına konur. */
  children: (aktif: T) => ReactNode
  className?: string
}

// reference.css .tabs — kayıt kartı sekmeleri (Kur'an-ı Kerim · Üniversite · Lise); açık zeminde
export function Tabs<T extends string>({
  sekmeler,
  value,
  defaultValue,
  onChange,
  ariaLabel,
  children,
  className,
}: Props<T>) {
  const kimlik = useId()
  const ilk = defaultValue ?? sekmeler[0]?.value
  const [aktif, sec] = useSecim<T>(value, ilk as T, onChange)

  return (
    <div className={cn('flex flex-col', className)}>
      <div
        role="tablist"
        aria-label={ariaLabel}
        className="mb-[22px] flex gap-1 self-stretch rounded-full bg-[rgba(16,25,23,.06)] p-[5px] md:inline-flex md:self-start"
      >
        {sekmeler.map((s, i) => {
          const on = s.value === aktif
          return (
            <button
              key={s.value}
              type="button"
              role="tab"
              id={`${kimlik}-sekme-${s.value}`}
              aria-selected={on}
              aria-controls={`${kimlik}-panel`}
              tabIndex={on ? 0 : -1}
              onClick={() => sec(s.value)}
              onKeyDown={(e) => okTusuIleGez(e, sekmeler.length, i, (h) => sec(sekmeler[h]!.value))}
              className={cn(
                'h-[38px] min-w-0 flex-1 overflow-hidden rounded-full px-1.5 text-sm font-semibold text-ellipsis whitespace-nowrap transition-colors duration-200 motion-reduce:transition-none md:flex-none md:px-4 md:text-[14.5px]',
                on
                  ? 'bg-white text-ink shadow-[0_2px_10px_rgba(16,25,23,.12)]'
                  : 'text-ink-2 hover:text-ink',
              )}
            >
              {s.label}
            </button>
          )
        })}
      </div>
      <div role="tabpanel" id={`${kimlik}-panel`} aria-labelledby={`${kimlik}-sekme-${aktif}`}>
        {children(aktif)}
      </div>
    </div>
  )
}
