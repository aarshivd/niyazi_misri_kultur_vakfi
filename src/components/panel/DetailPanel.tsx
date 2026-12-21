'use client'

import { useTranslations } from 'next-intl'
import type { ReactNode } from 'react'
import { Dialog } from '@/components/ui/Dialog'
import { IconButton } from '@/components/ui/IconButton'
import { Photo } from '@/components/ui/Photo'
import { cn } from '@/lib/cn'

type Props = {
  acik: boolean
  onKapat: () => void
  /** Başlığın `id`'si (çağıranın `<h2>`'si); `aria-labelledby` ona bağlanır. */
  baslikKimligi: string
  /** Medrese paneli: masaüstünde 620 px (ders paneli 500), fotoğraf 250 px. */
  genis?: boolean
  gorsel?: { src: string | null; alt: string; focalX?: number | null; focalY?: number | null; blurDataURL?: string | null }
  children: ReactNode
}

// reference.css .drawer / .drawer.mdr / .dr-ph / .dr-bd / .grab2: masaüstünde sağdan (RTL'de soldan) yan panel, telefonda alttan açılan sayfa.
// Ders (`?ders=`) ve medrese (`?medrese=`) panelleri bu iskeleti kullanır; içerik `children` (`.dr-bd` gövdesi) olarak gelir.
// Kapanış: × , arka plan, Esc ve tarayıcının geri tuşu (`useQueryPanel`); odak açan öğeye döner, arkadaki sayfa kaymaz.
export function DetailPanel({ acik, onKapat, baslikKimligi, genis, gorsel, children }: Props) {
  const t = useTranslations('actions')
  return (
    <Dialog
      acik={acik}
      onKapat={onKapat}
      aria-labelledby={baslikKimligi}
      className={cn(
        // Telefon: alttan, tam genişlik, üst köşeler 26 px.
        'inset-x-0 bottom-0 top-auto w-full overflow-y-auto rounded-t-sheet bg-drawer text-ink [--dialog-baslangic:translateY(40px)]',
        genis ? 'max-h-[92vh]' : 'max-h-[88vh]',
        // ≥701 px: sağdan (RTL'de soldan) tam yükseklik. `top-0` + `bottom` yok: sınırlar kalkınca yükseklik içeriğe göre olur.
        'md:inset-x-auto md:bottom-auto md:end-0 md:top-0 md:h-dvh md:max-h-none md:rounded-none md:shadow-[-30px_0_70px_rgba(0,0,0,.35)] md:[--dialog-baslangic:translateX(40px)] md:rtl:shadow-[30px_0_70px_rgba(0,0,0,.35)] md:rtl:[--dialog-baslangic:translateX(-40px)]',
        genis ? 'md:w-[min(620px,100%)]' : 'md:w-[min(500px,100%)]',
      )}
    >
      <div className={cn('relative', genis ? 'h-[180px] md:h-[250px]' : 'h-[170px] md:h-[230px]')}>
        {gorsel && <Photo src={gorsel.src} alt={gorsel.alt} focalX={gorsel.focalX} blur={gorsel.blurDataURL} focalY={gorsel.focalY} sizes="(min-width: 701px) 620px, 100vw" className="size-full" />}
        <span aria-hidden="true" className="absolute start-1/2 top-2 -ms-[22px] h-[5px] w-11 rounded-[5px] bg-white/75 md:hidden" />
        <IconButton
          icon="close"
          label={t('close')}
          onClick={onKapat}
          className="absolute end-4 top-4 bg-[rgba(10,16,14,.5)]! backdrop-blur-[8px]"
        />
      </div>
      <div className="flex flex-col gap-3.5 px-5 pb-7 pt-5 md:px-[30px] md:pb-[34px] md:pt-[26px]">{children}</div>
    </Dialog>
  )
}
