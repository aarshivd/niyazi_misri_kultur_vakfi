import type { ReactNode } from 'react'
import { cn } from '@/lib/cn'
import { Eyebrow } from './Eyebrow'
import { Optional } from './Optional'

// reference.css .sec-hd — eyebrow + h2 + giriş; sağda bağlantı ya da seçim (telefonda altına iner)
export function SectionHeader({
  eyebrow,
  title,
  titleOznitelik,
  intro,
  introOznitelik,
  action,
  actionClassName,
  tone = 'light',
  titleId,
  className,
}: {
  eyebrow?: string | null
  title: string
  /** Başlık Türkçeye düşmüşse `dilOznitelikleri(...)` çıktısı (`lang="tr"`, Arapçada `dir="ltr"`). */
  titleOznitelik?: { lang?: string; dir?: 'ltr' | 'rtl' }
  intro?: string | null
  /** Giriş metni Türkçeye düşmüşse `dilOznitelikleri(...)` çıktısı (`lang="tr"`, Arapçada `dir="ltr"`). */
  introOznitelik?: { lang?: string; dir?: 'ltr' | 'rtl' }
  /** Sağdaki "Tümü →" bağlantısı veya seçim (Segmented). */
  action?: ReactNode
  /** Sağdaki kapsayıcının ek sınıfı (ör. telefonda tamamen gizlemek için `max-md:hidden`; yalnızca bağlantıyı gizlemek boş kapsayıcı bırakır). */
  actionClassName?: string
  /** Zeminin tonu: giriş metninin ve eyebrow'un rengini belirler. */
  tone?: 'dark' | 'light'
  /** Bölümün `aria-labelledby` bağlantısı için. */
  titleId?: string
  className?: string
}) {
  return (
    <div
      className={cn(
        'relative mb-7 flex flex-col items-start gap-[18px] md:mb-11 md:flex-row md:items-end md:justify-between md:gap-10',
        className,
      )}
    >
      <div className="min-w-0">
        {/* reference.css `.sec-hd p` (0,1,1) `.eyebrow`'u ezer: başlık bloğundaki eyebrow 16 px (masaüstü 19 px), üstte 16 px boşluk, koyu zeminde %80 beyaz
            (`.dark .sec-hd p`); açık zeminde `.light .eyebrow` kazanır ve gold-ink kalır. Tasarım görüntüleri bu hâliyle onaylıdır. */}
        <Optional value={eyebrow}>
          {(e) => (
            <Eyebrow tone={tone} className={cn('mt-4 text-[16px]! md:text-[19px]!', tone === 'dark' && 'text-white/80!')}>
              {e}
            </Eyebrow>
          )}
        </Optional>
        <h2
          id={titleId}
          {...titleOznitelik}
          className="mt-[18px] font-serif text-[36px] leading-[1.08] font-semibold tracking-[-.006em] text-balance wrap-anywhere md:text-section"
        >
          {title}
        </h2>
        <Optional value={intro}>
          {(p) => (
            <p
              {...introOznitelik}
              className={cn(
                'mt-4 max-w-[680px] text-[16px] leading-[1.6] text-pretty wrap-anywhere md:text-[19px]',
                tone === 'dark' ? 'text-white/80' : 'text-ink-2',
              )}
            >
              {p}
            </p>
          )}
        </Optional>
      </div>
      <Optional value={action}>
        {(a) => <div className={cn('max-md:w-full md:flex-none', actionClassName)}>{a}</div>}
      </Optional>
    </div>
  )
}
