// reference.css .pinned: sabitlenmiş duyuru (SABİTLENDİ + kategori + tarih, başlık, özet, "Devamını oku →"). Kapak görseli yoksa tek sütun.
import { useLocale, useTranslations } from 'next-intl'
import { CategoryLabel } from '@/components/ui/CategoryLabel'
import { Icon } from '@/components/ui/Icon'
import { Photo } from '@/components/ui/Photo'
import { Link } from '@/i18n/navigation'
import { cn } from '@/lib/cn'
import type { Dil } from '@/lib/diller'
import { dilOzellikleri } from '@/sections/home/kayit-yardimcilari'
import type { DuyuruKartVerisi } from './duyuru-verisi'
import { tamTarih } from './tarih-metni'

export function SabitDuyuru({ kart }: { kart: DuyuruKartVerisi }) {
  const t = useTranslations('announcements')
  const tKategori = useTranslations('categories')
  const dil = useLocale() as Dil

  return (
    <article className={cn('glass mb-6 grid overflow-hidden text-ink', kart.gorsel ? 'md:grid-cols-[minmax(0,1.1fr)_minmax(0,1fr)]' : 'md:grid-cols-1')}>
      {kart.gorsel && (
        <Photo
          src={kart.gorsel.url}
          alt={kart.gorsel.alt}
          focalX={kart.gorsel.focalX} blur={kart.gorsel.blurDataURL}
          focalY={kart.gorsel.focalY}
          priority
          sizes="(min-width: 1241px) 520px, (min-width: 701px) 50vw, 100vw"
          className="min-h-[180px] md:min-h-[330px]"
        />
      )}
      <div className="flex min-w-0 flex-col gap-3 p-5 md:px-[34px] md:py-8">
        <div className="flex flex-wrap items-center gap-x-3 gap-y-1.5 text-[13.5px] text-ink-3">
          <span className="inline-flex h-[26px] items-center gap-1.5 rounded-full bg-ink px-2.5 text-[11.5px] font-bold tracking-[.1em] text-white">
            <Icon name="pinned" className="size-[13px]" />
            {t('pinned')}
          </span>
          {kart.kategori && <CategoryLabel variant="ncat" kategori={kart.kategori}>{tKategori(kart.kategori)}</CategoryLabel>}
          {kart.gun && <span>{tamTarih(kart.gun, dil)}</span>}
        </div>
        <h2
          {...dilOzellikleri(kart.baslik, dil)}
          className="line-clamp-4 font-serif text-[25px] leading-[1.15] font-semibold text-balance wrap-anywhere md:text-[34px]"
        >
          {kart.baslik.text}
        </h2>
        {kart.ozet && (
          <p {...dilOzellikleri(kart.ozet, dil)} className="line-clamp-4 text-[16.5px] text-ink-2 wrap-anywhere">
            {kart.ozet.text}
          </p>
        )}
        <Link
          href={`/duyurular/${kart.slug}`}
          className="mt-auto inline-flex min-h-11 items-center gap-2.5 self-start border-b border-current py-2 text-base font-semibold whitespace-nowrap text-ink"
        >
          {t('readMore')}
          <Icon name="arrow" className="size-[18px]" />
        </Link>
      </div>
    </article>
  )
}
