'use client'

// Ana sayfa kayıt kartı (reference.css .feat): sol görsel + damga, sekmeler, durum rozeti, başlık, geri sayım, adımlar, düğmeler.
// Saate bağlı değerler (isOpen, geri sayım) ilk çizimde sunucunun anıyla, bağlanınca tarayıcının şimdisiyle aynı saf lib fonksiyonlarından hesaplanır.
import { useLocale, useTranslations } from 'next-intl'
import { useState } from 'react'
import { Button } from '@/components/ui/Button'
import { Glass } from '@/components/ui/Glass'
import { Icon } from '@/components/ui/Icon'
import { Optional } from '@/components/ui/Optional'
import { Photo } from '@/components/ui/Photo'
import { StatusBadge } from '@/components/ui/StatusBadge'
import { Tabs } from '@/components/ui/Tabs'
import { Link } from '@/i18n/navigation'
import { cn } from '@/lib/cn'
import type { Dil } from '@/lib/diller'
import { dersSaati } from '@/lib/intl'
import { geriSayim, isOpen } from '@/lib/kayit'
import { dilOzellikleri, gecerliTarih, sonBasvuruTarihi, type KayitKartiProgrami } from './kayit-yardimcilari'
import { useSimdi } from './useSimdi'

type Props = {
  programlar: readonly KayitKartiProgrami[]
  /** Sunucunun "şimdi"si (ISO). */
  anISO: string
  /** Programın görseli yoksa kullanılan tasarım görseli ve konumu (reference.css .feat-ph). */
  varsayilanGorsel: { url: string; konum: string }
}

const ADIMLAR = ['step1', 'step2', 'step3'] as const

function sonSatirlarinaBol(metin: string): { baslik: string | null; deger: string } {
  const i = metin.indexOf(' · ')
  return i > 0 ? { baslik: metin.slice(0, i), deger: metin.slice(i + 3) } : { baslik: null, deger: metin }
}

