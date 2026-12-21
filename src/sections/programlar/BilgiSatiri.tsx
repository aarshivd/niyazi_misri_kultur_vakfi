'use client'

// Programlar · bilgi satırı (reference.css .calhd + .cap + .vsw): takvim simgesi + dönem başlığı; sağda Takvim · Liste seçimi (yalnızca haftalıkta
// anlamlı, telefonda gizli). Başlık mantığı ana sayfa `DersKartlari` ile aynıdır.
import { useTranslations } from 'next-intl'
import { Icon } from '@/components/ui/Icon'
import { Optional } from '@/components/ui/Optional'
import { Segmented, type SecimSecenegi } from '@/components/ui/Segmented'
import { haftaAraligi } from '@/lib/ders-takvimi'
import type { Dil } from '@/lib/diller'
import { ayAraligiMetni, haftaAraligiMetni } from '@/sections/home/ders-verisi'
import { etkinGorunum, type GorunumSecimi, type ProgramFiltresi } from './filtre'

type Props = {
  filtre: ProgramFiltresi
  an: Date
  dil: Dil
  /** Aylık başlık için gösterilen oturumların günleri (`YYYY-MM-DD`). */
  aylikGunler: readonly string[]
  /** Site ayarları `educationTerm` ("2026–2027"); boşsa dönemlik başlık çizilmez. */
  egitimDonemi: string
  degistir?: (parca: Partial<ProgramFiltresi>) => void
}

export function BilgiSatiri({ filtre, an, dil, aylikGunler, egitimDonemi, degistir }: Props) {
  const t = useTranslations()
  let baslik: string | null = null
  if (filtre.donem === 'haftalik') {
    const h = haftaAraligi(an)
    baslik = t('periods.weekCaption', { range: haftaAraligiMetni(h.baslangic, h.bitis, dil) })
  } else if (filtre.donem === 'aylik') {
    baslik = t('periods.monthCaption', { months: ayAraligiMetni(aylikGunler, an, dil) })
  } else if (egitimDonemi.trim()) {
    baslik = t('periods.termCaption', { term: egitimDonemi.trim() })
  }

  const gorunumler: SecimSecenegi<GorunumSecimi>[] = [
    { value: 'takvim', label: t('programs.viewCalendar') },
    { value: 'liste', label: t('programs.viewList') },
  ]

  return (
    <div className="mb-4 flex flex-wrap items-center justify-between gap-x-5 gap-y-3.5 md:mb-[22px]">
      <Optional value={baslik}>
        {(metin) => (
          <p className="relative flex items-center gap-2.5 text-[13px] text-white/74 md:text-[15px]">
            <Icon name="cal" className="size-[18px] flex-none text-gold" />
            <span className="min-w-0 wrap-anywhere">{metin}</span>
          </p>
        )}
      </Optional>
      {/* .vsw: yalnızca haftalıkta; telefonda gizli (display:none: odaklanamaz; `cn` sınıf birleştirmez, bu yüzden `!`) */}
      {filtre.donem === 'haftalik' && (
        <Segmented
          secenekler={gorunumler}
          value={etkinGorunum(filtre)}
          onChange={(gorunum) => degistir?.({ gorunum })}
          ariaLabel={t('programs.viewLabel')}
          className="max-md:hidden!"
        />
      )}
    </div>
  )
}
