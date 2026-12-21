import { getTranslations } from 'next-intl/server'
import { Link } from '@/i18n/navigation'
import { cn } from '@/lib/cn'

type Props = {
  /** `/simge/logo?v=<sürüm>` (Görünüm ve düzen → logo). */
  logoUrl: string
  /** Kapalıysa yalnızca logo (logo yazıyı zaten içeriyor). */
  yaziGoster: boolean
  /** `ust`: üst çubuk (telefonda 36 px); `alt`: alt bilgi (her boyutta 54 px, 16.5 px yazı). */
  yer: 'ust' | 'alt'
}

// reference.css .brand / .brand-tx / .ft .brand: logo + "NİYAZİ MISRİ / KÜLTÜR VAKFI" → ana sayfa
export async function Marka({ logoUrl, yaziGoster, yer }: Props) {
  const t = await getTranslations('brand')
  const ust = yer === 'ust'
  return (
    <Link href="/" aria-label={t('homeLabel')} className={cn('flex flex-none items-center text-white', ust ? 'gap-2.5 md:gap-4' : 'gap-4')}>
      {/* Logo kendi adresimizden sunulur (CSP img-src 'self'); SVG/PNG olduğu gibi, next/image'dan geçmez. */}
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={logoUrl} alt="" className={cn('flex-none object-contain', ust ? 'size-9 md:size-[62px]' : 'size-[54px]')} />
      {yaziGoster && (
        <span
          className={cn(
            'flex flex-col font-sans font-medium leading-[1.05] text-[#F5EFE3]',
            ust ? 'gap-0.5 text-[11.5px] tracking-[.16em] md:gap-1 md:text-[18.5px] md:tracking-[.2em]' : 'gap-1 text-[16.5px] tracking-[.2em]',
          )}
        >
          <span>{t('line1')}</span>
          <span>{t('line2')}</span>
        </span>
      )}
    </Link>
  )
}
