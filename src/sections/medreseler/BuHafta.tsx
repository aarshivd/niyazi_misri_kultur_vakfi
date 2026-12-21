'use client'

// Medreseler · "Bu hafta medreselerde" (reference.css .mweek): seçili ilçedeki (ya da tümündeki) bu haftanın KALAN ilk 5 haftalık oturumu.
// Satır: tarih rozeti (gün + kısa gün adı), tür, başlık, "Medrese · saat"; satır Programlar sayfasındaki ders paneline gider (`/programlar?ders=<kısa-ad>`).
// Boşsa "Bu hafta seçtiğiniz ilçede ders bulunmuyor." Oturum hesabı tek kaynaktan: `lib/ders-takvimi.ts`.
import { useLocale, useTranslations } from 'next-intl'
import { useMemo } from 'react'
import { GlassDark } from '@/components/ui/Glass'
import { Icon } from '@/components/ui/Icon'
import { Link } from '@/i18n/navigation'
import { dersSuz, siradakiOturumlar } from '@/lib/ders-takvimi'
import type { Dil } from '@/lib/diller'
import { dilOznitelikleri } from '@/lib/yerel-gosterim'
import { oturumGunAnahtari } from '@/sections/home/ders-verisi'
import type { ProgramDersi } from '@/sections/programlar/program-verisi'
import { TurEtiketi } from '@/sections/programlar/TurEtiketi'
import { MedreseRozeti } from './MedreseRozeti'

/** Listede gösterilen oturum sayısı (sabit). */
export const BU_HAFTA_ADEDI = 5

type Props = {
  dersler: readonly ProgramDersi[]
  /** Şimdi (saat bağlandıktan sonra tarayıcı saati). */
  an: Date
  /** Seçili ilçe kodu; null = tümü. */
  ilce: string | null
  /** Medrese kısa adı → ad: satırdaki yer metni (yoksa dersin yer etiketi). */
  medreseAdlari: ReadonlyMap<string, string>
}

export function BuHafta({ dersler, an, ilce, medreseAdlari }: Props) {
  const t = useTranslations()
  const dil = useLocale() as Dil
  const liste = useMemo(
    () => siradakiOturumlar(dersSuz(dersler, { tur: 'tumu', ilce: ilce ?? 'tumu' }), an, { donem: 'haftalik', adet: BU_HAFTA_ADEDI }),
    [dersler, an, ilce],
  )
  const programAdresi = ilce ? `/programlar?ilce=${encodeURIComponent(ilce)}` : '/programlar'

  return (
    // .mweek: 22/24 iç boşluk (telefonda 18/18, alt 8)
    <GlassDark className="px-[18px] pt-[18px] pb-2 md:px-6 md:pt-[22px] md:pb-3">
      <div className="mb-1 flex items-center justify-between gap-3">
        <h3 className="font-serif text-[22px] leading-[1.2] font-semibold wrap-anywhere">{t('madrasas.thisWeek')}</h3>
        <Link
          href={programAdresi}
          className="inline-flex flex-none items-center gap-2.5 border-b border-current py-1 text-[14.5px] font-semibold whitespace-nowrap"
        >
          {t('madrasas.allPrograms')}
          <Icon name="arrow" className="size-[18px]" />
        </Link>
      </div>
      {liste.length === 0 ? (
        <p className="pt-2.5 pb-3.5 text-[15px] text-white/70 wrap-anywhere">{t('madrasas.noWeek')}</p>
      ) : (
        <ul>
          {liste.map((o) => {
            const yer = (o.ders.madrasaSlug ? medreseAdlari.get(o.ders.madrasaSlug) : undefined) ?? o.ders.yerEtiketi
            const meta = [yer?.trim(), o.saat].filter(Boolean).join(' · ')
            const gunAnahtari = oturumGunAnahtari(o.gun)
            return (
              <li key={`${o.ders.slug}-${o.gun}`} className="border-t border-white/8 first:border-t-0">
                <Link
                  href={`/programlar?ders=${encodeURIComponent(o.ders.slug)}`}
                  className="group flex items-center gap-3.5 py-3"
                >
                  <MedreseRozeti gun={String(Number(o.gun.slice(8, 10)))} alt={t(`days.short.${gunAnahtari}`)} dateTime={o.gun} />
                  <span className="flex min-w-0 flex-1 flex-col gap-[3px]">
                    <TurEtiketi tur={o.ders.type} className="text-[11px]! text-white/78!" />
                    <b
                      {...dilOznitelikleri({ lang: o.ders.baslikDili as Dil }, dil)}
                      className="line-clamp-2 text-[15.5px] leading-[1.35] font-semibold text-white wrap-anywhere transition-colors duration-200 group-hover:text-gold-hi motion-reduce:transition-none"
                    >
                      {o.ders.title.text}
                    </b>
                    {meta && <span className="text-[13.5px] text-white/66 wrap-anywhere">{meta}</span>}
                  </span>
                  <Icon name="right" className="size-[17px] flex-none text-white/45" />
                </Link>
              </li>
            )
          })}
        </ul>
      )}
    </GlassDark>
  )
}
