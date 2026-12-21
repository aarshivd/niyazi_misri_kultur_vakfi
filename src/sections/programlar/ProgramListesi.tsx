'use client'

// Programlar · liste görünümü (reference.css .plist / .prow): tarih rozeti, görsel, tür, başlık, "yer · gün · saat" ve eylemler (Ayrıntılar · Takvime ekle).
// Dönemlikte zaman metni `timeText · durationText`. Boş sonuç: `.empty`.
import { useTranslations } from 'next-intl'
import { Icon } from '@/components/ui/Icon'
import { Optional } from '@/components/ui/Optional'
import { Photo } from '@/components/ui/Photo'
import type { Oturum } from '@/lib/ders-takvimi'
import type { Dil } from '@/lib/diller'
import { dersTakvimAdresi, oturumGunAnahtari, rozetParcalari } from '@/sections/home/ders-verisi'
import { dilOznitelikleri } from '@/lib/yerel-gosterim'
import { BosDurum } from './BosDurum'
import { zamanParcalari, type ProgramDersi, type YerelParca } from './program-verisi'
import { TurEtiketi } from './TurEtiketi'
import { YerelParcalar } from './YerelParcalar'

type Props = { liste: readonly Oturum<ProgramDersi>[]; dil: Dil; onAc?: (slug: string) => void }

// .prow .ra button / a: 42 px yükseklik tasarımda; dokunma hedefi ≥44 px için 44
const EYLEM =
  'inline-flex h-11 items-center gap-2 rounded-full border border-ink/16 bg-white px-4 text-[14.5px] font-semibold whitespace-nowrap text-ink max-md:flex-1 max-md:justify-center'

export function ProgramListesi({ liste, dil, onAc }: Props) {
  const t = useTranslations()
  return (
    <div className="grid gap-3">
      {liste.length === 0 && <BosDurum>{t('programs.empty')}</BosDurum>}
      {liste.map((o) => (
        <Satir key={`${o.ders.slug}-${o.gun}`} oturum={o} dil={dil} onAc={onAc} />
      ))}
    </div>
  )
}

function Satir({
  oturum,
  dil,
  onAc,
}: {
  oturum: Oturum<ProgramDersi>
  dil: Dil
  onAc?: (slug: string) => void
}) {
  const t = useTranslations()
  const { ders, gun, saat } = oturum
  const rozet = rozetParcalari(gun, dil)
  const zaman: YerelParca[] =
    ders.period === 'donemlik'
      ? zamanParcalari(ders)
      : [{ text: t(`days.long.${oturumGunAnahtari(gun)}`) }, ...(saat ? [{ text: saat }] : [])]
  const meta: YerelParca[] = [
    ...(ders.yerEtiketi?.trim() ? [{ text: ders.yerEtiketi.trim() }] : []),
    ...zaman,
  ]

  return (
    // .prow: ≥1101 px 4 sütun (110 · 120 · 1fr · auto), ≤1100 px görselsiz 3 sütun (96), ≤700 px 2 sütun (62) + eylemler tam satır
    <article className="grid grid-cols-[62px_minmax(0,1fr)] items-center gap-3 rounded-[18px] bg-white p-3.5 text-ink shadow-[0_14px_30px_rgba(0,0,0,.22)] md:grid-cols-[96px_minmax(0,1fr)_auto] md:gap-5 md:px-[18px] md:py-4 lg:grid-cols-[110px_120px_minmax(0,1fr)_auto]">
      <time dateTime={gun} className="block min-w-0">
        <b className="block text-[19px] leading-none font-semibold md:text-[22px]">{rozet.gun}</b>
        <span className="mt-1 block text-[13.5px] text-ink-3 wrap-anywhere">{rozet.ay}</span>
      </time>
      <Photo
        src={ders.gorsel?.url}
        alt={ders.gorsel?.alt ?? ''}
        focalX={ders.gorsel?.focalX} blur={ders.gorsel?.blurDataURL}
        focalY={ders.gorsel?.focalY}
        sizes="120px"
        className="hidden h-[72px] rounded-xl lg:block"
      />
      <div className="min-w-0">
        <TurEtiketi tur={ders.type} />
        <h3
          {...dilOznitelikleri({ lang: ders.baslikDili as Dil }, dil)}
          className="mt-1.5 line-clamp-2 font-sans text-[18px] leading-[1.3] font-semibold wrap-anywhere"
        >
          {ders.title.text}
        </h3>
        <Optional value={meta.length > 0 ? meta : null}>
          {(m) => (
            <p className="mt-1 flex items-center gap-[9px] text-[14.5px] text-ink-2">
              <Icon name="pin" className="size-[18px] flex-none text-gold-ink" />
              <span className="line-clamp-2 min-w-0 wrap-anywhere">
                <YerelParcalar parcalar={m} dil={dil} />
              </span>
            </p>
          )}
        </Optional>
      </div>
      <div className="flex gap-2 max-md:col-span-full">
        <button
          type="button"
          onClick={() => onAc?.(ders.slug)}
          aria-label={`${ders.title.text} · ${t('actions.detailsLong')}`}
          className={`${EYLEM} border-ink! bg-ink! text-white!`}
        >
          {t('actions.detailsLong')}
        </button>
        <a
          href={dersTakvimAdresi(oturum, dil)}
          aria-label={t('actions.addToCalendarLabel', { title: ders.title.text })}
          className={EYLEM}
        >
          <Icon name="calplus" className="size-[17px] flex-none" />
          {t('actions.addToCalendar')}
        </a>
      </div>
    </article>
  )
}
