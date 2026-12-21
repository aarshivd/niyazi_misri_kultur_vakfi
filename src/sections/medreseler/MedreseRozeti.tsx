import { cn } from '@/lib/cn'

// reference.css `.mw-list .dbadge` / `.pv-month .dbadge`: 54 px tarih rozeti (gün 19 px + kısa ay/gün adı 12.5 px).
// Ortak `DateBadge` 66 / 52 px'tir; bu iki liste 54 px ister (Bu hafta · panelde aylık ve dönemlik).
export function MedreseRozeti({ gun, alt, dateTime, className }: { gun: string; alt: string; dateTime: string; className?: string }) {
  return (
    <time dateTime={dateTime} className={cn('w-[54px] flex-none rounded-badge bg-cream pt-[7px] pb-1.5 text-center text-[#2A2216]', className)}>
      <b className="block font-sans text-[19px] leading-none font-semibold lining-nums">{gun}</b>
      <span className="mt-0.5 block text-[12.5px] leading-[1.2]">{alt}</span>
    </time>
  )
}
