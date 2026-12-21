import type { ReactNode } from 'react'
import { cn } from '@/lib/cn'

export const DUYURU_KATEGORILERI = ['duyuru', 'kayit', 'etkinlik', 'haber', 'faaliyet'] as const
export type DuyuruKategorisi = (typeof DUYURU_KATEGORILERI)[number]

// Duyuru kategorisi zemin / yazı çiftleri (design/tokens.json → renk.duyuru-kategorisi)
const KATEGORI = {
  duyuru: 'bg-cat-duyuru-bg text-cat-duyuru',
  kayit: 'bg-cat-kayit-bg text-cat-kayit',
  etkinlik: 'bg-cat-etkinlik-bg text-cat-etkinlik',
  haber: 'bg-cat-haber-bg text-cat-haber',
  faaliyet: 'bg-cat-faaliyet-bg text-cat-faaliyet',
} as const

type Props = {
  children: ReactNode
  className?: string
} & (
  | {
      /** `ncat`: duyuru kartındaki renkli hap (reference.css .ncat). */
      variant: 'ncat'
      kategori: DuyuruKategorisi
    }
  | {
      /** `cat`: açık zeminde liste satırındaki kategori yazısı (.nlist .cat). */
      variant: 'cat'
      kategori?: never
    }
  | {
      /** `dtag`: koyu zeminde altın etiket (.dtag). */
      variant: 'dtag'
      kategori?: never
    }
  | {
      /** `meta`: duyuru başlığındaki koyu zeminli kategori hapı (.art-meta .ncat: altın %22 zemin). */
      variant: 'meta'
      kategori?: never
    }
)

export function CategoryLabel(props: Props) {
  const { children, className } = props
  if (props.variant === 'meta') {
    return (
      <span
        className={cn(
          'inline-flex h-[26px] items-center rounded-full bg-gold/22 px-2.5 text-[11.5px] font-bold tracking-[.1em] text-gold-hi uppercase',
          className,
        )}
      >
        {children}
      </span>
    )
  }
  if (props.variant === 'ncat') {
    return (
      <span
        className={cn(
          'inline-flex h-[26px] items-center rounded-full px-2.5 text-[11.5px] font-bold tracking-[.1em] uppercase',
          KATEGORI[props.kategori],
          className,
        )}
      >
        {children}
      </span>
    )
  }
  if (props.variant === 'dtag') {
    return (
      <span
        className={cn(
          'inline-flex h-6 items-center rounded-full bg-white/8 px-2.5 text-xs font-bold tracking-[.08em] text-gold uppercase',
          className,
        )}
      >
        {children}
      </span>
    )
  }
  return (
    <span
      className={cn(
        'block text-[12.5px] font-bold tracking-[.14em] text-gold-ink uppercase',
        className,
      )}
    >
      {children}
    </span>
  )
}
