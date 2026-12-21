import type { ReactNode } from 'react'
import { CeviriNotu } from '@/components/icerik/CeviriNotu'
import { SisZemin } from '@/components/ui/SisZemin'
import { cn } from '@/lib/cn'
import type { Dil } from '@/lib/diller'
import type { Ton } from '@/lib/sayfa-bloklari'

// reference.css `.sec`: 80 px (≤700 px'te 64 px) dikey boşluk. Açık bölüm sis zeminli, koyu bölüm `night` zeminlidir; ton blok türünden gelir
// (`lib/sayfa-bloklari.ts`). Koyu bölümde bile yeni renk yok: belirteçler `bg-mist` / `bg-night`.
const TON: Record<Ton, string> = {
  acik: 'bg-mist text-ink',
  koyu: 'bg-night text-white',
}

export function Bolum({
  ton,
  dil,
  ceviriNotu = false,
  baslikId,
  children,
  className,
}: {
  ton: Ton
  dil: Dil
  /** Bu bölüm sayfanın ilk içerik bloğuysa ve çeviri tamamlanmadıysa. */
  ceviriNotu?: boolean
  /** Bölümün başlığının kimliği; verilirse `aria-labelledby` yazılır. */
  baslikId?: string
  children: ReactNode
  className?: string
}) {
  return (
    <section aria-labelledby={baslikId} className={cn('relative py-16 md:py-20', TON[ton], className)}>
      {ton === 'acik' && <SisZemin />}
      <div className="wrap relative">
        {ceviriNotu && <CeviriNotu dil={dil} className={ton === 'koyu' ? 'text-white/70! [&_svg]:text-gold' : undefined} />}
        {children}
      </div>
    </section>
  )
}

export const baslikKimligi = (sira: number) => `blok-${sira}-baslik`
