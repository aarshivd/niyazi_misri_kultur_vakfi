// reference.css .ncard / .ncard.tx: duyuru kartı. Kapak görseli varsa fotoğraflı kart (telefonda solda 104 px görsel, özet gizli), yoksa desenli
// metin kartı ("Duyuruyu oku →"). Sunucu ve istemciden kullanılır (`useTranslations`/`useLocale` her ikisinde de çalışır).
import { useLocale, useTranslations } from 'next-intl'
import { CategoryLabel } from '@/components/ui/CategoryLabel'
import { Icon } from '@/components/ui/Icon'
import { Photo } from '@/components/ui/Photo'
import { Link } from '@/i18n/navigation'
import { cn } from '@/lib/cn'
import type { Dil } from '@/lib/diller'
import { dilOzellikleri } from '@/sections/home/kayit-yardimcilari'
import type { DuyuruKartVerisi } from './duyuru-verisi'
import { kisaTarih } from './tarih-metni'
import './duyurular.css'

export function DuyuruKarti({ kart }: { kart: DuyuruKartVerisi }) {
  const t = useTranslations('announcements')
  const tKategori = useTranslations('categories')
  const dil = useLocale() as Dil
  const metinKarti = kart.gorsel === null

  return (
    <Link
      href={`/duyurular/${kart.slug}`}
      className={cn(
        'glass min-w-0 overflow-hidden text-ink transition-transform duration-200 max-md:grid md:flex md:flex-col md:hover:-translate-y-[3px] motion-reduce:transition-none motion-reduce:hover:transform-none',
        // Telefonda fotoğraflı kart: solda 104 px görsel; metin kartı tek sütun (`cn` çakışanları ayıklamaz: iki küme birbirini dışlar)
        metinKarti ? 'duyuru-metin-karti max-md:grid-cols-1' : 'max-md:grid-cols-[104px_minmax(0,1fr)]',
      )}
    >
      {kart.gorsel && (
        <Photo
          src={kart.gorsel.url}
          alt={kart.gorsel.alt}
          focalX={kart.gorsel.focalX} blur={kart.gorsel.blurDataURL}
          focalY={kart.gorsel.focalY}
          sizes="(min-width: 1241px) 33vw, (min-width: 701px) 50vw, 104px"
          className="max-md:min-h-full md:h-[170px]"
        />
      )}
      {/* reference.css .ncard .bd: 20 22 22 (telefonda 14); metin kartında üst boşluk her genişlikte 24 */}
      <div
        className={cn(
          'relative flex flex-1 flex-col gap-1.5 md:gap-2.5 md:px-[22px] md:pb-[22px]',
          metinKarti ? 'z-[1] p-3.5 pt-6 md:pt-6' : 'p-3.5 md:pt-5',
        )}
      >
        <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[13.5px] text-ink-3">
          {kart.kategori && <CategoryLabel variant="ncat" kategori={kart.kategori}>{tKategori(kart.kategori)}</CategoryLabel>}
          {kart.gun && <span>{kisaTarih(kart.gun, dil)}</span>}
        </div>
        <h3
          {...dilOzellikleri(kart.baslik, dil)}
          className="line-clamp-3 font-serif text-[17px] leading-[1.3] font-semibold text-balance wrap-anywhere md:text-[21px]"
        >
          {kart.baslik.text}
        </h3>
        {kart.ozet && (
          <p
            {...dilOzellikleri(kart.ozet, dil)}
            // `line-clamp` kendi `display` değerini verir (-webkit-box): `block`/`md:block` ile birlikte kullanılmaz, telefonda gizleme `max-md:hidden` ile.
            className={cn('line-clamp-3 text-ink-2 wrap-anywhere md:text-[15.5px]', metinKarti ? 'text-[14.5px]' : 'max-md:hidden')}
          >
            {kart.ozet.text}
          </p>
        )}
        {metinKarti && (
          <span className="mt-auto inline-flex items-center gap-2 pt-2.5 text-[15px] font-semibold text-ink">
            {t('read')}
            <Icon name="arrow" className="size-[17px]" />
          </span>
        )}
      </div>
    </Link>
  )
}