export function KayitKarti({ programlar, anISO, varsayilanGorsel }: Props) {
  const t = useTranslations('home.registration')
  const dil = useLocale() as Dil
  const an = useSimdi(anISO)
  const [aktifAnahtar, setAktifAnahtar] = useState(programlar[0]?.key ?? '')
  const aktif = programlar.find((p) => p.key === aktifAnahtar) ?? programlar[0]
  if (!aktif) return null

  const sekmeler = programlar.map((p) => ({ value: p.key, label: p.tabLabel }))

  return (
    <Glass as="article" className="grid grid-cols-1 overflow-hidden md:grid-cols-[300px_minmax(0,1fr)]">
      {/* .feat-ph: 168 px (≤700), 460 px; alttan koyulaşan örtü ve damga */}
      <div className="relative min-h-[168px] md:min-h-[460px]">
        <div className="absolute inset-0">
          <Photo
            src={aktif.image?.url ?? varsayilanGorsel.url}
            alt={aktif.image?.alt ?? ''}
            focalX={aktif.image?.focalX} blur={aktif.image?.blurDataURL}
            focalY={aktif.image?.focalY}
            tasarimKonumu={
              aktif.image ? undefined : { masaustu: varsayilanGorsel.konum, telefon: varsayilanGorsel.konum }
            }
            sizes="(min-width: 701px) 300px, 100vw"
            className="size-full"
          />
        </div>
        {/* reference.css .feat-ph::after (rgba(6,12,18,.55) → örtü belirteci) */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 bg-[linear-gradient(0deg,rgb(var(--overlay-rgb)/.55),rgb(var(--overlay-rgb)/0)_45%)]"
        />
        <Optional value={aktif.stamp}>
          {(damga) => (
            <span
              {...dilOzellikleri(damga, dil)}
              className="absolute start-[22px] bottom-[22px] z-[1] inline-flex h-10 max-w-[calc(100%-44px)] items-center gap-2.5 rounded-full border border-white/30 bg-[rgb(var(--overlay-rgb)/.45)] px-4 text-sm font-semibold text-white backdrop-blur-[12px]"
            >
              <Icon name="shield" className="size-[18px] flex-none text-gold" />
              <span className="truncate">{damga.text}</span>
            </span>
          )}
        </Optional>
      </div>

      {/* .feat-bd */}
      <div className="flex min-w-0 flex-col items-start px-5 py-[22px] md:px-9 md:pt-[30px] md:pb-7">
        <Tabs
          sekmeler={sekmeler}
          value={aktif.key}
          onChange={setAktifAnahtar}
          ariaLabel={t('programs')}
          className="w-full flex-1 [&>[role=tabpanel]]:flex [&>[role=tabpanel]]:flex-1 [&>[role=tabpanel]]:flex-col [&>[role=tabpanel]]:items-start"
        >
          {() => <ProgramGovdesi program={aktif} an={an} dil={dil} />}
        </Tabs>
      </div>
    </Glass>
  )
}

function ProgramGovdesi({ program, an, dil }: { program: KayitKartiProgrami; an: Date; dil: Dil }) {
  const t = useTranslations('home.registration')
  const acik = isOpen(program, an)
  const gun = geriSayim(program, an)
  const son = gecerliTarih(program.deadline)
  const sonMetni = son ? { tarih: sonBasvuruTarihi(son, dil), saat: dersSaati(son) } : null
  // "Son başvuru · 15 Kasım 2026 Pazar, saat 23.59" → tasarımdaki gibi iki satır: kalın başlık + değer (ayraç " · "; yoksa tek satır).
  const sonSatirlari = sonMetni ? sonSatirlarinaBol(t('deadlineAt', { date: sonMetni.tarih, time: sonMetni.saat })) : null

  return (
    <>
      {/* Rozet: açıksa panelden gelen metin ve ton; açık değilse (kapalı ya da süresi geçmiş) "Kayıtlar kapandı" */}
      {acik ? (
        <Optional value={program.statusText}>
          {(r) => (
            <StatusBadge tone={program.statusTone}>
              <span {...dilOzellikleri(r, dil)}>{r.text}</span>
            </StatusBadge>
          )}
        </Optional>
      ) : (
        <StatusBadge tone="warm">{t('closed')}</StatusBadge>
      )}

      <h3
        {...dilOzellikleri(program.title, dil)}
        className="mt-4 line-clamp-3 font-serif text-[29px] leading-[1.12] font-semibold wrap-anywhere md:text-[36px]"
      >
        {program.title.text}
      </h3>
      <Optional value={program.subtitle}>
        {(a) => (
          <p
            {...dilOzellikleri(a, dil)}
            className="mt-3 line-clamp-3 text-[15.5px] text-ink-2 wrap-anywhere md:text-[17px]"
          >
            {a.text}
          </p>
        )}
      </Optional>

      {/* .count: yalnızca program açıkken ve son başvuru tarihi varken */}
      {gun !== null && sonSatirlari && (
        <div className="mt-[22px] flex items-center gap-[18px] self-stretch rounded-[18px] border border-[rgba(16,25,23,.07)] bg-white/72 px-4 py-3.5 md:px-5 md:py-[18px]">
          <span
            className={cn(
              'font-serif leading-none font-semibold text-gold-ink lining-nums',
              gun === 0 ? 'min-w-0 text-[26px] md:text-[32px]' : 'flex-none text-[40px] md:text-[50px]',
            )}
          >
            {gun === 0 ? (
              t('lastDay')
            ) : (
              <>
                {gun}
                <small className="ms-1.5 font-sans text-[17px] leading-none font-semibold">{t('days')}</small>
              </>
            )}
          </span>
          <span className="min-w-0">
            {sonSatirlari.baslik && (
              <b className="block text-[16.5px] font-semibold wrap-anywhere">{sonSatirlari.baslik}</b>
            )}
            <span className="mt-0.5 block text-[15px] text-ink-3 wrap-anywhere">{sonSatirlari.deger}</span>
          </span>
        </div>
      )}

      {/* .steps: telefonda üç sütun (numara üstte, aralarında çizgi); ≥701 px'te tek satır: kart içi 446 px'e sığmayan metinler
          tasarımdaki gibi kesilmez, bağlayıcı çizgiler daralır ve metin gerekirse iki satıra iner. */}
      <ol
        aria-label={t('stepsLabel')}
        className="mt-[22px] grid grid-cols-3 gap-2 self-stretch text-center text-[13px] text-ink-2 md:flex md:items-center md:gap-x-2.5 md:text-start md:text-[14.5px]"
      >
        {ADIMLAR.map((anahtar, i) => (
          <li
            key={anahtar}
            className={
              "relative flex min-w-0 flex-col items-center gap-1.5 before:content-[''] md:flex-row md:gap-2 " +
              // li+li::before: telefonda önceki adıma uzanan mutlak konumlu çizgi, ≥701 px'te 26 px (yer yoksa 10 px'e kadar daralır)
              (i > 0
                ? 'before:absolute before:end-[calc(50%+20px)] before:top-[13px] before:h-px before:w-[calc(100%-32px)] before:bg-[rgba(16,25,23,.22)] md:before:static md:before:me-0.5 md:before:block md:before:w-[26px] md:before:min-w-2.5 md:before:flex-[0_1_26px]'
                : 'before:hidden')
            }
          >
            <b
              className={
                'grid size-[26px] flex-none place-items-center rounded-full text-[13px] font-bold ' +
                (i === 0 ? 'bg-ink text-white' : 'bg-[#E9EEF1] text-ink')
              }
            >
              {i + 1}
            </b>
            <span className="min-w-0 text-balance wrap-anywhere">{t(anahtar)}</span>
          </li>
        ))}
      </ol>

      {/* .acts: numara alanı boşsa düğme çizilmez; yer tutucuysa (geçerli numara yok) bağlantısız ama görünür */}
      {(program.waVar || program.telVar) && (
        <div className="mt-6 flex flex-wrap gap-3 self-stretch md:self-auto">
          {program.waVar && (
            <Button
              {...(program.waHref
                ? { href: program.waHref, target: '_blank', rel: 'noopener noreferrer' }
                : { type: 'button' as const, 'aria-disabled': true, tabIndex: -1 })}
              variant="ink"
              icon="wa"
              className="h-[54px]! px-6! text-base! max-md:w-full"
            >
              {t('whatsapp')}
            </Button>
          )}
          {program.telVar && (
            <Button
              {...(program.telHref ? { href: program.telHref } : { type: 'button' as const, 'aria-disabled': true, tabIndex: -1 })}
              variant="line"
              icon="phone"
              className="h-[54px]! px-6! text-base! max-md:w-full"
            >
              {t('call')}
            </Button>
          )}
        </div>
      )}

      <Link
        href={`/kayit-ve-iletisim?program=${program.key}#kayit`}
        className="relative mt-3.5 inline-flex items-center gap-2 self-start border-b border-current pb-0.5 text-[15px] font-semibold text-ink before:absolute before:-inset-y-2.5 before:inset-x-0 before:content-['']"
      >
        {t('byRegion')}
        <Icon name="arrow" className="size-4" />
      </Link>

      <Optional value={program.note}>
        {(n) => (
          <p
            {...dilOzellikleri(n, dil)}
            className="mt-auto flex gap-2.5 pt-[22px] text-sm leading-normal text-ink-3"
          >
            <Icon name="info" className="mt-px size-[18px] flex-none text-gold-ink" />
            <span className="min-w-0 wrap-anywhere">{n.text}</span>
          </p>
        )}
      </Optional>
    </>
  )
}
