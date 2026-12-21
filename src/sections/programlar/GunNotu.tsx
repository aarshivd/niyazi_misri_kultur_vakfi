'use client'

// Programlar · gün notu (reference.css `.hol`): takvim notunun başlığı (altın, küçük) + açıklaması. Notlar dersleri silmez; yalnızca gösterilir.
import { Optional } from '@/components/ui/Optional'
import { cn } from '@/lib/cn'
import type { Dil } from '@/lib/diller'
import { dilOznitelikleri } from '@/lib/yerel-gosterim'
import type { ProgramNotu } from './program-verisi'

export function GunNotu({
  not,
  dil,
  className,
}: {
  not: ProgramNotu
  dil: Dil
  className?: string
}) {
  return (
    <span
      className={cn(
        'block rounded-xl bg-white/6 px-2.5 py-2 text-[12.5px] leading-[1.35] text-white/82 wrap-anywhere',
        className,
      )}
    >
      <b
        {...dilOznitelikleri({ lang: not.title.lang as Dil }, dil)}
        className="block text-xs font-bold tracking-[.06em] text-gold uppercase"
      >
        {not.title.text}
      </b>
      <Optional value={not.description}>
        {(aciklama) => (
          <span {...dilOznitelikleri({ lang: aciklama.lang as Dil }, dil)}>{aciklama.text}</span>
        )}
      </Optional>
    </span>
  )
}
