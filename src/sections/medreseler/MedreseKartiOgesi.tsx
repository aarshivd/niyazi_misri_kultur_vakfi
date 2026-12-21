'use client'

// Medreseler · liste kartı (reference.css .mcard / .mcard.sel): fotoğraf, ilçe etiketi, ad (tıklanabilir → panel), "[Mahalle] Mah. · İlçe", etiketler,
// düğmeler Medreseyi İncele (altın) · Haritada aç · Ara. Telefonda 64 px küçük resim, adres/etiket/düğmeler tam satır.
// Konum yalnızca `/api/harita/<kısa-ad>` bağlantısıyla açılır; kartta koordinat ve açık adres yoktur.
import { useLocale, useTranslations } from 'next-intl'
import type { ReactNode } from 'react'
import { Icon } from '@/components/ui/Icon'
import { Photo } from '@/components/ui/Photo'
import { cn } from '@/lib/cn'
import type { Dil } from '@/lib/diller'
import { adresSatiri } from '@/sections/home/medrese-verisi'
import { dilOznitelikleri } from '@/lib/yerel-gosterim'
import type { Yerel } from '@/lib/yerel'
import type { MedreseKarti } from './medrese-verisi'

type Props = {
  kart: MedreseKarti
  /** İlçenin sayfa dilindeki adı. */
  ilce: string
  /** Paneli açık medrese (`.sel`). */
  secili: boolean
  /** "Bana en yakın" sonucu: tam sayı km (0 = 1 km'den yakın); yoksa etiket çizilmez. */
  km?: number
  onAc?: (slug: string) => void
}

// reference.css .tag / .tag.t2: ≥701 px tek satır 28 px; telefonda sığmazsa alt satıra iner
function Etiket({ ton, children, ...oz }: { ton?: 'zaman'; children: ReactNode } & { lang?: string; dir?: 'ltr' }) {
  return (
    <span
      {...oz}
      className={cn(
        'inline-flex min-h-7 max-w-full items-center rounded-full px-3 py-1 text-[13px] font-semibold wrap-anywhere md:py-0',
        ton === 'zaman' ? 'bg-gold/20 text-gold-hi' : 'bg-white/8 text-white',
      )}
    >
      {children}
    </span>
  )
}

// reference.css .mcard .row button/a: 40 px hap; telefonda 2 sütun, Medreseyi İncele tam satır, düğmeler 12 px köşeli
const DUGME =
  'inline-flex h-10 min-w-0 items-center justify-center gap-[7px] rounded-xl border px-2 text-sm font-semibold transition-colors duration-200 motion-reduce:transition-none md:justify-start md:rounded-full md:px-3.5'
const DUGME_ACIK = 'border-white/20 bg-white/5 text-white hover:bg-white/12'
const DUGME_BIRINCIL = 'border-gold bg-gold text-on-gold hover:bg-gold-hi'

