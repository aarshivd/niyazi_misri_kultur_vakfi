'use client'

// Programlar · haftalık takvim (reference.css .wk / .wday / .wh / .none / .lgnd): 7 gün sütunu (≤1240 px'te 4), bugün vurgulu, gün notu başlığın altında,
// dersi olmayan günde "Bu gün için ders yok"; altta tür lejantı. Telefonda gizlidir (yerine ajanda gelir): `hidden md:*` = display:none.
import { useTranslations } from 'next-intl'
import { cn } from '@/lib/cn'
import type { Dil } from '@/lib/diller'
import { rozetParcalari } from '@/sections/home/ders-verisi'
import { TakvimDersi } from './DersDugmesi'
import type { GunSutunu } from './filtre'
import { GunNotu } from './GunNotu'
import type { ProgramDersi, ProgramNotu } from './program-verisi'
import { TurEtiketi } from './TurEtiketi'

type Props = {
  hafta: readonly GunSutunu<ProgramDersi, ProgramNotu>[]
  /** Bugünün İstanbul günü (`YYYY-MM-DD`); o sütun vurgulanır. */
  bugun: string
  dil: Dil
  onAc?: (slug: string) => void
}

export function HaftalikTakvim({ hafta, bugun, dil, onAc }: Props) {
  const t = useTranslations()
  return (
    <div className="hidden gap-3 md:grid md:grid-cols-4 xl:grid-cols-7">
      {hafta.map((g) => {
        const rozet = rozetParcalari(g.gun, dil)
        const bugunMu = g.gun === bugun
        return (
          <div
            key={g.gun}
            className={cn(
              'flex min-h-[420px] min-w-0 flex-col gap-2.5 rounded-[20px] border p-3',
              bugunMu
                ? 'border-[color-mix(in_srgb,var(--color-gold)_40%,transparent)] bg-[color-mix(in_srgb,var(--color-gold)_8%,rgba(255,255,255,.03))]'
                : 'border-white/8 bg-white/[.035]',
            )}
            {...(bugunMu ? { 'data-bugun': 'true' } : {})}
          >
            <div className="flex items-baseline justify-between gap-x-2 border-b border-white/8 px-1 pt-1 pb-2">
              {/* .wh b > span: tasarımda `.wh span` kuralı gün adının iç span'ına da uygulanır (13 px, %66 beyaz; bugünde de altın değil) */}
              <b className="min-w-0 text-base leading-none font-semibold wrap-anywhere">
                <span className="text-[13px] text-white/66">{t(`days.long.${g.anahtar}`)}</span>
              </b>
              <time dateTime={g.gun} className="flex-none text-[13px] text-white/66">
                {rozet.gun} {rozet.ay}
              </time>
            </div>
            {g.notlar.map((n, i) => (
              <GunNotu key={`${n.date}-${i}`} not={n} dil={dil} />
            ))}
            {g.oturumlar.map((o) => (
              <TakvimDersi key={`${o.ders.slug}-${o.gun}`} oturum={o} dil={dil} onAc={onAc} />
            ))}
            {g.oturumlar.length === 0 && (
              <p className="mt-1.5 text-[13px] text-white/50">{t('programs.noLessonDay')}</p>
            )}
          </div>
        )
      })}
    </div>
  )
}

// reference.css .lgnd: tür lejantı (telefonda gizli)
export function TurLejanti() {
  return (
    <div className="mt-5 hidden flex-wrap gap-[18px] text-sm text-white/72 md:flex">
      {(['umumi', 'mahalle', 'genclik', 'kuran'] as const).map((tur) => (
        <TurEtiketi key={tur} tur={tur} lejant />
      ))}
    </div>
  )
}
