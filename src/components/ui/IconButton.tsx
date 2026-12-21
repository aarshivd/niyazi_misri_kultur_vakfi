import type { ButtonHTMLAttributes } from 'react'
import { cn } from '@/lib/cn'
import { Icon } from './Icon'
import type { IconAdi } from './icon-adlari'

type IconButtonProps = Omit<ButtonHTMLAttributes<HTMLButtonElement>, 'children' | 'aria-label'> & {
  icon: IconAdi
  /** Erişilebilir ad (zorunlu); tasarımdaki aria-label metni. */
  label: string
}

// reference.css .icon-btn — 46 px daire (dokunma hedefi ≥ 44 px)
export function IconButton({ icon, label, className, ...kalan }: IconButtonProps) {
  return (
    <button
      type="button"
      aria-label={label}
      className={cn(
        'inline-flex size-[46px] flex-none items-center justify-center rounded-full border border-white/24 bg-white/6 text-white transition-colors duration-200 hover:bg-white/14',
        className,
      )}
      {...kalan}
    >
      <Icon name={icon} />
    </button>
  )
}
