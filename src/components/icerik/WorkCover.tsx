import { Icon } from '@/components/ui/Icon'
import { cn } from '@/lib/cn'
import './WorkCover.css'

export const CILT_RENKLERI = ['c1', 'c2', 'c3', 'c4', 'c5', 'c6', 'c7', 'c8', 'c9'] as const
export type CiltRengi = (typeof CILT_RENKLERI)[number]

/** Geçersiz veya boş renk ilk renge düşer (panelde yalnızca dokuz renk seçilebilir). */
export function ciltRengi(renk: string | null | undefined): CiltRengi {
  return (CILT_RENKLERI as readonly string[]).includes(renk ?? '') ? (renk as CiltRengi) : 'c1'
}

type Props = {
  /** Kapağa yazılan eser adı. */
  ad: string
  renk: string | null | undefined
  /** raf: ana sayfa cilt rafı · kart: Eserler kartı · buyuk: öne çıkan başlangıç kartı. */
  boyut?: 'raf' | 'kart' | 'buyuk'
  className?: string
}

// reference.css .cover + .c1–.c9: cilt görünümlü eser kapağı. Süs öğesidir (`aria-hidden`): eser adı yanında metin olarak da bulunur.
export function WorkCover({ ad, renk, boyut = 'raf', className }: Props) {
  return (
    <span aria-hidden="true" className={cn('cilt', boyut !== 'raf' && `cilt-${boyut}`, `cilt-${ciltRengi(renk)}`, className)}>
      <Icon name="star" />
      <b>{ad}</b>
    </span>
  )
}
