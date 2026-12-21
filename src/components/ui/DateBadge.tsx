import { cn } from '@/lib/cn'

// reference.css .dbadge — gün (24 px) + ay; kartın üstündeki küçük hâli (.card-ph .dbadge) için `kucuk`,
// Duyurular yan sütunundaki etkinlik satırı (.evl .dbadge: 56 px, gün 20 px) için `orta`
export function DateBadge({
  gun,
  ay,
  dateTime,
  kucuk,
  orta,
  className,
}: {
  gun: string
  ay: string
  /** ISO tarih (YYYY-MM-DD); makine okur. */
  dateTime: string
  kucuk?: boolean
  orta?: boolean
  className?: string
}) {
  return (
    <time
      dateTime={dateTime}
      className={cn(
        'flex-none rounded-badge bg-cream text-center text-[#2A2216]',
        kucuk ? 'w-[52px] rounded-[11px] pt-[7px] pb-1.5' : orta ? 'min-w-14 px-2 pt-2 pb-[7px]' : 'w-[66px] pt-2.5 pb-[9px]',
        className,
      )}
    >
      <b
        className={cn(
          'block font-sans leading-none font-semibold lining-nums',
          kucuk ? 'text-[19px]' : orta ? 'text-xl' : 'text-2xl',
        )}
      >
        {gun}
      </b>
      <span className={cn('mt-1 block leading-[1.2]', kucuk ? 'text-[11.5px]' : 'text-[13.5px]')}>
        {ay}
      </span>
    </time>
  )
}
