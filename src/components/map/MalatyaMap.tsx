'use client'

import { useTranslations } from 'next-intl'
import geo from '@/lib/geo/malatya-ilceler.json'
import { cn } from '@/lib/cn'
import { GlassDark } from '@/components/ui/Glass'
import type { IlceKodu } from '@/lib/ilceler'

type Ilce = { name: string; d: string; c: [number, number] }
const YOLLAR = (Object.entries(geo.districts) as [IlceKodu, Ilce][]).sort(([a], [b]) => (a < b ? -1 : 1))

// design/kaynak/build.py → LBL_ADJ: etiket ve nokta konumu düzeltmeleri (ilçe kodu → [dx, dy]).
const ETIKET_DUZELTMESI: Partial<Record<IlceKodu, readonly [number, number]>> = {
  kale: [0, 4],
  doganyol: [-6, 2],
  battalgazi: [4, -2],
  yesilyurt: [-10, 6],
  puturge: [2, 6],
  arguvan: [6, 0],
  yazihan: [6, 4],
  hekimhan: [0, 6],
  kuluncak: [6, 0],
  arapgir: [0, 6],
}

// design/kaynak/build.py Python `round` kullanır (.5 çifte yuvarlanır: 428.5 → 428); JS Math.round 429 verirdi.
function yuvarla(n: number): number {
  const r = Math.round(n)
  return Math.abs(n % 1) === 0.5 && r % 2 !== 0 ? r - 1 : r
}

export type MalatyaMapProps = {
  /** Seçili ilçe kodu (yoksa null). */
  secili: string | null
  /** Bir ilçeye tıklanınca: seçili ilçeye tekrar tıklamak `null` (kaldır) gönderir. Verilmezse harita yalnızca gösterir. */
  onSec?: (kod: string | null) => void
  /** Medresesi olan ilçe kodları (nokta alır). */
  noktalar: ReadonlySet<string>
  className?: string
  /** Küçük harita (ileride mini harita için ayrıldı). */
  kucuk?: boolean
}

// Harita AYNALANMAZ (RTL'de de aynı). Yollar fareyle tıklanır; klavye erişimi ilçe çipleriyle sağlanır (tasarım böyle: yollar odaklanmaz).
// reference.css .mapc .d / .d.on / .lbl / .pr / .pc
export function MalatyaMap({ secili, onSec, noktalar, className, kucuk }: MalatyaMapProps) {
  const t = useTranslations('districts')
  return (
    <svg
      viewBox={`0 0 ${geo.w} ${geo.h}`}
      aria-hidden="true"
      focusable="false"
      data-kucuk={kucuk ? '' : undefined}
      className={cn('block h-auto w-full', className)}
    >
      <g>
        {YOLLAR.map(([kod, ilce]) => (
          <path
            key={kod}
            d={ilce.d}
            onClick={onSec ? () => onSec(secili === kod ? null : kod) : undefined}
            className={cn(
              '[stroke-linejoin:round] stroke-white/26 [stroke-width:1.2] transition-[fill] duration-200 motion-reduce:transition-none',
              onSec && 'cursor-pointer',
              secili === kod
                ? 'fill-[color-mix(in_srgb,var(--color-gold)_62%,transparent)] stroke-gold'
                : 'fill-white/[.075] hover:fill-white/14',
            )}
          />
        ))}
      </g>
      <g>
        {YOLLAR.filter(([kod]) => noktalar.has(kod)).map(([kod, ilce]) => {
          const [dx, dy] = ETIKET_DUZELTMESI[kod] ?? [0, 0]
          return (
            <g key={kod} transform={`translate(${yuvarla(ilce.c[0] + dx)} ${yuvarla(ilce.c[1] + dy - 12)})`} className="pointer-events-none">
              <circle r="10" className="fill-night-2 stroke-gold [stroke-width:1.5]" />
              <circle r="4.6" className="fill-gold" />
            </g>
          )
        })}
      </g>
      <g>
        {YOLLAR.map(([kod, ilce]) => {
          const [dx, dy] = ETIKET_DUZELTMESI[kod] ?? [0, 0]
          return (
            <text
              key={kod}
              x={yuvarla(ilce.c[0] + dx)}
              y={yuvarla(ilce.c[1] + dy + (noktalar.has(kod) ? 12 : 4))}
              textAnchor="middle"
              // paint-order: önce dış çizgi (okunurluk halkası), sonra dolgu
              className="pointer-events-none fill-white/90 stroke-hero/85 font-sans text-[15px] font-semibold [paint-order:stroke] [stroke-linejoin:round] [stroke-width:3px] md:text-xs"
            >
              {t(kod)}
            </text>
          )
        })}
      </g>
    </svg>
  )
}

// Harita kartı (reference.css .gd.mapc): üstte "MALATYA · 13 İLÇE" + ipucu (telefonda gizli), ortada harita, altta lejant + atıf.
// Ana sayfadaki Medreselerimiz ve Medreseler sayfası aynı kartı kullanır.
export function MalatyaHaritaKarti({ className, ...harita }: MalatyaMapProps) {
  const t = useTranslations('map')
  return (
    <GlassDark className={cn('p-3.5 md:px-[26px] md:pt-[26px] md:pb-[22px]', className)}>
      <div className="mb-1.5 flex justify-between gap-3 text-[13px] font-semibold tracking-[.12em] text-gold">
        <span>{t('title')}</span>
        <span className="font-medium tracking-normal text-white/66 max-md:hidden">{t('hint')}</span>
      </div>
      <MalatyaMap {...harita} />
      <div className="mt-3 flex flex-wrap items-center justify-between gap-x-5 gap-y-2.5 text-[13.5px] text-white/66">
        <span className="inline-flex items-center gap-2">
          <i
            aria-hidden="true"
            className="size-3 flex-none rounded-full bg-gold shadow-[0_0_0_3px_var(--color-night-2),0_0_0_4px_var(--color-gold)]"
          />
          {t('legend')}
        </span>
        <span className="inline-flex items-center gap-2 wrap-anywhere">{t('attribution')}</span>
      </div>
    </GlassDark>
  )
}
