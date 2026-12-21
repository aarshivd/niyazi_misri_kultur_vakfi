'use client'

// Programlar · filtre çubuğu (reference.css .pbar): dönem (.seg), tür çipleri (.chip) ve ilçe seçimi (.sel). Yapışkan; telefonda üst çubuğun altında
// (60 px) ve çipler yatay kayar. Durum adreste tutulur: çağıran `degistir` ile yeni değeri yazar.
import { useTranslations } from 'next-intl'
import { FilterChip } from '@/components/ui/FilterChip'
import { Icon } from '@/components/ui/Icon'
import { Segmented, type SecimSecenegi } from '@/components/ui/Segmented'
import type { Donem } from '@/lib/ders-takvimi'
import { ILCELER } from '@/lib/ilceler'
import './programlar.css'
import { DONEMLER, TURLER, type ProgramFiltresi } from './filtre'

type Props = {
  filtre: ProgramFiltresi
  degistir?: (parca: Partial<ProgramFiltresi>) => void
}

export function FiltreCubugu({ filtre, degistir }: Props) {
  const t = useTranslations()
  const donemler: SecimSecenegi<Donem>[] = DONEMLER.map((d) => ({
    value: d,
    label: t(`periods.${d}`),
  }))

  return (
    // .pbar: yarı saydam koyu zemin, bulanıklık, alt çizgi; telefonda top 60 px
    <div className="program-cubugu sticky top-[60px] z-20 border-b border-white/8 bg-night/92 backdrop-blur-[14px] backdrop-saturate-[1.4] md:top-0">
      <div className="wrap flex flex-wrap items-center gap-x-[18px] gap-y-2 py-2.5 md:gap-y-3 md:py-3.5">
        <Segmented
          secenekler={donemler}
          value={filtre.donem}
          onChange={(donem) => degistir?.({ donem })}
          ariaLabel={t('periods.groupLabel')}
          className="max-md:flex max-md:w-full"
        />

        {/* .pbar .chips: telefonda tek satır, yatay kayar (kenardan kenara) */}
        <div
          role="group"
          aria-label={t('home.lessons.typeLabel')}
          className="flex gap-2 overflow-x-auto [scrollbar-width:none] max-md:-mx-5 max-md:w-[calc(100%+40px)] max-md:px-5 md:flex-wrap md:overflow-visible [&::-webkit-scrollbar]:hidden"
        >
          {TURLER.map((k) => (
            <FilterChip
              key={k}
              on={filtre.tur === k}
              onClick={() => degistir?.({ tur: k })}
              className="max-md:px-[15px]! max-md:text-sm! md:h-[42px]! md:px-[18px]! md:text-[15px]!"
            >
              {t(`lessonTypes.filter.${k}`)}
            </FilterChip>
          ))}
        </div>

        {/* .sel: pin + select + ok; masaüstünde sağa yaslı (.grow1), telefonda satırı doldurur */}
        <label className="flex h-[42px] items-center gap-2 rounded-full border border-white/18 bg-white/6 ps-3.5 pe-3 text-white focus-within:outline-2 focus-within:outline-offset-2 focus-within:outline-gold max-md:flex-1 md:ms-auto md:h-11">
          <Icon name="pin" className="size-[17px] flex-none text-gold" />
          <select
            aria-label={t('districts.select')}
            value={filtre.ilce}
            onChange={(e) => degistir?.({ ilce: e.target.value })}
            className="h-full min-w-0 cursor-pointer appearance-none border-0 bg-transparent pe-1 text-[15px] font-medium text-white outline-none"
          >
            <option value="tumu" className="text-[#111]">
              {t('districts.allDistricts')}
            </option>
            {ILCELER.map((i) => (
              <option key={i.value} value={i.value} className="text-[#111]">
                {t(`districts.${i.value}`)}
              </option>
            ))}
          </select>
          <Icon name="down" className="size-[17px] flex-none text-gold" />
        </label>
      </div>
    </div>
  )
}
