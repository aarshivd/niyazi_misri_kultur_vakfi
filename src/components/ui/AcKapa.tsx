'use client'

import { createContext, useContext, useState, type ReactNode } from 'react'
import { cn } from '@/lib/cn'
import { Icon } from './Icon'

// Aç-kapa düğmesi + kapsayıcı (Risale-i Nur: telefonda "Hayatından" ve "Tüm tarihçeyi göster"). Durum kapsayıcıda `data-acik` olarak durur;
// gizlenecek öğe kendi sınıfında `group-data-[acik]/ack:` ile açılır. İlerleyici geliştirme: kapalı hâl yalnızca `@media (scripting: enabled)`
// altında uygulanır ve düğme JavaScript yokken gizlenir; böylece JavaScript kapalıyken bütün içerik görünür kalır.
const Baglam = createContext<{ acik: boolean; degistir: () => void; hedefId: string } | null>(null)

export function AcKapaKap({ hedefId, children, className }: { hedefId: string; children: ReactNode; className?: string }) {
  const [acik, setAcik] = useState(false)
  return (
    <Baglam value={{ acik, degistir: () => setAcik((a) => !a), hedefId }}>
      <div className={cn('group/ack', className)} data-acik={acik ? '' : undefined}>
        {children}
      </div>
    </Baglam>
  )
}

export function AcKapaDugme({
  kapaliEtiket,
  acikEtiket = kapaliEtiket,
  className,
  ikonClassName,
}: {
  /** Kapalıyken görünen ve erişilebilir ad. */
  kapaliEtiket: string
  /** Açıkken görünen ad; verilmezse aynı kalır (durumu `aria-expanded` bildirir). */
  acikEtiket?: string
  className?: string
  /** Ok simgesinin ölçüsü ve rengi. */
  ikonClassName?: string
}) {
  const baglam = useContext(Baglam)
  if (!baglam) return null
  const { acik, degistir, hedefId } = baglam
  return (
    <button
      type="button"
      aria-expanded={acik}
      aria-controls={hedefId}
      onClick={degistir}
      className={cn('hidden [@media(scripting:enabled)]:flex', className)}
    >
      <span>{acik ? acikEtiket : kapaliEtiket}</span>
      <Icon name="down" className={cn('size-5 flex-none transition-transform', ikonClassName, acik && 'rotate-180')} />
    </button>
  )
}