export function MedreseKartiOgesi({ kart, ilce, secili, km, onAc }: Props) {
  const t = useTranslations()
  const dil = useLocale() as Dil
  const ad = kart.ad.text
  const mahalle = kart.mahalle ? t('madrasas.neighborhood', { name: kart.mahalle }) : null
  const yabanci = (m: Yerel) => dilOznitelikleri({ lang: m.lang }, dil)
  const adKimligi = `mk-${kart.slug}`
  const harita = kart.haritaVar ? `/api/harita/${encodeURIComponent(kart.slug)}` : null
  const ara = t('actions.callLabel', { name: ad })

  return (
    <article
      data-medrese={kart.slug}
      className={cn(
        // .mcard: 64 px resim (telefon) · 132 px (≥701); .gd cam yüzey. Köşe, kenarlık ve zemin `!`: `glass-dark` yardımcısını ezer.
        'glass-dark grid grid-cols-[64px_minmax(0,1fr)] gap-x-3.5 gap-y-0 rounded-[20px]! p-3.5 transition-[border-color,background-color] duration-200 motion-reduce:transition-none md:grid-cols-[132px_minmax(0,1fr)] md:gap-[18px]',
        secili && 'border-gold/60! bg-[color-mix(in_srgb,var(--color-gold)_7%,rgba(255,255,255,.04))]!',
      )}
    >
      {/* .ph: süs görsel (ad ve ilçe metinde); görsel yoksa nötr zemin */}
      <Photo
        src={kart.foto?.url}
        alt=""
        focalX={kart.foto?.focalX} blur={kart.foto?.blurDataURL}
        focalY={kart.foto?.focalY}
        sizes="(min-width: 701px) 132px, 64px"
        className="size-16 min-h-16 rounded-[14px] max-md:row-span-2 md:size-auto md:min-h-[132px]"
      />

      {/* .mb: telefonda `display:contents` (etiket ve ad resmin yanında, adres/etiketler tam satır) */}
      <div className="contents md:block md:min-w-0">
        <span className="inline-flex h-6 items-center justify-self-start rounded-full bg-white/8 px-2.5 text-xs font-bold tracking-[.08em] text-gold max-md:col-start-2 max-md:mb-1 max-md:self-end md:mb-0.5">
          {ilce}
        </span>
        <h3 className="font-serif text-[19px] leading-[1.2] font-semibold max-md:col-start-2 max-md:self-start md:mt-1 md:text-[22px]">
          <button
            id={adKimligi}
            type="button"
            onClick={() => onAc?.(kart.slug)}
            aria-haspopup="dialog"
            {...yabanci(kart.ad)}
            className="text-start wrap-anywhere transition-colors duration-200 hover:text-gold motion-reduce:transition-none"
          >
            {ad}
          </button>
        </h3>
        <p className="flex items-center gap-2 text-[15px] text-white/76 max-md:col-span-full max-md:mt-3 md:mt-1.5">
          <Icon name="pin" className="size-4 flex-none text-gold" />
          <span className="min-w-0 wrap-anywhere">{adresSatiri(mahalle, ilce)}</span>
        </p>
        {(kart.kartEtiket || kart.kartZaman || km !== undefined) && (
          <div className="mt-2.5 flex flex-wrap gap-2 max-md:col-span-full">
            {kart.kartEtiket && <Etiket {...yabanci(kart.kartEtiket)}>{kart.kartEtiket.text}</Etiket>}
            {kart.kartZaman && (
              <Etiket ton="zaman" {...yabanci(kart.kartZaman)}>
                {kart.kartZaman.text}
              </Etiket>
            )}
            {km !== undefined && <Etiket>{km === 0 ? t('madrasas.distanceUnder1') : t('madrasas.distance', { km })}</Etiket>}
          </div>
        )}
      </div>

      {/* .row: ≥701 px satır (2. sütun), telefonda 2 sütun ızgara */}
      <div className="mt-3 grid grid-cols-2 gap-2 max-md:col-span-full md:col-start-2 md:mt-0 md:flex md:flex-wrap md:items-center">
        <button
          type="button"
          onClick={() => onAc?.(kart.slug)}
          aria-haspopup="dialog"
          aria-describedby={adKimligi}
          className={cn(DUGME, DUGME_BIRINCIL, 'col-span-2 md:col-span-1')}
        >
          {t('madrasas.inspect')}
        </button>
        {harita && (
          <a href={harita} target="_blank" rel="nofollow noopener" aria-label={t('actions.mapsLabel', { name: ad })} className={cn(DUGME, DUGME_ACIK)}>
            <Icon name="map" className="size-4 flex-none" />
            {t('actions.openInMaps')}
          </a>
        )}
        {kart.kartTelHref ? (
          <a href={kart.kartTelHref} aria-label={ara} className={cn(DUGME, DUGME_ACIK)}>
            <Icon name="phone" className="size-4 flex-none" />
            {t('actions.call')}
          </a>
        ) : (
          // Geçerli numara yoksa (yer tutucu) eylem aynı görünümde ama bağlantısız çizilir; numara alanı tamamen boşsa hiç çizilmez.
          kart.kartTelVar && (
            <span role="img" aria-label={ara} className={cn(DUGME, DUGME_ACIK)}>
              <Icon name="phone" className="size-4 flex-none" />
              {t('actions.call')}
            </span>
          )
        )}
      </div>
    </article>
  )
}
