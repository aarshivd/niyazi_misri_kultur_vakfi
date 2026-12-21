import type { AnchorHTMLAttributes, ButtonHTMLAttributes, ReactNode } from 'react'
import { Link } from '@/i18n/navigation'
import { cn } from '@/lib/cn'
import { Icon } from './Icon'
import type { IconAdi } from './icon-adlari'

type Ortak = {
  variant?: 'gold' | 'ghost' | 'ink' | 'line'
  size?: 'md' | 'sm'
  /** Metnin başındaki simge. */
  icon?: IconAdi
  /** Metnin sonundaki simge (ör. `arrow`; RTL'de otomatik aynalanır). */
  iconEnd?: IconAdi
  className?: string
  children: ReactNode
}

type BaglantiProps = Ortak & { href: string } & Omit<
    AnchorHTMLAttributes<HTMLAnchorElement>,
    'href' | 'className' | 'children'
  >
type DugmeProps = Ortak & { href?: undefined } & Omit<
    ButtonHTMLAttributes<HTMLButtonElement>,
    'className' | 'children'
  >

// reference.css .btn / .btn-gold / .btn-ghost / .btn-ink / .btn-line / .btn-sm
// Etiket tek satırdır (`whitespace-nowrap`); dar, esnek genişlikli düğmeler (ör. Risale-i Nur ders bölümü) `max-md:whitespace-normal` ile satıra sarılmasını kendisi ister.
const TABAN =
  'inline-flex items-center justify-center gap-3 rounded-full border border-transparent font-sans font-semibold leading-none whitespace-nowrap ' +
  'transition-[background-color,transform,box-shadow] duration-200 ease-in-out hover:-translate-y-px motion-reduce:transition-none motion-reduce:hover:transform-none ' +
  'disabled:pointer-events-none disabled:opacity-60 [&_.ico]:size-[19px]'

const BOYUT = {
  md: 'h-[58px] px-[30px] text-[17px]',
  sm: 'h-12 px-6 text-base',
} as const

const VARYANT = {
  gold:
    'bg-gold text-on-gold hover:bg-gold-hi ' +
    'shadow-[0_12px_30px_color-mix(in_srgb,var(--color-gold)_28%,transparent),inset_0_1px_0_rgba(255,255,255,.4)]',
  ghost: 'border-white/50 bg-white/5 text-white hover:bg-white/14',
  /* reference.css .btn-ink:hover */
  ink: 'bg-ink text-white hover:bg-[#25302D]',
  /* reference.css .btn-line */
  line: 'border-[rgba(16,25,23,.22)]! bg-white/55 text-ink hover:border-ink!',
} as const

export function Button(props: BaglantiProps | DugmeProps) {
  const { variant = 'gold', size = 'md', icon, iconEnd, className, children, ...kalan } = props
  const siniflar = cn(TABAN, BOYUT[size], VARYANT[variant], className)
  const icerik = (
    <>
      {icon && <Icon name={icon} />}
      {children}
      {iconEnd && <Icon name={iconEnd} />}
    </>
  )

  if (kalan.href !== undefined) {
    const { href, ...digerleri } = kalan as Omit<BaglantiProps, keyof Ortak>
    // Sayfa içi adres dil önekiyle (`/programlar` → `/tr/programlar`; öneksiz yazılır); tel:, https: ve mailto: düz bağlantıyla.
    // `/api/…` uç noktaları dil öneki almaz (örn. `/api/harita/<kısa-ad>`): düz bağlantı.
    return href.startsWith('/') && !href.startsWith('/api/') ? (
      <Link href={href} className={siniflar} {...digerleri}>
        {icerik}
      </Link>
    ) : (
      <a href={href} className={siniflar} {...digerleri}>
        {icerik}
      </a>
    )
  }

  const { href: _href, ...digerleri } = kalan as Omit<DugmeProps, keyof Ortak>
  return (
    <button type="button" className={siniflar} {...digerleri}>
      {icerik}
    </button>
  )
}
