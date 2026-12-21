'use client'

// Medreseler · araçlar (reference.css .mtool .msearch .near2 + .dchips.mpage-d): arama kutusu, "Bana en yakın" düğmesi, hata satırı, ilçe çipleri.
// Çipler yerel alfabeye göre sıralanır (Türkçede tasarımdaki sıra); seçim haritadan yapılınca seçili çip yatay kaydırılan satırda görünür kalır.
import { useLocale, useTranslations } from 'next-intl'
import { useEffect, useMemo, useRef } from 'react'
import { DistrictChip } from '@/components/ui/FilterChip'
import { Icon } from '@/components/ui/Icon'
import { cn } from '@/lib/cn'
import { HARITA_ILCELERI } from '@/sections/home/medrese-verisi'
import { ARAMA_EN_FAZLA } from './medrese-verisi'

export type YakinDurumu = 'kapali' | 'vurgulu' | 'etkin'

type Props = {
  girdi: string
  /** Verilmezse (yedek görünüm) kutu salt okunurdur. */
  onGirdi?: (deger: string) => void
  secili: string | null
  onIlce?: (kod: string | null) => void
  yakin: YakinDurumu
  yukleniyor?: boolean
  onYakin?: () => void
  /** Konum alınamadı (izin verilmedi ya da hata): çiplerin üstünde açıklama. */
  yakinHatasi?: boolean
}

export function Araclar({ girdi, onGirdi, secili, onIlce, yakin, yukleniyor, onYakin, yakinHatasi }: Props) {
  const t = useTranslations()
  const locale = useLocale()
  const cipKabi = useRef<HTMLDivElement>(null)
  const ilkCizim = useRef(true)

  const cipler = useMemo(() => {
    const kolator = new Intl.Collator(locale)
    return HARITA_ILCELERI.map((kod) => ({ kod, ad: t(`districts.${kod}` as 'districts.kale') })).sort((a, b) => kolator.compare(a.ad, b.ad))
  }, [locale, t])

  useEffect(() => {
    if (ilkCizim.current) {
      ilkCizim.current = false
      return
    }
    const kap = cipKabi.current
    const cip = kap?.querySelector<HTMLElement>('[aria-pressed="true"]')
    if (!kap || !cip) return
    const k = kap.getBoundingClientRect()
    const c = cip.getBoundingClientRect()
    if (c.left < k.left) kap.scrollBy({ left: c.left - k.left - 20 })
    else if (c.right > k.right) kap.scrollBy({ left: c.right - k.right + 20 })
  }, [secili])

  return (
    <>
      {/* .mtool: telefonda arama tam satır, "Bana en yakın" altında tam genişlik */}
      <div className="mb-[22px] flex flex-wrap items-center gap-2.5 md:gap-3">
        {/* .msearch: odak halkası yok (input outline:none) → kutu odaklanınca kenarlık altına döner */}
        <label className="flex h-12 min-w-0 flex-[1_1_100%] items-center gap-2.5 rounded-full border border-white/18 bg-white/6 px-[18px] transition-colors duration-200 focus-within:border-gold motion-reduce:transition-none md:h-[52px] md:min-w-[260px] md:flex-1">
          <Icon name="search" className="size-[19px] flex-none text-gold" />
          <input
            type="search"
            value={girdi}
            maxLength={ARAMA_EN_FAZLA}
            readOnly={!onGirdi}
            onChange={(e) => onGirdi?.(e.target.value)}
            placeholder={t('madrasas.searchPlaceholder')}
            aria-label={t('madrasas.searchLabel')}
            className="h-full min-w-0 flex-1 appearance-none border-0 bg-transparent text-base text-white outline-none placeholder:text-white/60"
          />
        </label>
        {/* .near2 (etkin: altın dolgu, `aria-pressed`; vurgulu: `?yakin=1` ile gelindi, konum henüz alınmadı → düğmeye basılması beklenir) */}
        <button
          type="button"
          onClick={onYakin}
          aria-pressed={yakin === 'etkin'}
          aria-busy={yukleniyor === true}
          disabled={yukleniyor === true}
          className={cn(
            'inline-flex h-12 flex-1 items-center justify-center gap-[9px] rounded-full border px-[22px] text-[15px] font-semibold whitespace-nowrap transition-colors duration-200 motion-reduce:transition-none md:h-[52px] md:flex-none',
            yakin === 'etkin'
              ? 'border-gold bg-gold text-on-gold'
              : yakin === 'vurgulu'
                ? 'border-gold bg-gold/28 text-white'
                : 'border-gold/55 bg-gold/12 text-white hover:bg-gold/20',
          )}
        >
          <Icon name="locate" className={cn('size-[19px]', yakin === 'etkin' ? 'text-on-gold' : 'text-gold')} />
          {t('madrasas.near')}
        </button>
      </div>

      {/* Konum açıklaması: canlı bölge her zaman DOM'da (metin sonradan gelince duyurulur); boşken yer kaplamaz */}
      <div aria-live="polite">
        {yakinHatasi && <p className="mb-4 text-[14.5px] leading-[1.5] text-gold-hi wrap-anywhere">{t('madrasas.nearDenied')}</p>}
      </div>

      {/* .dchips.mpage-d: telefonda yatay kaydırılır (kenardan kenara), masaüstünde satır kırar */}
      <div
        ref={cipKabi}
        role="group"
        aria-label={t('districts.selection')}
        className="-mx-5 mb-4 flex gap-2 overflow-x-auto px-5 pb-2 [-ms-overflow-style:none] [scrollbar-width:none] md:mx-0 md:mb-5 md:flex-wrap md:overflow-visible md:p-0 [&::-webkit-scrollbar]:hidden"
      >
        <DistrictChip on={secili === null} onClick={() => onIlce?.(null)}>
          {t('districts.all')}
        </DistrictChip>
        {cipler.map((c) => (
          <DistrictChip key={c.kod} on={secili === c.kod} onClick={() => onIlce?.(c.kod)}>
            {c.ad}
          </DistrictChip>
        ))}
      </div>
    </>
  )
}
