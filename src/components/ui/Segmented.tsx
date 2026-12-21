'use client'

import { cn } from '@/lib/cn'
import { okTusuIleGez, useSecim } from './secim'

export type SecimSecenegi<T extends string = string> = { value: T; label: string }

type Props<T extends string> = {
  secenekler: readonly SecimSecenegi<T>[]
  value?: T
  defaultValue?: T
  onChange?: (yeni: T) => void
  /** Grubun erişilebilir adı (zorunlu). */
  ariaLabel: string
  /** `dark` koyu zeminde (.seg), `light` açık zeminde (.seg.lt). */
  tone?: 'dark' | 'light'
  className?: string
}

// reference.css .seg / .seg.lt — tek seçimli düğme grubu (radiogroup); telefonda seçenekler genişliği paylaşır
export function Segmented<T extends string>({
  secenekler,
  value,
  defaultValue,
  onChange,
  ariaLabel,
  tone = 'dark',
  className,
}: Props<T>) {
  const ilk = defaultValue ?? secenekler[0]?.value
  const [secili, sec] = useSecim<T>(value, ilk as T, onChange)
  const dark = tone === 'dark'

  return (
    <div
      role="radiogroup"
      aria-label={ariaLabel}
      className={cn(
        'inline-flex flex-none rounded-full border p-[5px]',
        dark ? 'border-white/16 bg-white/6' : 'border-[rgba(16,25,23,.1)] bg-[rgba(16,25,23,.06)]',
        className,
      )}
    >
      {secenekler.map((s, i) => {
        const on = s.value === secili
        return (
          <button
            key={s.value}
            type="button"
            role="radio"
            aria-checked={on}
            tabIndex={on ? 0 : -1}
            onClick={() => sec(s.value)}
            onKeyDown={(e) =>
              okTusuIleGez(e, secenekler.length, i, (h) => sec(secenekler[h]!.value))
            }
            className={cn(
              'h-10 flex-1 rounded-full px-2 text-[15px] whitespace-nowrap transition-colors duration-200 motion-reduce:transition-none md:flex-none md:px-5',
              on
                ? dark
                  ? 'bg-white font-semibold text-[#111]'
                  : 'bg-ink font-semibold text-white'
                : dark
                  ? 'font-medium text-white/84'
                  : 'font-medium text-ink-2',
            )}
          >
            {s.label}
          </button>
        )
      })}
    </div>
  )
}
