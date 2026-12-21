// reference.css `.ty` / `.ty-<tür>`: renkli nokta + büyük harfli tür adı. Lejantta (`.lgnd .ty`) yazı açık renktedir ve kısa ad kullanılır.
// Bilinmeyen tür için etiket çizilmez (dayanıklı gösterim: "undefined" görünmez).
import { useTranslations } from 'next-intl'
import { cn } from '@/lib/cn'

// Tailwind sınıfları tam yazılmalıdır (dinamik birleştirme taramada kaybolur). Renkler theme.css `--color-type-*`.
const NOKTA = {
  umumi: 'bg-type-umumi',
  mahalle: 'bg-type-mahalle',
  genclik: 'bg-type-genclik',
  kuran: 'bg-type-kuran',
} as const

type Bilinen = keyof typeof NOKTA

export function turBilinenMi(tur: string): tur is Bilinen {
  return tur in NOKTA
}

export function TurEtiketi({
  tur,
  lejant,
  className,
}: {
  tur: string
  lejant?: boolean
  className?: string
}) {
  const t = useTranslations('lessonTypes')
  if (!turBilinenMi(tur)) return null
  return (
    <span
      className={cn(
        'inline-flex items-center gap-1.5 self-start text-[11.5px] font-bold tracking-[.08em] uppercase wrap-anywhere',
        lejant ? 'text-white/80' : 'text-ink-2',
        className,
      )}
    >
      <span aria-hidden="true" className={cn('size-2 flex-none rounded-full', NOKTA[tur])} />
      {t(lejant ? `legend.${tur}` : `label.${tur}`)}
    </span>
  )
}
