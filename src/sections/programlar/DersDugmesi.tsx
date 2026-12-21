'use client'

// Programlar · takvim ve ajanda ders düğmeleri (reference.css `.lb`): beyaz kart; tıklanınca ders paneli açılır (`onAc`).
// Takvimde dikey (tür · saat · başlık · yer), ajandada satır (saat solda; tür · başlık · yer sağda). Taşıma/iptal notu burada YOK (yalnızca panel).
import { Optional } from '@/components/ui/Optional'
import type { Oturum } from '@/lib/ders-takvimi'
import type { Dil } from '@/lib/diller'
import { dilOznitelikleri } from '@/lib/yerel-gosterim'
import type { ProgramDersi } from './program-verisi'
import { TurEtiketi } from './TurEtiketi'

type Props = { oturum: Oturum<ProgramDersi>; dil: Dil; onAc?: (slug: string) => void }

// .lb: beyaz kart, 14 px köşe, gölge; üstte hafif yükselme
const KART =
  'flex w-full rounded-[14px] bg-white text-start text-ink shadow-[0_10px_24px_rgba(0,0,0,.25)] transition-transform duration-200 hover:-translate-y-0.5 motion-reduce:transition-none motion-reduce:hover:translate-y-0'

export function TakvimDersi({ oturum, dil, onAc }: Props) {
  const { ders, saat } = oturum
  return (
    <button
      type="button"
      onClick={() => onAc?.(ders.slug)}
      className={`${KART} flex-col gap-1.5 p-3`}
    >
      <TurEtiketi tur={ders.type} />
      <Optional value={saat}>
        {(s) => (
          <span className="text-[13px] leading-none font-semibold text-ink-3 tabular-nums">
            {s}
          </span>
        )}
      </Optional>
      <span
        {...dilOznitelikleri({ lang: ders.baslikDili as Dil }, dil)}
        className="line-clamp-4 text-[14.5px] leading-[1.3] font-semibold wrap-anywhere"
      >
        {ders.title.text}
      </span>
      <Optional value={ders.yerEtiketi}>
        {(yer) => (
          <span className="line-clamp-3 text-[12.5px] leading-[1.35] text-ink-3 wrap-anywhere">
            {yer}
          </span>
        )}
      </Optional>
    </button>
  )
}

export function AjandaDersi({ oturum, dil, onAc }: Props) {
  const { ders, saat } = oturum
  return (
    <button
      type="button"
      onClick={() => onAc?.(ders.slug)}
      className={`${KART} flex-row items-center gap-3 p-3`}
    >
      {/* .aday .lb .t: sabit 52 px, 15 px, koyu */}
      <span className="w-[52px] flex-none text-[15px] leading-none font-semibold text-ink tabular-nums">
        {saat}
      </span>
      <span className="flex min-w-0 flex-col gap-1">
        <TurEtiketi tur={ders.type} />
        <span
          {...dilOznitelikleri({ lang: ders.baslikDili as Dil }, dil)}
          className="line-clamp-3 text-[14.5px] leading-[1.3] font-semibold wrap-anywhere"
        >
          {ders.title.text}
        </span>
        <Optional value={ders.yerEtiketi}>
          {(yer) => (
            <span className="line-clamp-2 text-[12.5px] leading-[1.35] text-ink-3 wrap-anywhere">
              {yer}
            </span>
          )}
        </Optional>
      </span>
    </button>
  )
}
