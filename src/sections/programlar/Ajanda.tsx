'use client'

// Programlar · telefon ajandası (reference.css .agenda / .kd / .aday; yalnızca ≤700 px): gün çipleri (Tümü · Pzt … Paz), seçime göre günler.
// "Tümü"de yalnızca dersi olan günler; tek gün seçilince o günün başlığı, notu ve dersleri; ders yoksa not (varsa) ve boş metin.
import { useTranslations } from 'next-intl'
import { DistrictChip } from '@/components/ui/FilterChip'
import { GUN_ANAHTARLARI } from '@/lib/ders-takvimi'
import type { Dil } from '@/lib/diller'
import { rozetParcalari } from '@/sections/home/ders-verisi'
import { BosDurum } from './BosDurum'
import { AjandaDersi } from './DersDugmesi'
import { ajandaGunleri, type GunSecimi, type GunSutunu } from './filtre'
import { GunNotu } from './GunNotu'
import type { ProgramDersi, ProgramNotu } from './program-verisi'

type Props = {
  hafta: readonly GunSutunu<ProgramDersi, ProgramNotu>[]
  gun: GunSecimi
  dil: Dil
  onGun?: (gun: GunSecimi) => void
  onAc?: (slug: string) => void
}

export function Ajanda({ hafta, gun, dil, onGun, onAc }: Props) {
  const t = useTranslations()
  const { gunler, bos } = ajandaGunleri(hafta, gun)
  const cipler: GunSecimi[] = ['tumu', ...GUN_ANAHTARLARI]

  return (
    // .agenda: yalnızca telefonda görünür (md ve üstünde display:none)
    <div className="md:hidden">
      <div
        role="group"
        aria-label={t('programs.dayLabel')}
        className="-mx-5 mb-4 flex gap-2 overflow-x-auto px-5 pb-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
      >
        {cipler.map((k) => (
          // .kd .dchip: telefonda 38 px
          <DistrictChip key={k} on={gun === k} onClick={() => onGun?.(k)}>
            {k === 'tumu' ? t('actions.all') : t(`days.short.${k}`)}
          </DistrictChip>
        ))}
      </div>
      <div className="flex flex-col gap-5">
        {gunler.map((g) => {
          const rozet = rozetParcalari(g.gun, dil)
          return (
            <div key={g.gun}>
              {/* .aday h3 span: tasarımda kural gün adına da tarihe de uygulanır (13 px, 500, %60 beyaz) */}
              <h3 className="mb-2.5 flex items-baseline gap-2.5 font-sans text-[15px] leading-none font-semibold text-white">
                <span className="text-[13px] font-medium text-white/60">
                  {t(`days.long.${g.anahtar}`)}
                </span>
                <span className="text-[13px] font-medium text-white/60">
                  {rozet.gun} {rozet.ay}
                </span>
              </h3>
              {g.notlar.map((n, i) => (
                <GunNotu key={`${n.date}-${i}`} not={n} dil={dil} className="mb-2.5" />
              ))}
              <div className="flex flex-col gap-2.5">
                {g.oturumlar.map((o) => (
                  <AjandaDersi key={`${o.ders.slug}-${o.gun}`} oturum={o} dil={dil} onAc={onAc} />
                ))}
              </div>
            </div>
          )
        })}
      </div>
      {bos && <BosDurum>{t('programs.noLessonSelectedDay')}</BosDurum>}
    </div>
  )
}
